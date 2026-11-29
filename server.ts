import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { StoredLeaderboardPlayer } from './server/store.ts';
import {
  COMMITTEE_ACCOUNTS,
  DEMO_PARTICIPANT_ACCOUNTS,
  buildDashboardData,
  buildLeaderboardData,
  getCategoriesWithQuota,
  getStore,
  hashPassword,
  hydrateRegistration,
  persistStore,
  resetCategoryLeaderboard,
  resolvePrivateFilePath,
  saveUploadedFile,
  toPublicUser,
  verifyPassword,
} from './server/store.ts';
import type {
  DocumentType,
  PublicUser,
  RatingSource,
  RoundOutcome,
  UserRole,
  VerificationStatus,
} from './src/types/simpel.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  user?: PublicUser;
  token?: string;
}

// In-memory server session store keyed by cryptographically random Bearer token
const sessions = new Map<string, { user_id: number; expiresAt: number }>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function createSessionToken(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { user_id: userId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function getCommitteeEnvPasscode(): string {
  return (process.env.COMMITTEE_PASSCODE ?? '').trim();
}

function getDemoParticipantEnvPasscode(): string {
  return (process.env.DEMO_PARTICIPANT_PASSCODE ?? '').trim();
}

function isDemoParticipantEmail(email: string): boolean {
  const lower = email.toLowerCase();
  return DEMO_PARTICIPANT_ACCOUNTS.some((a) => a.email.toLowerCase() === lower);
}

function isCommitteeConfigured(): boolean {
  if (getCommitteeEnvPasscode().length >= 8) return true;
  const db = getStore();
  return Boolean(db.committee_passcode_hash);
}

function isDemoParticipantConfigured(): boolean {
  if (getDemoParticipantEnvPasscode().length >= 8) return true;
  const db = getStore();
  return DEMO_PARTICIPANT_ACCOUNTS.every((acc) => {
    const found = db.users.find(
      (u) => u.email.toLowerCase() === acc.email.toLowerCase()
    );
    return Boolean(found && found.password_hash);
  });
}

function verifyConstantTimeString(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyCommitteePassword(password: string): boolean {
  const envPass = getCommitteeEnvPasscode();
  if (envPass.length >= 8) {
    return verifyConstantTimeString(password, envPass);
  }
  const db = getStore();
  if (!db.committee_passcode_hash) return false;
  return verifyPassword(password, db.committee_passcode_hash);
}

function verifyParticipantPassword(
  email: string,
  password: string,
  storedHash: string
): boolean {
  const envDemoPass = getDemoParticipantEnvPasscode();
  if (isDemoParticipantEmail(email) && envDemoPass.length >= 8) {
    return verifyConstantTimeString(password, envDemoPass);
  }
  return verifyPassword(password, storedHash);
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    sessions.delete(token);
    res.status(401).json({ error: 'Sesi berakhir. Silakan masuk kembali.' });
    return;
  }
  const db = getStore();
  const user = db.users.find((u) => u.user_id === session.user_id);
  if (!user) {
    sessions.delete(token);
    res.status(401).json({ error: 'Akun tidak ditemukan.' });
    return;
  }
  req.user = toPublicUser(user);
  req.token = token;
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk fitur ini.' });
      return;
    }
    next();
  };
}

function csvSafeCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  const normalized = phone.replace(/[\s-]/g, '');
  return /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(normalized);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Ensure initial store is loaded
  getStore();

  // ---------------- PUBLIC COMPETITIONS, LEADERBOARD & SETUP STATUS ----------------
  app.get('/api/competitions', (_req, res) => {
    const db = getStore();
    const competitions = db.competitions.filter((c) => c.status === 'OPEN');
    const categories = getCategoriesWithQuota();
    res.json({ competitions, categories });
  });

  app.get('/api/leaderboard', (req, res) => {
    const rawCatId = req.query.category_id ? Number(req.query.category_id) : null;
    const categoryId =
      rawCatId && Number.isInteger(rawCatId) && rawCatId > 0 ? rawCatId : null;
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    res.json(buildLeaderboardData({ categoryId, q }));
  });

  app.get('/api/auth/setup-status', (_req, res) => {
    const demoParticipantPasscode = getDemoParticipantEnvPasscode();
    const committeePasscode = getCommitteeEnvPasscode();
    // Committee credentials are only sent when the operator explicitly opts in
    // with PREVIEW_AUTOFILL_COMMITTEE=true; anyone can read this response.
    const exposeCommitteePasscode =
      process.env.PREVIEW_AUTOFILL_COMMITTEE === 'true' && committeePasscode.length >= 8;
    res.json({
      needsCommitteeSetup: !isCommitteeConfigured(),
      needsDemoParticipantSetup: !isDemoParticipantConfigured(),
      demoParticipantPassword:
        demoParticipantPasscode.length >= 8 ? demoParticipantPasscode : null,
      committeePassword: exposeCommitteePasscode ? committeePasscode : null,
      committeeEmails: COMMITTEE_ACCOUNTS.map((a) => ({
        role: a.role,
        label: a.label,
        email: a.email,
      })),
      demoParticipantEmails: DEMO_PARTICIPANT_ACCOUNTS.map((a) => ({
        role: a.role,
        label: a.label,
        email: a.email,
      })),
    });
  });

  // One-time preview/admin credential activation when env passcodes are unset
  app.post('/api/auth/bootstrap-committee', (req, res) => {
    const needAdmin = !isCommitteeConfigured();
    const needParticipant = !isDemoParticipantConfigured();

    if (!needAdmin && !needParticipant) {
      res.status(409).json({
        error: 'Sandi Admin dan Peserta uji coba sudah dikonfigurasi dan terkunci.',
      });
      return;
    }

    const adminPassword =
      typeof req.body?.adminPassword === 'string'
        ? req.body.adminPassword
        : typeof req.body?.password === 'string'
        ? req.body.password
        : '';
    const participantPassword =
      typeof req.body?.participantPassword === 'string'
        ? req.body.participantPassword
        : adminPassword;

    if (needAdmin && adminPassword.length < 8) {
      res.status(400).json({ error: 'Kata sandi Admin & Panitia minimal 8 karakter.' });
      return;
    }
    if (needParticipant && participantPassword.length < 8) {
      res.status(400).json({ error: 'Kata sandi Peserta uji coba minimal 8 karakter.' });
      return;
    }

    const db = getStore();
    if (needAdmin) {
      db.committee_passcode_hash = hashPassword(adminPassword);
    }
    if (needParticipant) {
      const hashedPart = hashPassword(participantPassword);
      for (const acc of DEMO_PARTICIPANT_ACCOUNTS) {
        const user = db.users.find(
          (u) => u.email.toLowerCase() === acc.email.toLowerCase()
        );
        if (user && !user.password_hash) {
          user.password_hash = hashedPart;
        }
      }
    }
    persistStore();
    res.status(201).json({
      ok: true,
      message: 'Sandi uji coba untuk Admin & Peserta berhasil diaktifkan.',
    });
  });

  // ---------------- AUTHENTICATION (UC-01, UC-02, KF-01..03) ----------------
  app.post('/api/auth/register', (req, res) => {
    const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone_number === 'string' ? req.body.phone_number.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirm_password === 'string' ? req.body.confirm_password : '';

    if (fullName.length < 3 || fullName.length > 150) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi (3–150 karakter).' });
      return;
    }
    if (!isValidEmail(emailRaw)) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Nomor WhatsApp tidak valid (contoh: 081234567890).' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Konfirmasi kata sandi tidak sesuai.' });
      return;
    }

    const db = getStore();
    const exists = db.users.some((u) => u.email.toLowerCase() === emailRaw);
    if (exists) {
      res.status(409).json({ error: 'Email tersebut sudah terdaftar. Silakan gunakan menu Masuk.' });
      return;
    }

    const newUser = {
      user_id: db.next_ids.user++,
      full_name: fullName,
      email: emailRaw,
      phone_number: phone,
      role: 'PESERTA' as UserRole, // Always PESERTA per Subbab 4.3.1
      password_hash: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    persistStore();

    res.status(201).json({
      user: toPublicUser(newUser),
      message: 'Akun peserta berhasil dibuat. Silakan masuk menggunakan email dan kata sandi Anda.',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!emailRaw || !password) {
      res.status(400).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const db = getStore();
    const user = db.users.find((u) => u.email.toLowerCase() === emailRaw);
    if (!user) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const isCommittee = user.role !== 'PESERTA';
    const valid = isCommittee
      ? verifyCommitteePassword(password)
      : verifyParticipantPassword(user.email, password, user.password_hash);

    if (!valid) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const token = createSessionToken(user.user_id);
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.token) {
      sessions.delete(req.token);
    }
    res.json({ ok: true });
  });

  // ---------------- PARTICIPANT REGISTRATIONS (UC-03..09, KF-04..08, KF-13..15) ----------------
  app.get(
    '/api/registrations/mine',
    requireAuth,
    requireRoles('PESERTA'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const mine = db.registrations
        .filter((r) => r.user_id === req.user!.user_id)
        .map(hydrateRegistration)
        .sort((a, b) => b.registered_at.localeCompare(a.registered_at));
      res.json({ registrations: mine });
    }
  );

  app.post(
    '/api/registrations',
    requireAuth,
    requireRoles('PESERTA'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = Number(req.body?.category_id);
      const participantName =
        typeof req.body?.participant_name === 'string'
          ? req.body.participant_name.trim()
          : '';
      const identityNumber =
        typeof req.body?.identity_number === 'string'
          ? req.body.identity_number.trim()
          : '';
      const institution =
        typeof req.body?.institution === 'string' ? req.body.institution.trim() : '';
      const chessTitle =
        typeof req.body?.chess_title === 'string' && req.body.chess_title.trim()
          ? req.body.chess_title.trim().slice(0, 30)
          : null;

      const rawRating = req.body?.chess_rating;
      const rawSource =
        typeof req.body?.rating_source === 'string'
          ? req.body.rating_source.trim().toUpperCase()
          : '';

      const documentType = (
        typeof req.body?.document_type === 'string'
          ? req.body.document_type.trim().toUpperCase()
          : ''
      ) as DocumentType;
      const documentFileData =
        typeof req.body?.document_file_data === 'string'
          ? req.body.document_file_data
          : '';
      const documentFileName =
        typeof req.body?.document_file_name === 'string'
          ? req.body.document_file_name
          : 'dokumen_identitas';

      const paymentProofData =
        typeof req.body?.payment_proof_data === 'string'
          ? req.body.payment_proof_data
          : '';
      const paymentProofName =
        typeof req.body?.payment_proof_name === 'string'
          ? req.body.payment_proof_name
          : 'bukti_transfer';
      const rawAmount = req.body?.payment_amount;

      // 1. Validate category, competition status, and deadline
      const category = db.categories.find((c) => c.category_id === categoryId);
      if (!category) {
        res.status(400).json({ error: 'Kategori lomba tidak ditemukan.' });
        return;
      }
      const competition = db.competitions.find(
        (c) => c.competition_id === category.competition_id
      );
      if (!competition || competition.status !== 'OPEN') {
        res.status(400).json({ error: 'Pendaftaran lomba sedang tidak dibuka.' });
        return;
      }
      if (Date.now() > new Date(competition.registration_deadline).getTime()) {
        res.status(400).json({ error: 'Batas waktu pendaftaran telah berakhir.' });
        return;
      }

      // 2. Anti-duplication check UNIQUE(user_id, category_id) (UC-05 / KF-06)
      const duplicate = db.registrations.some(
        (r) => r.user_id === req.user!.user_id && r.category_id === category.category_id
      );
      if (duplicate) {
        res.status(409).json({
          error: `Akun Anda sudah terdaftar pada kategori ${category.category_name}. Sistem menolak pendaftaran ganda pada kategori yang sama.`,
        });
        return;
      }

      // 3. Quota availability check
      const currentCount = db.registrations.filter(
        (r) => r.category_id === category.category_id
      ).length;
      if (currentCount >= category.quota) {
        res.status(409).json({
          error: `Kuota kategori ${category.category_name} sudah penuh.`,
        });
        return;
      }

      // 4. Identity & rating consistency validation (Subbab 2.3.4)
      if (participantName.length < 3 || participantName.length > 150) {
        res.status(400).json({ error: 'Nama peserta wajib diisi (3–150 karakter).' });
        return;
      }
      if (identityNumber.length < 5 || identityNumber.length > 30) {
        res.status(400).json({ error: 'NIM / NIK / NISN wajib diisi (5–30 karakter).' });
        return;
      }
      if (institution.length < 2 || institution.length > 150) {
        res.status(400).json({ error: 'Asal instansi / universitas / klub wajib diisi.' });
        return;
      }

      const hasRatingInput =
        rawRating !== undefined && rawRating !== null && String(rawRating).trim() !== '';
      const hasSourceInput = rawSource !== '';

      let chessRating: number | null = null;
      let ratingSource: RatingSource | null = null;

      if (hasRatingInput !== hasSourceInput) {
        res.status(400).json({
          error: 'Rating dan Sumber Rating (FIDE/PERCASI) harus diisi bersama atau dikosongkan bersama.',
        });
        return;
      }
      if (hasRatingInput && hasSourceInput) {
        const parsedRating = Number(rawRating);
        if (!Number.isInteger(parsedRating) || parsedRating < 0 || parsedRating > 3500) {
          res.status(400).json({ error: 'Angka rating harus berupa bilangan bulat >= 0.' });
          return;
        }
        if (rawSource !== 'FIDE' && rawSource !== 'PERCASI') {
          res.status(400).json({ error: 'Sumber rating harus FIDE atau PERCASI.' });
          return;
        }
        chessRating = parsedRating;
        ratingSource = rawSource;
      }

      if (!(['KTP', 'KTM', 'KARTU_PELAJAR', 'IDENTITAS'] as DocumentType[]).includes(documentType)) {
        res.status(400).json({ error: 'Pilih jenis dokumen identitas yang valid (KTP / KTM / Kartu Pelajar / Identitas).' });
        return;
      }

      const paymentAmount =
        rawAmount !== undefined && rawAmount !== null && String(rawAmount).trim() !== ''
          ? Number(rawAmount)
          : category.registration_fee;
      if (!Number.isFinite(paymentAmount) || paymentAmount < 0) {
        res.status(400).json({ error: 'Nominal pembayaran harus bernilai >= 0.' });
        return;
      }

      // 5. Validate and store private uploaded files
      let savedDoc;
      let savedPay;
      try {
        savedDoc = saveUploadedFile(documentFileData, documentFileName);
        savedPay = saveUploadedFile(paymentProofData, paymentProofName);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Berkas unggahan tidak valid.';
        res.status(400).json({ error: msg });
        return;
      }

      const nowIso = new Date().toISOString();
      const regId = db.next_ids.registration++;
      const regCode = `REG-2026-${String(regId).padStart(4, '0')}`;

      const newReg = {
        registration_id: regId,
        user_id: req.user!.user_id,
        category_id: category.category_id,
        registration_code: regCode,
        participant_name: participantName,
        identity_number: identityNumber,
        institution,
        chess_title: chessTitle,
        chess_rating: chessRating,
        rating_source: ratingSource,
        admin_status: 'PENDING' as VerificationStatus,
        admin_note: null,
        admin_verified_by: null,
        admin_verified_at: null,
        registered_at: nowIso,
      };

      db.registrations.push(newReg);
      db.registration_documents.push({
        document_id: db.next_ids.document++,
        registration_id: regId,
        document_type: documentType,
        file_path: savedDoc.fileName,
        original_name: savedDoc.safeOriginalName,
        mime_type: savedDoc.mimeType,
        uploaded_at: nowIso,
      });
      db.payments.push({
        payment_id: db.next_ids.payment++,
        registration_id: regId,
        amount: paymentAmount,
        payment_proof: savedPay.fileName,
        original_name: savedPay.safeOriginalName,
        mime_type: savedPay.mimeType,
        payment_status: 'PENDING',
        payment_note: null,
        verified_by: null,
        verified_at: null,
        uploaded_at: nowIso,
      });

      persistStore();
      res.status(201).json({ registration: hydrateRegistration(newReg) });
    }
  );

  // UC-09 / KF-14 & KF-15: Revise data / re-upload docs when status is NEEDS_REVISION
  app.patch(
    '/api/registrations/:id/revise',
    requireAuth,
    requireRoles('PESERTA'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const regId = Number(req.params.id);
      const reg = db.registrations.find((r) => r.registration_id === regId);
      if (!reg || reg.user_id !== req.user!.user_id) {
        res.status(404).json({ error: 'Data pendaftaran tidak ditemukan.' });
        return;
      }
      const pay = db.payments.find((p) => p.registration_id === regId);
      const target = req.body?.target === 'payment' ? 'payment' : 'admin';
      const nowIso = new Date().toISOString();

      if (target === 'admin') {
        if (reg.admin_status !== 'NEEDS_REVISION') {
          res.status(400).json({
            error: 'Perbaikan administrasi hanya dapat dilakukan bila status administrasi Perlu Perbaikan.',
          });
          return;
        }
        const participantName =
          typeof req.body?.participant_name === 'string'
            ? req.body.participant_name.trim()
            : reg.participant_name;
        const identityNumber =
          typeof req.body?.identity_number === 'string'
            ? req.body.identity_number.trim()
            : reg.identity_number;
        const institution =
          typeof req.body?.institution === 'string'
            ? req.body.institution.trim()
            : reg.institution;

        if (participantName.length < 3 || identityNumber.length < 5 || institution.length < 2) {
          res.status(400).json({ error: 'Lengkapi data identitas dengan benar.' });
          return;
        }

        reg.participant_name = participantName;
        reg.identity_number = identityNumber;
        reg.institution = institution;

        if (typeof req.body?.document_file_data === 'string' && req.body.document_file_data) {
          try {
            const saved = saveUploadedFile(
              req.body.document_file_data,
              typeof req.body?.document_file_name === 'string'
                ? req.body.document_file_name
                : 'dokumen_perbaikan'
            );
            const docType = (
              typeof req.body?.document_type === 'string'
                ? req.body.document_type.trim().toUpperCase()
                : 'KTM'
            ) as DocumentType;
            const existingDoc = db.registration_documents.find(
              (d) => d.registration_id === regId
            );
            if (existingDoc) {
              existingDoc.document_type = (
                ['KTP', 'KTM', 'KARTU_PELAJAR', 'IDENTITAS'] as DocumentType[]
              ).includes(docType)
                ? docType
                : existingDoc.document_type;
              existingDoc.file_path = saved.fileName;
              existingDoc.original_name = saved.safeOriginalName;
              existingDoc.mime_type = saved.mimeType;
              existingDoc.uploaded_at = nowIso;
            } else {
              db.registration_documents.push({
                document_id: db.next_ids.document++,
                registration_id: regId,
                document_type: docType,
                file_path: saved.fileName,
                original_name: saved.safeOriginalName,
                mime_type: saved.mimeType,
                uploaded_at: nowIso,
              });
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Dokumen tidak valid.';
            res.status(400).json({ error: msg });
            return;
          }
        }

        // Only reset admin component to PENDING; keep payment_status untouched
        reg.admin_status = 'PENDING';
        reg.admin_note = null;
        persistStore();
        res.json({ registration: hydrateRegistration(reg) });
        return;
      }

      // Target: payment revision (KF-15)
      if (!pay || pay.payment_status !== 'NEEDS_REVISION') {
        res.status(400).json({
          error: 'Perbaikan pembayaran hanya dapat dilakukan bila status pembayaran Perlu Perbaikan.',
        });
        return;
      }

      const amount =
        req.body?.payment_amount !== undefined
          ? Number(req.body.payment_amount)
          : pay.amount;
      if (!Number.isFinite(amount) || amount < 0) {
        res.status(400).json({ error: 'Nominal pembayaran tidak valid.' });
        return;
      }

      if (typeof req.body?.payment_proof_data !== 'string' || !req.body.payment_proof_data) {
        res.status(400).json({ error: 'Unggah ulang berkas bukti transfer terbaru.' });
        return;
      }

      try {
        const savedPay = saveUploadedFile(
          req.body.payment_proof_data,
          typeof req.body?.payment_proof_name === 'string'
            ? req.body.payment_proof_name
            : 'bukti_transfer_baru'
        );
        pay.amount = amount;
        pay.payment_proof = savedPay.fileName;
        pay.original_name = savedPay.safeOriginalName;
        pay.mime_type = savedPay.mimeType;
        pay.uploaded_at = nowIso;
        // Only reset payment component to PENDING; keep admin_status untouched
        pay.payment_status = 'PENDING';
        pay.payment_note = null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Bukti transfer tidak valid.';
        res.status(400).json({ error: msg });
        return;
      }

      persistStore();
      res.json({ registration: hydrateRegistration(reg) });
    }
  );

  // ---------------- COMMITTEE & ADMIN VERIFICATION (UC-10, UC-11, UC-12 / KF-09..12) ----------------
  app.get(
    '/api/verification/queue',
    requireAuth,
    requireRoles('ADMIN', 'KESTARI', 'BENDAHARA'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
      const statusFilter =
        typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
      const q =
        typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let list = db.registrations.map(hydrateRegistration);

      if (categoryId) {
        list = list.filter((r) => r.category_id === categoryId);
      }
      if (statusFilter && ['PENDING', 'APPROVED', 'NEEDS_REVISION'].includes(statusFilter)) {
        if (req.user!.role === 'KESTARI') {
          list = list.filter((r) => r.admin_status === statusFilter);
        } else if (req.user!.role === 'BENDAHARA') {
          list = list.filter((r) => (r.payment?.payment_status ?? 'PENDING') === statusFilter);
        } else {
          // ADMIN filters across combined final status
          if (statusFilter === 'APPROVED') {
            list = list.filter((r) => r.status_akhir === 'Terverifikasi');
          } else if (statusFilter === 'NEEDS_REVISION') {
            list = list.filter((r) => r.status_akhir === 'Perlu Perbaikan');
          } else {
            list = list.filter((r) => r.status_akhir === 'Menunggu Verifikasi');
          }
        }
      }
      if (q) {
        list = list.filter(
          (r) =>
            r.registration_code.toLowerCase().includes(q) ||
            r.participant_name.toLowerCase().includes(q) ||
            r.institution.toLowerCase().includes(q) ||
            r.identity_number.toLowerCase().includes(q)
        );
      }

      list.sort((a, b) => b.registered_at.localeCompare(a.registered_at));
      res.json({ registrations: list });
    }
  );

  // Kestari or Admin: decide admin_status (KTP / Identitas)
  app.patch(
    '/api/registrations/:id/verify-admin',
    requireAuth,
    requireRoles('ADMIN', 'KESTARI'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const regId = Number(req.params.id);
      const reg = db.registrations.find((r) => r.registration_id === regId);
      if (!reg) {
        res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
        return;
      }

      const decision =
        typeof req.body?.decision === 'string' ? req.body.decision.trim().toUpperCase() : '';
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

      if (decision !== 'APPROVED' && decision !== 'NEEDS_REVISION') {
        res.status(400).json({ error: 'Keputusan harus Disetujui atau Perlu Perbaikan.' });
        return;
      }
      if (decision === 'NEEDS_REVISION' && note.length < 5) {
        res.status(400).json({
          error: 'Catatan alasan wajib diisi (minimal 5 karakter) saat menetapkan Perlu Perbaikan.',
        });
        return;
      }

      reg.admin_status = decision;
      reg.admin_note = note || (decision === 'APPROVED' ? 'Data dan dokumen identitas telah sesuai.' : null);
      reg.admin_verified_by = req.user!.user_id;
      reg.admin_verified_at = new Date().toISOString();
      persistStore();

      res.json({ registration: hydrateRegistration(reg) });
    }
  );

  // Bendahara or Admin: decide payment_status
  app.patch(
    '/api/registrations/:id/verify-payment',
    requireAuth,
    requireRoles('ADMIN', 'BENDAHARA'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const regId = Number(req.params.id);
      const reg = db.registrations.find((r) => r.registration_id === regId);
      const pay = db.payments.find((p) => p.registration_id === regId);
      if (!reg || !pay) {
        res.status(404).json({ error: 'Catatan pembayaran tidak ditemukan.' });
        return;
      }

      const decision =
        typeof req.body?.decision === 'string' ? req.body.decision.trim().toUpperCase() : '';
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
      const mutationChecked = Boolean(req.body?.mutation_checked);

      if (decision !== 'APPROVED' && decision !== 'NEEDS_REVISION') {
        res.status(400).json({ error: 'Keputusan harus Disetujui atau Perlu Perbaikan.' });
        return;
      }
      if (decision === 'APPROVED' && !mutationChecked) {
        res.status(400).json({
          error: 'Centang konfirmasi pencocokan mutasi rekening sebelum menyetujui pembayaran.',
        });
        return;
      }
      if (decision === 'NEEDS_REVISION' && note.length < 5) {
        res.status(400).json({
          error: 'Catatan alasan wajib diisi (minimal 5 karakter) saat menetapkan Perlu Perbaikan.',
        });
        return;
      }

      pay.payment_status = decision;
      pay.payment_note =
        note || (decision === 'APPROVED' ? 'Bukti transfer cocok dengan mutasi rekening.' : null);
      pay.verified_by = req.user!.user_id;
      pay.verified_at = new Date().toISOString();
      persistStore();

      res.json({ registration: hydrateRegistration(reg) });
    }
  );

  // ---------------- PRIVATE FILE ACCESS (OWNERSHIP / ROLE GATED) ----------------
  app.get('/api/files/:kind/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getStore();
    const kind = req.params.kind;
    const id = Number(req.params.id);
    const user = req.user!;

    let fileName = '';
    let mimeType = 'application/octet-stream';
    let ownerUserId = -1;

    if (kind === 'document') {
      const doc = db.registration_documents.find((d) => d.document_id === id);
      if (!doc) {
        res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
        return;
      }
      const reg = db.registrations.find((r) => r.registration_id === doc.registration_id);
      if (!reg) {
        res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
        return;
      }
      ownerUserId = reg.user_id;
      // Only owner PESERTA, ADMIN, KESTARI, or BENDAHARA may inspect documents
      const allowed =
        (user.role === 'PESERTA' && ownerUserId === user.user_id) ||
        user.role === 'ADMIN' ||
        user.role === 'KESTARI' ||
        user.role === 'BENDAHARA';
      if (!allowed) {
        res.status(403).json({ error: 'Akses berkas terbatas.' });
        return;
      }
      fileName = doc.file_path;
      mimeType = doc.mime_type;
    } else if (kind === 'payment') {
      const pay = db.payments.find((p) => p.payment_id === id);
      if (!pay) {
        res.status(404).json({ error: 'Bukti transfer tidak ditemukan.' });
        return;
      }
      const reg = db.registrations.find((r) => r.registration_id === pay.registration_id);
      if (!reg) {
        res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
        return;
      }
      ownerUserId = reg.user_id;
      const allowed =
        (user.role === 'PESERTA' && ownerUserId === user.user_id) ||
        user.role === 'ADMIN' ||
        user.role === 'BENDAHARA' ||
        user.role === 'KESTARI';
      if (!allowed) {
        res.status(403).json({ error: 'Akses bukti transfer terbatas.' });
        return;
      }
      fileName = pay.payment_proof;
      mimeType = pay.mime_type;
    } else {
      res.status(400).json({ error: 'Jenis berkas tidak dikenali.' });
      return;
    }

    const resolved = resolvePrivateFilePath(fileName);
    if (!resolved || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Berkas tidak ditemukan di penyimpanan privat.' });
      return;
    }

    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', 'sandbox');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(resolved);
  });

  // ---------------- DASHBOARD & REPORTS (UC-13..16 / KF-16..20) ----------------
  app.get(
    '/api/dashboard',
    requireAuth,
    requireRoles('ADMIN', 'KETUA_PELAKSANA'),
    (req, res) => {
      const daysParam = req.query.days ? Number(req.query.days) : undefined;
      const validDays =
        daysParam && Number.isFinite(daysParam) && daysParam > 0 ? daysParam : undefined;
      res.json(buildDashboardData(validDays));
    }
  );

  app.get(
    '/api/reports/participants',
    requireAuth,
    requireRoles('ADMIN', 'KESTARI', 'KETUA_PELAKSANA', 'TIM_PERTANDINGAN'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
      const finalStatus =
        typeof req.query.status_akhir === 'string' ? req.query.status_akhir.trim() : '';
      const sortBy = req.query.sort === 'name' ? 'name' : 'date';

      let rows = db.registrations.map(hydrateRegistration);

      // Strict UC-16 / RBAC rule: Tim Pertandingan ONLY sees Terverifikasi participants
      if (req.user!.role === 'TIM_PERTANDINGAN') {
        rows = rows.filter((r) => r.status_akhir === 'Terverifikasi');
      } else if (finalStatus && finalStatus !== 'ALL') {
        rows = rows.filter((r) => r.status_akhir === finalStatus);
      }

      if (categoryId) {
        rows = rows.filter((r) => r.category_id === categoryId);
      }

      if (sortBy === 'name') {
        rows.sort((a, b) => a.participant_name.localeCompare(b.participant_name, 'id'));
      } else {
        rows.sort((a, b) => b.registered_at.localeCompare(a.registered_at));
      }

      res.json({ participants: rows });
    }
  );

  app.get(
    '/api/reports/payments',
    requireAuth,
    requireRoles('ADMIN', 'BENDAHARA', 'KETUA_PELAKSANA'),
    (_req, res) => {
      const db = getStore();
      const rows = db.registrations
        .map(hydrateRegistration)
        .filter((r) => r.payment !== null)
        .sort((a, b) =>
          (b.payment?.uploaded_at ?? '').localeCompare(a.payment?.uploaded_at ?? '')
        );

      let approvedCount = 0;
      let pendingCount = 0;
      let revisionCount = 0;
      let totalApprovedAmount = 0;

      for (const r of rows) {
        const st = r.payment?.payment_status ?? 'PENDING';
        if (st === 'APPROVED') {
          approvedCount++;
          totalApprovedAmount += r.payment?.amount ?? 0;
        } else if (st === 'NEEDS_REVISION') {
          revisionCount++;
        } else {
          pendingCount++;
        }
      }

      res.json({
        summary: {
          approved_count: approvedCount,
          pending_count: pendingCount,
          revision_count: revisionCount,
          total_approved_amount: totalApprovedAmount,
        },
        payments: rows,
      });
    }
  );

  // UC-16 / KF-20: UTF-8 CSV Export for Swiss-Manager (Exact columns Table 4.6)
  app.get(
    '/api/reports/export-csv',
    requireAuth,
    requireRoles('ADMIN', 'KESTARI', 'KETUA_PELAKSANA', 'TIM_PERTANDINGAN'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
      const finalStatus =
        typeof req.query.status_akhir === 'string' ? req.query.status_akhir.trim() : '';

      let rows = db.registrations.map(hydrateRegistration);

      // Server-side enforcement: TIM_PERTANDINGAN ONLY gets Terverifikasi
      if (req.user!.role === 'TIM_PERTANDINGAN') {
        rows = rows.filter((r) => r.status_akhir === 'Terverifikasi');
      } else if (finalStatus && finalStatus !== 'ALL') {
        rows = rows.filter((r) => r.status_akhir === finalStatus);
      }

      if (categoryId) {
        rows = rows.filter((r) => r.category_id === categoryId);
      }

      rows.sort((a, b) => a.registration_code.localeCompare(b.registration_code));

      const header = [
        'registration_code',
        'participant_name',
        'institution',
        'category_name',
        'chess_rating',
        'rating_source',
        'status_akhir',
      ].join(',');

      const bodyLines = rows.map((r) =>
        [
          csvSafeCell(r.registration_code),
          csvSafeCell(r.participant_name),
          csvSafeCell(r.institution),
          csvSafeCell(r.category_name),
          csvSafeCell(r.chess_rating !== null ? r.chess_rating : ''),
          csvSafeCell(r.rating_source ?? ''),
          csvSafeCell(r.status_akhir),
        ].join(',')
      );

      const csvContent = '\uFEFF' + [header, ...bodyLines].join('\r\n');
      const now = new Date();
      const yyyymmdd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}${String(now.getDate()).padStart(2, '0')}`;
      const fileName = `peserta_kejuaraan-catur-unnes-2026_${yyyymmdd}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(csvContent);
    }
  );

  // ---------------- ADMIN WINNER & LIVE SWISS LEADERBOARD MANAGEMENT ----------------
  app.put(
    '/api/admin/leaderboard/:categoryId',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = Number(req.params.categoryId);
      const category = db.categories.find((c) => c.category_id === categoryId);
      if (!category) {
        res.status(404).json({ error: 'Kategori lomba tidak ditemukan.' });
        return;
      }

      const rawPlayers = req.body?.players;
      if (!Array.isArray(rawPlayers) || rawPlayers.length === 0 || rawPlayers.length > 64) {
        res.status(400).json({ error: 'Daftar pemain klasemen wajib berisi 1 hingga 64 peserta.' });
        return;
      }

      const podiumRaw = req.body?.podium as
        | { first?: string | null; second?: string | null; third?: string | null }
        | undefined;

      const podiumCodes = new Map<string, 1 | 2 | 3>();
      if (podiumRaw) {
        const picks: [1 | 2 | 3, unknown][] = [
          [1, podiumRaw.first],
          [2, podiumRaw.second],
          [3, podiumRaw.third],
        ];
        for (const [rankNum, codeVal] of picks) {
          if (typeof codeVal === 'string' && codeVal.trim()) {
            const clean = codeVal.trim();
            if (podiumCodes.has(clean)) {
              res.status(400).json({
                error: 'Satu peserta tidak boleh dipilih untuk lebih dari satu posisi juara podium.',
              });
              return;
            }
            podiumCodes.set(clean, rankNum);
          }
        }
      }

      const seenCodes = new Set<string>();
      const sanitizedPlayers: StoredLeaderboardPlayer[] = [];

      for (const item of rawPlayers) {
        const regCode =
          typeof item?.registration_code === 'string' ? item.registration_code.trim().slice(0, 40) : '';
        const name =
          typeof item?.participant_name === 'string' ? item.participant_name.trim().slice(0, 150) : '';
        const institution =
          typeof item?.institution === 'string' ? item.institution.trim().slice(0, 150) : '';

        if (!regCode || !name || !institution) {
          res.status(400).json({ error: 'Kode registrasi, nama peserta, dan institusi wajib diisi.' });
          return;
        }
        if (seenCodes.has(regCode)) {
          res.status(400).json({ error: `Duplikasi kode registrasi ${regCode} pada klasemen.` });
          return;
        }
        seenCodes.add(regCode);

        const rawRounds = Array.isArray(item?.round_results) ? item.round_results : [];
        if (rawRounds.length < 1 || rawRounds.length > 7) {
          res.status(400).json({ error: `Hasil babak untuk ${name} harus berjumlah 1–7 babak.` });
          return;
        }
        const roundResults: RoundOutcome[] = [];
        for (const r of rawRounds) {
          if (r !== 'W' && r !== 'D' && r !== 'L') {
            res.status(400).json({ error: `Hasil babak tidak valid untuk ${name}.` });
            return;
          }
          roundResults.push(r);
        }

        const buchholz = Number(item?.buchholz);
        const sb = Number(item?.sonneborn_berger);
        if (!Number.isFinite(buchholz) || buchholz < 0 || buchholz > 100) {
          res.status(400).json({ error: `Nilai Buchholz untuk ${name} harus antara 0 dan 100.` });
          return;
        }
        if (!Number.isFinite(sb) || sb < 0 || sb > 100) {
          res.status(400).json({
            error: `Nilai Sonneborn-Berger untuk ${name} harus antara 0 dan 100.`,
          });
          return;
        }

        const chessTitle =
          typeof item?.chess_title === 'string' && item.chess_title.trim()
            ? item.chess_title.trim().slice(0, 20)
            : null;

        let chessRating: number | null = null;
        let ratingSource: RatingSource | null = null;
        if (item?.chess_rating !== null && item?.chess_rating !== undefined && item?.chess_rating !== '') {
          const parsed = Number(item.chess_rating);
          if (!Number.isInteger(parsed) || parsed < 0 || parsed > 3500) {
            res.status(400).json({ error: `Rating catur untuk ${name} tidak valid.` });
            return;
          }
          chessRating = parsed;
          ratingSource = item?.rating_source === 'FIDE' || item?.rating_source === 'PERCASI'
            ? item.rating_source
            : 'PERCASI';
        }

        const manualRank = podiumRaw
          ? (podiumCodes.get(regCode) ?? null)
          : item?.manual_podium_rank === 1 ||
            item?.manual_podium_rank === 2 ||
            item?.manual_podium_rank === 3
          ? item.manual_podium_rank
          : null;

        sanitizedPlayers.push({
          registration_code: regCode,
          participant_name: name,
          institution,
          chess_title: chessTitle,
          chess_rating: chessRating,
          rating_source: ratingSource,
          round_results: roundResults,
          buchholz: Math.round(buchholz * 100) / 100,
          sonneborn_berger: Math.round(sb * 100) / 100,
          manual_podium_rank: manualRank,
        });
      }

      if (!db.leaderboard_rosters) {
        db.leaderboard_rosters = {};
      }
      db.leaderboard_rosters[categoryId] = sanitizedPlayers;
      db.leaderboard_updated_at = new Date().toISOString();
      persistStore();

      res.json({
        ok: true,
        message: `Klasemen & pemenang kategori ${category.category_name} berhasil disimpan.`,
        leaderboard: buildLeaderboardData(),
      });
    }
  );

  app.post(
    '/api/admin/leaderboard/:categoryId/reset',
    requireAuth,
    requireRoles('ADMIN'),
    (req: AuthenticatedRequest, res) => {
      const db = getStore();
      const categoryId = Number(req.params.categoryId);
      const category = db.categories.find((c) => c.category_id === categoryId);
      if (!category) {
        res.status(404).json({ error: 'Kategori lomba tidak ditemukan.' });
        return;
      }
      resetCategoryLeaderboard(categoryId);
      res.json({
        ok: true,
        message: `Data klasemen kategori ${category.category_name} berhasil dikembalikan ke data awal.`,
        leaderboard: buildLeaderboardData(),
      });
    }
  );

  // ---------------- VITE MIDDLEWARE (DEV) / STATIC DIST (PROD) ----------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT ?? 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIMPEL CATUR UNNES server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
