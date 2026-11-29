import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CategoryWithQuota,
  Competition,
  DashboardCategoryRow,
  DashboardDailyPoint,
  DashboardResponse,
  DocumentType,
  LeaderboardCategorySummary,
  LeaderboardEntry,
  LeaderboardResponse,
  PrizeZone,
  PublicUser,
  RatingSource,
  RegistrationDetail,
  RoundOutcome,
  UserRole,
  VerificationStatus,
} from '../src/types/simpel.ts';
import { computeFinalStatus } from '../src/types/simpel.ts';

export interface StoredUser extends PublicUser {
  password_hash: string; // empty string for committee accounts until claimed or verified via env
}

export interface StoredCategory {
  category_id: number;
  competition_id: number;
  category_name: string;
  registration_fee: number;
  quota: number;
  eligibility_hint: string;
}

export interface StoredRegistration {
  registration_id: number;
  user_id: number;
  category_id: number;
  registration_code: string;
  participant_name: string;
  identity_number: string;
  institution: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  admin_status: VerificationStatus;
  admin_note: string | null;
  admin_verified_by: number | null;
  admin_verified_at: string | null;
  registered_at: string;
}

export interface StoredDocument {
  document_id: number;
  registration_id: number;
  document_type: DocumentType;
  file_path: string; // private filename inside PRIVATE_UPLOAD_DIR
  original_name: string;
  mime_type: string;
  uploaded_at: string;
}

export interface StoredPayment {
  payment_id: number;
  registration_id: number;
  amount: number;
  payment_proof: string; // private filename inside PRIVATE_UPLOAD_DIR
  original_name: string;
  mime_type: string;
  payment_status: VerificationStatus;
  payment_note: string | null;
  verified_by: number | null;
  verified_at: string | null;
  uploaded_at: string;
}

export interface StoredLeaderboardPlayer {
  registration_code: string;
  participant_name: string;
  institution: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  round_results: RoundOutcome[];
  buchholz: number;
  sonneborn_berger: number;
  manual_podium_rank?: 1 | 2 | 3 | null;
}

export interface DatabaseState {
  committee_passcode_hash: string | null;
  next_ids: {
    user: number;
    competition: number;
    category: number;
    registration: number;
    document: number;
    payment: number;
  };
  users: StoredUser[];
  competitions: Competition[];
  categories: StoredCategory[];
  registrations: StoredRegistration[];
  registration_documents: StoredDocument[];
  payments: StoredPayment[];
  leaderboard_rosters?: Record<number, StoredLeaderboardPlayer[]>;
  leaderboard_updated_at?: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.simpel_data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
export const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), '.simpel_private_uploads');

export const COMMITTEE_ACCOUNTS: {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  label: string;
}[] = [
  {
    user_id: 5,
    full_name: 'Admin Utama UKM Catur UNNES',
    email: 'admin@catur.unnes.ac.id',
    phone_number: '0812-2700-1100',
    role: 'ADMIN',
    label: 'Admin Utama (Verifikasi KTP/Bayar & Kelola Pemenang)',
  },
  {
    user_id: 1,
    full_name: 'Divisi Kesekretariatan (Kestari)',
    email: 'kestari@catur.unnes.ac.id',
    phone_number: '0812-2700-1101',
    role: 'KESTARI',
    label: 'Kestari (Verifikasi Administrasi & Rekap)',
  },
  {
    user_id: 2,
    full_name: 'Bendahara UKM Catur UNNES',
    email: 'bendahara@catur.unnes.ac.id',
    phone_number: '0812-2700-1102',
    role: 'BENDAHARA',
    label: 'Bendahara (Verifikasi Pembayaran & Rekap)',
  },
  {
    user_id: 3,
    full_name: 'Ketua Pelaksana Turnamen',
    email: 'ketua@catur.unnes.ac.id',
    phone_number: '0812-2700-1103',
    role: 'KETUA_PELAKSANA',
    label: 'Ketua Pelaksana (Dashboard & Laporan)',
  },
  {
    user_id: 4,
    full_name: 'Tim Pertandingan & Wasit',
    email: 'pertandingan@catur.unnes.ac.id',
    phone_number: '0812-2700-1104',
    role: 'TIM_PERTANDINGAN',
    label: 'Tim Pertandingan (Ekspor CSV Swiss-Manager)',
  },
];

export const DEMO_PARTICIPANT_ACCOUNTS: {
  user_id?: number;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  label: string;
}[] = [
  {
    user_id: 6,
    full_name: 'Peserta Simulasi UNNES',
    email: 'peserta@catur.unnes.ac.id',
    phone_number: '0812-2700-1200',
    role: 'PESERTA',
    label: 'Peserta Baru (Coba Alur Daftar KTP & QRIS)',
  },
  {
    full_name: 'Aditya Nugraha',
    email: 'aditya.nugraha@simulasi.unnes.ac.id',
    phone_number: '0813-2901-4401',
    role: 'PESERTA',
    label: 'Peserta Terverifikasi (Cek Status & E-Ticket)',
  },
];

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function ensurePrivateDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  if (!fs.existsSync(PRIVATE_UPLOAD_DIR)) {
    fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true, mode: 0o700 });
  }
}

export function resolvePrivateFilePath(fileName: string): string | null {
  const baseName = path.basename(fileName);
  if (!baseName || baseName !== fileName) return null;
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, baseName);
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) return null;
  return resolved;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function writeSeededMockSvg(
  fileName: string,
  title: string,
  lines: string[],
  accent: string
): void {
  const safePath = resolvePrivateFilePath(fileName);
  if (!safePath || fs.existsSync(safePath)) return;

  const lineEls = lines
    .map(
      (line, idx) =>
        `<text x="36" y="${124 + idx * 34}" fill="#161616" font-family="sans-serif" font-size="16" font-weight="600">${escapeXml(
          line
        )}</text>`
    )
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
  <rect width="600" height="360" rx="16" fill="#F4EFE0" stroke="#161616" stroke-width="6"/>
  <rect x="0" y="0" width="600" height="72" rx="12" fill="${accent}" stroke="#161616" stroke-width="5"/>
  <text x="36" y="45" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="800">${escapeXml(
    title
  )}</text>
  ${lineEls}
  <rect x="36" y="294" width="528" height="40" rx="8" fill="#FFD426" stroke="#161616" stroke-width="3"/>
  <text x="52" y="320" fill="#161616" font-family="monospace" font-size="13" font-weight="700">BERKAS SIMULASI PRIVAT · SIMPEL CATUR UNNES 2026</text>
</svg>`;

  fs.writeFileSync(safePath, svg, 'utf8');
}

export function saveUploadedFile(
  base64Data: string,
  originalName: string
): { fileName: string; mimeType: string; safeOriginalName: string } {
  ensurePrivateDirs();

  const dataUrlMatch = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    base64Data.trim()
  );
  if (!dataUrlMatch) {
    throw new Error('Format berkas tidak valid. Unggah file JPG, PNG, WebP, atau PDF.');
  }

  const rawBuffer = Buffer.from(dataUrlMatch[2], 'base64');

  const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
  if (rawBuffer.length === 0 || rawBuffer.length > MAX_BYTES) {
    throw new Error('Ukuran berkas harus antara 1 KB hingga 2 MB.');
  }

  // The file bytes are authoritative: browsers derive File.type from the file
  // extension, so a WebP saved as ".png" would otherwise be rejected on submit.
  let ext = '';
  let verifiedMime = '';
  const isPng =
    rawBuffer.length >= 4 &&
    rawBuffer[0] === 0x89 &&
    rawBuffer[1] === 0x50 &&
    rawBuffer[2] === 0x4e &&
    rawBuffer[3] === 0x47;
  const isJpeg =
    rawBuffer.length >= 3 &&
    rawBuffer[0] === 0xff &&
    rawBuffer[1] === 0xd8 &&
    rawBuffer[2] === 0xff;
  const isPdf =
    rawBuffer.length >= 4 &&
    rawBuffer[0] === 0x25 &&
    rawBuffer[1] === 0x50 &&
    rawBuffer[2] === 0x44 &&
    rawBuffer[3] === 0x46;
  const isWebp =
    rawBuffer.length >= 12 &&
    rawBuffer.toString('ascii', 0, 4) === 'RIFF' &&
    rawBuffer.toString('ascii', 8, 12) === 'WEBP';

  if (isPng) {
    ext = 'png';
    verifiedMime = 'image/png';
  } else if (isJpeg) {
    ext = 'jpg';
    verifiedMime = 'image/jpeg';
  } else if (isPdf) {
    ext = 'pdf';
    verifiedMime = 'application/pdf';
  } else if (isWebp) {
    ext = 'webp';
    verifiedMime = 'image/webp';
  } else {
    throw new Error(
      'Format berkas tidak dikenali. Unggah JPG, PNG, WebP, atau PDF.'
    );
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const targetPath = resolvePrivateFilePath(fileName);
  if (!targetPath) {
    throw new Error('Gagal menyimpan berkas secara aman.');
  }

  fs.writeFileSync(targetPath, rawBuffer, { mode: 0o600 });

  const safeOriginalName =
    path
      .basename(originalName || `dokumen.${ext}`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 80) || `dokumen.${ext}`;

  return { fileName, mimeType: verifiedMime, safeOriginalName };
}

function createSeedState(): DatabaseState {
  ensurePrivateDirs();

  const users: StoredUser[] = [
    ...COMMITTEE_ACCOUNTS.map((acc) => ({
      user_id: acc.user_id,
      full_name: acc.full_name,
      email: acc.email,
      phone_number: acc.phone_number,
      role: acc.role,
      password_hash: '',
      created_at: '2026-11-10T08:00:00+07:00',
    })),
    {
      user_id: 6,
      full_name: 'Peserta Simulasi UNNES',
      email: 'peserta@catur.unnes.ac.id',
      phone_number: '0812-2700-1200',
      role: 'PESERTA',
      password_hash: '',
      created_at: '2026-11-22T08:00:00+07:00',
    },
  ];

  const competitions: Competition[] = [
    {
      competition_id: 1,
      competition_name: 'Kejuaraan Catur UNNES 2026',
      description:
        'Turnamen Catur Rapid 7 Babak Sistem Swiss (15 menit + 5 detik increment) yang diselenggarakan UKM Catur Universitas Negeri Semarang.',
      start_date: '2026-12-12',
      end_date: '2026-12-12',
      registration_deadline: '2026-12-10T23:59:59+07:00',
      status: 'OPEN',
    },
  ];

  const categories: StoredCategory[] = [
    {
      category_id: 1,
      competition_id: 1,
      category_name: 'Open Putra',
      registration_fee: 75000,
      quota: 64,
      eligibility_hint: 'Mahasiswa aktif & pelajar putra tingkat nasional (unggah KTM / Identitas).',
    },
    {
      category_id: 2,
      competition_id: 1,
      category_name: 'Open Putri',
      registration_fee: 75000,
      quota: 32,
      eligibility_hint: 'Mahasiswa aktif & pelajar putri tingkat nasional (unggah KTM / Identitas).',
    },
    {
      category_id: 3,
      competition_id: 1,
      category_name: 'U-16',
      registration_fee: 50000,
      quota: 32,
      eligibility_hint: 'Pelajar usia maksimal 16 tahun (unggah Kartu Pelajar / KIA / Akta).',
    },
    {
      category_id: 4,
      competition_id: 1,
      category_name: 'U-12',
      registration_fee: 50000,
      quota: 32,
      eligibility_hint: 'Pelajar usia maksimal 12 tahun (unggah Kartu Pelajar / KIA).',
    },
  ];

  interface SeedParticipantSpec {
    name: string;
    email: string;
    phone: string;
    identity: string;
    institution: string;
    categoryId: number;
    title: string | null;
    rating: number | null;
    ratingSource: RatingSource | null;
    adminStatus: VerificationStatus;
    adminNote: string | null;
    paymentStatus: VerificationStatus;
    paymentNote: string | null;
    registeredAt: string;
    docType: DocumentType;
  }

  // Grounded simulation dataset reflecting Tables 4.4 & 4.5 of the SIM PDF
  const seedSpecs: SeedParticipantSpec[] = [
    {
      name: 'Aditya Nugraha',
      email: 'aditya.nugraha@simulasi.unnes.ac.id',
      phone: '0813-2901-4401',
      identity: '2404010042',
      institution: 'Universitas Negeri Semarang',
      categoryId: 1,
      title: 'MN',
      rating: 1820,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'KTM aktif terbaca jelas.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Sesuai mutasi BRI 22 Nov.',
      registeredAt: '2026-11-22T09:12:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Bagas Pratama',
      email: 'bagas.pratama@simulasi.undip.ac.id',
      phone: '0856-4112-8802',
      identity: '2204010017',
      institution: 'Universitas Diponegoro',
      categoryId: 1,
      title: null,
      rating: 1755,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'Identitas sesuai KTM.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Mutasi terkonfirmasi.',
      registeredAt: '2026-11-22T14:02:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Citra Lestari',
      email: 'citra.lestari@simulasi.unnes.ac.id',
      phone: '0812-8831-0003',
      identity: '2404130019',
      institution: 'Universitas Negeri Semarang',
      categoryId: 2,
      title: null,
      rating: 1610,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'Dokumen lengkap.',
      paymentStatus: 'PENDING',
      paymentNote: null,
      registeredAt: '2026-11-23T10:15:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Dimas Aryo Wibowo',
      email: 'dimas.wibowo@simulasi.sman1smg.sch.id',
      phone: '0857-2201-7704',
      identity: '0094812004',
      institution: 'SMA Negeri 1 Semarang',
      categoryId: 3,
      title: null,
      rating: 1540,
      ratingSource: 'FIDE',
      adminStatus: 'APPROVED',
      adminNote: 'Kartu pelajar sesuai batas usia U-16.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Transfer Rp50.000 cocok.',
      registeredAt: '2026-11-23T16:40:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Elina Rahma',
      email: 'elina.rahma@simulasi.walisongo.ac.id',
      phone: '0819-3304-5505',
      identity: '2308010032',
      institution: 'UIN Walisongo Semarang',
      categoryId: 2,
      title: null,
      rating: null,
      ratingSource: null,
      adminStatus: 'APPROVED',
      adminNote: 'KTM valid.',
      paymentStatus: 'NEEDS_REVISION',
      paymentNote: 'Bukti transfer terpotong di bagian tanggal & nominal. Mohon unggah ulang tangkapan layar penuh.',
      registeredAt: '2026-11-24T11:20:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Fajar Ramadhan',
      email: 'fajar.ramadhan@simulasi.smpn3smg.sch.id',
      phone: '0852-9011-3306',
      identity: '0142091106',
      institution: 'SMP Negeri 3 Semarang',
      categoryId: 4,
      title: null,
      rating: 1280,
      ratingSource: 'PERCASI',
      adminStatus: 'NEEDS_REVISION',
      adminNote: 'Scan Kartu Pelajar buram pada tahun lahir. Unggah ulang bagian yang terbaca jelas.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Mutasi sesuai Rp50.000.',
      registeredAt: '2026-11-24T15:05:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Gita Permata',
      email: 'gita.permata@simulasi.unnes.ac.id',
      phone: '0813-7745-1207',
      identity: '2404130055',
      institution: 'Universitas Negeri Semarang',
      categoryId: 1,
      title: null,
      rating: 1690,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'Data sesuai.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Sesuai mutasi.',
      registeredAt: '2026-11-25T08:45:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Haris Setiawan',
      email: 'haris.setiawan@simulasi.sman5smg.sch.id',
      phone: '0821-4409-8808',
      identity: '0098114008',
      institution: 'SMA Negeri 5 Semarang',
      categoryId: 3,
      title: null,
      rating: 1725,
      ratingSource: 'PERCASI',
      adminStatus: 'PENDING',
      adminNote: null,
      paymentStatus: 'APPROVED',
      paymentNote: 'Nominal Rp50.000 sesuai.',
      registeredAt: '2026-11-25T13:30:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Intan Maharani',
      email: 'intan.maharani@simulasi.unika.ac.id',
      phone: '0815-6620-9909',
      identity: '2302010009',
      institution: 'Universitas Katolik Soegijapranata',
      categoryId: 2,
      title: null,
      rating: 1580,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'KTM diverifikasi.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Sesuai mutasi.',
      registeredAt: '2026-11-26T09:10:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Joko Susilo',
      email: 'joko.susilo@simulasi.merahputih.id',
      phone: '0812-1190-2210',
      identity: '3374011204030010',
      institution: 'Klub Catur Merah Putih Semarang',
      categoryId: 1,
      title: null,
      rating: 1440,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'Identitas valid.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Mutasi sesuai.',
      registeredAt: '2026-11-26T14:50:00+07:00',
      docType: 'IDENTITAS',
    },
    {
      name: 'Kurniawan Putra',
      email: 'kurniawan.putra@simulasi.udinus.ac.id',
      phone: '0858-7712-3311',
      identity: 'A11.2024.15111',
      institution: 'Universitas Dian Nuswantoro',
      categoryId: 1,
      title: 'CM',
      rating: 1910,
      ratingSource: 'FIDE',
      adminStatus: 'PENDING',
      adminNote: null,
      paymentStatus: 'PENDING',
      paymentNote: null,
      registeredAt: '2026-11-27T10:25:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Laila Nur Azizah',
      email: 'laila.azizah@simulasi.sdn01.sch.id',
      phone: '0813-9901-4412',
      identity: '0151120012',
      institution: 'SD Negeri Sekaran 01 Semarang',
      categoryId: 4,
      title: null,
      rating: null,
      ratingSource: null,
      adminStatus: 'APPROVED',
      adminNote: 'KIA sesuai usia U-12.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Mutasi sesuai.',
      registeredAt: '2026-11-27T16:10:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Naufal Hakim',
      email: 'naufal.hakim@simulasi.sman3smg.sch.id',
      phone: '0877-3100-5513',
      identity: '0095510013',
      institution: 'SMA Negeri 3 Semarang',
      categoryId: 3,
      title: null,
      rating: 1620,
      ratingSource: 'PERCASI',
      adminStatus: 'APPROVED',
      adminNote: 'Kartu pelajar valid.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Sesuai mutasi.',
      registeredAt: '2026-11-28T08:15:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Putri Ayu Wulandari',
      email: 'putri.wulandari@simulasi.unnes.ac.id',
      phone: '0812-3390-6614',
      identity: '2404130088',
      institution: 'Universitas Negeri Semarang',
      categoryId: 2,
      title: null,
      rating: 1495,
      ratingSource: 'PERCASI',
      adminStatus: 'PENDING',
      adminNote: null,
      paymentStatus: 'PENDING',
      paymentNote: null,
      registeredAt: '2026-11-28T11:40:00+07:00',
      docType: 'KTM',
    },
    {
      name: 'Rafi Akbar',
      email: 'rafi.akbar@simulasi.smpn2smg.sch.id',
      phone: '0856-2298-7715',
      identity: '0148890015',
      institution: 'SMP Negeri 2 Semarang',
      categoryId: 4,
      title: null,
      rating: 1345,
      ratingSource: 'PERCASI',
      adminStatus: 'PENDING',
      adminNote: null,
      paymentStatus: 'APPROVED',
      paymentNote: 'Transfer sesuai.',
      registeredAt: '2026-11-28T13:05:00+07:00',
      docType: 'KARTU_PELAJAR',
    },
    {
      name: 'Salsa Bila Khairunnisa',
      email: 'salsa.bila@simulasi.undip.ac.id',
      phone: '0819-4482-8816',
      identity: '24060122140016',
      institution: 'Universitas Diponegoro',
      categoryId: 2,
      title: null,
      rating: 1660,
      ratingSource: 'FIDE',
      adminStatus: 'APPROVED',
      adminNote: 'KTM diverifikasi.',
      paymentStatus: 'APPROVED',
      paymentNote: 'Mutasi sesuai.',
      registeredAt: '2026-11-28T15:20:00+07:00',
      docType: 'KTM',
    },
  ];

  const registrations: StoredRegistration[] = [];
  const registration_documents: StoredDocument[] = [];
  const payments: StoredPayment[] = [];

  let nextUserId = 10;
  let nextRegId = 1;
  let nextDocId = 1;
  let nextPayId = 1;

  for (const spec of seedSpecs) {
    const userId = nextUserId++;
    users.push({
      user_id: userId,
      full_name: spec.name,
      email: spec.email,
      phone_number: spec.phone,
      role: 'PESERTA',
      password_hash: '', // simulated seed participant; real participants self-register
      created_at: spec.registeredAt,
    });

    const regId = nextRegId++;
    const regCode = `REG-2026-${String(regId).padStart(4, '0')}`;
    const cat = categories.find((c) => c.category_id === spec.categoryId)!;

    registrations.push({
      registration_id: regId,
      user_id: userId,
      category_id: spec.categoryId,
      registration_code: regCode,
      participant_name: spec.name,
      identity_number: spec.identity,
      institution: spec.institution,
      chess_title: spec.title,
      chess_rating: spec.rating,
      rating_source: spec.ratingSource,
      admin_status: spec.adminStatus,
      admin_note: spec.adminNote,
      admin_verified_by: spec.adminStatus === 'PENDING' ? null : 1,
      admin_verified_at: spec.adminStatus === 'PENDING' ? null : spec.registeredAt,
      registered_at: spec.registeredAt,
    });

    const docFileName = `seed_doc_${regId}.svg`;
    writeSeededMockSvg(
      docFileName,
      `DOKUMEN ${spec.docType} — ${regCode}`,
      [
        `Nama Peserta : ${spec.name}`,
        `NIM / NIK    : ${spec.identity}`,
        `Institusi    : ${spec.institution}`,
        `Kategori     : ${cat.category_name}`,
      ],
      '#1560DB'
    );

    registration_documents.push({
      document_id: nextDocId++,
      registration_id: regId,
      document_type: spec.docType,
      file_path: docFileName,
      original_name: `${spec.docType.toLowerCase()}_${spec.name.split(' ')[0].toLowerCase()}.svg`,
      mime_type: 'image/svg+xml',
      uploaded_at: spec.registeredAt,
    });

    const payFileName = `seed_pay_${regId}.svg`;
    writeSeededMockSvg(
      payFileName,
      `BUKTI TRANSFER — ${regCode}`,
      [
        `Pengirim  : ${spec.name}`,
        `Tujuan    : BRI 0412-01-009812-50-4 (UKM Catur UNNES)`,
        `Nominal   : Rp ${cat.registration_fee.toLocaleString('id-ID')}`,
        `Tanggal   : ${spec.registeredAt.slice(0, 10)} · Status: BERHASIL`,
      ],
      '#E84118'
    );

    payments.push({
      payment_id: nextPayId++,
      registration_id: regId,
      amount: cat.registration_fee,
      payment_proof: payFileName,
      original_name: `transfer_${spec.name.split(' ')[0].toLowerCase()}.svg`,
      mime_type: 'image/svg+xml',
      payment_status: spec.paymentStatus,
      payment_note: spec.paymentNote,
      verified_by: spec.paymentStatus === 'PENDING' ? null : 2,
      verified_at: spec.paymentStatus === 'PENDING' ? null : spec.registeredAt,
      uploaded_at: spec.registeredAt,
    });
  }

  return {
    committee_passcode_hash: null,
    next_ids: {
      user: nextUserId,
      competition: 2,
      category: 5,
      registration: nextRegId,
      document: nextDocId,
      payment: nextPayId,
    },
    users,
    competitions,
    categories,
    registrations,
    registration_documents,
    payments,
    leaderboard_rosters: cloneDefaultLeaderboardRosters(),
    leaderboard_updated_at: null,
  };
}

let cachedState: DatabaseState | null = null;

function ensureStoreMigrations(state: DatabaseState): boolean {
  let dirty = false;

  // Ensure every predefined committee account (including ADMIN) exists
  for (const acc of COMMITTEE_ACCOUNTS) {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === acc.email.toLowerCase() || u.user_id === acc.user_id
    );
    if (!exists) {
      state.users.unshift({
        user_id: acc.user_id,
        full_name: acc.full_name,
        email: acc.email,
        phone_number: acc.phone_number,
        role: acc.role,
        password_hash: '',
        created_at: '2026-11-22T08:00:00+07:00',
      });
      dirty = true;
    }
  }

  // Ensure demo participant account exists
  const demoPesertaExists = state.users.some(
    (u) => u.email.toLowerCase() === 'peserta@catur.unnes.ac.id'
  );
  if (!demoPesertaExists) {
    state.users.push({
      user_id: 6,
      full_name: 'Peserta Simulasi UNNES',
      email: 'peserta@catur.unnes.ac.id',
      phone_number: '0812-2700-1200',
      role: 'PESERTA',
      password_hash: '',
      created_at: '2026-11-22T08:00:00+07:00',
    });
    dirty = true;
  }

  // Ensure mutable leaderboard rosters exist for all categories
  if (!state.leaderboard_rosters) {
    state.leaderboard_rosters = cloneDefaultLeaderboardRosters();
    dirty = true;
  } else {
    const defaults = cloneDefaultLeaderboardRosters();
    for (const cat of state.categories) {
      if (!Array.isArray(state.leaderboard_rosters[cat.category_id])) {
        state.leaderboard_rosters[cat.category_id] = defaults[cat.category_id] ?? [];
        dirty = true;
      }
    }
  }

  return dirty;
}

export function getStore(): DatabaseState {
  if (cachedState) return cachedState;
  ensurePrivateDirs();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      cachedState = JSON.parse(raw) as DatabaseState;
      if (ensureStoreMigrations(cachedState)) {
        persistStore();
      }
      return cachedState;
    } catch {
      // Fall back to fresh seed if corrupted
    }
  }
  cachedState = createSeedState();
  persistStore();
  return cachedState;
}

export function persistStore(): void {
  if (!cachedState) return;
  ensurePrivateDirs();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(cachedState, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    phone_number: user.phone_number,
    role: user.role,
    created_at: user.created_at,
  };
}

export function getCategoriesWithQuota(competitionId?: number): CategoryWithQuota[] {
  const db = getStore();
  const list = competitionId
    ? db.categories.filter((c) => c.competition_id === competitionId)
    : db.categories;

  return list.map((cat) => {
    const registeredCount = db.registrations.filter(
      (r) => r.category_id === cat.category_id
    ).length;
    return {
      ...cat,
      registered_count: registeredCount,
      remaining_quota: Math.max(0, cat.quota - registeredCount),
    };
  });
}

export function hydrateRegistration(reg: StoredRegistration): RegistrationDetail {
  const db = getStore();
  const cat = db.categories.find((c) => c.category_id === reg.category_id);
  const comp = cat
    ? db.competitions.find((c) => c.competition_id === cat.competition_id)
    : undefined;
  const adminVerifier = reg.admin_verified_by
    ? db.users.find((u) => u.user_id === reg.admin_verified_by)
    : undefined;

  const docs = db.registration_documents
    .filter((d) => d.registration_id === reg.registration_id)
    .map((d) => ({
      document_id: d.document_id,
      registration_id: d.registration_id,
      document_type: d.document_type,
      original_name: d.original_name,
      mime_type: d.mime_type,
      uploaded_at: d.uploaded_at,
    }));

  const pay = db.payments.find((p) => p.registration_id === reg.registration_id);
  const payVerifier = pay?.verified_by
    ? db.users.find((u) => u.user_id === pay.verified_by)
    : undefined;

  return {
    registration_id: reg.registration_id,
    user_id: reg.user_id,
    category_id: reg.category_id,
    competition_id: comp?.competition_id ?? 1,
    competition_name: comp?.competition_name ?? 'Kejuaraan Catur UNNES 2026',
    category_name: cat?.category_name ?? '-',
    category_fee: cat?.registration_fee ?? 0,
    registration_code: reg.registration_code,
    participant_name: reg.participant_name,
    identity_number: reg.identity_number,
    institution: reg.institution,
    chess_title: reg.chess_title,
    chess_rating: reg.chess_rating,
    rating_source: reg.rating_source,
    admin_status: reg.admin_status,
    admin_note: reg.admin_note,
    admin_verified_by: reg.admin_verified_by,
    admin_verified_by_name: adminVerifier?.full_name ?? null,
    admin_verified_at: reg.admin_verified_at,
    registered_at: reg.registered_at,
    documents: docs,
    payment: pay
      ? {
          payment_id: pay.payment_id,
          registration_id: pay.registration_id,
          amount: pay.amount,
          original_name: pay.original_name,
          mime_type: pay.mime_type,
          payment_status: pay.payment_status,
          payment_note: pay.payment_note,
          verified_by: pay.verified_by,
          verified_by_name: payVerifier?.full_name ?? null,
          verified_at: pay.verified_at,
          uploaded_at: pay.uploaded_at,
        }
      : null,
    status_akhir: computeFinalStatus(reg.admin_status, pay?.payment_status ?? null),
  };
}

export function buildDashboardData(daysFilter?: number): DashboardResponse {
  const db = getStore();
  const competition = db.competitions[0];
  const allRegs = db.registrations.map(hydrateRegistration);

  let filteredRegs = allRegs;
  if (daysFilter && daysFilter > 0) {
    // Anchor to latest date in dataset or today so seeded data always stays visible
    const latestMs = Math.max(
      Date.now(),
      ...allRegs.map((r) => new Date(r.registered_at).getTime())
    );
    const cutoff = latestMs - daysFilter * 24 * 60 * 60 * 1000;
    filteredRegs = allRegs.filter((r) => new Date(r.registered_at).getTime() >= cutoff);
  }

  let terverifikasi = 0;
  let menunggu_verifikasi = 0;
  let perlu_perbaikan = 0;
  let total_penerimaan_terverifikasi = 0;
  let pembayaran_disetujui = 0;
  let pembayaran_menunggu = 0;
  let pembayaran_perlu_perbaikan = 0;

  for (const r of filteredRegs) {
    if (r.status_akhir === 'Terverifikasi') terverifikasi++;
    else if (r.status_akhir === 'Perlu Perbaikan') perlu_perbaikan++;
    else menunggu_verifikasi++;

    const pStatus = r.payment?.payment_status ?? 'PENDING';
    if (pStatus === 'APPROVED') {
      pembayaran_disetujui++;
      total_penerimaan_terverifikasi += r.payment?.amount ?? 0;
    } else if (pStatus === 'NEEDS_REVISION') {
      pembayaran_perlu_perbaikan++;
    } else {
      pembayaran_menunggu++;
    }
  }

  const categories: DashboardCategoryRow[] = db.categories.map((cat) => {
    const catRegs = filteredRegs.filter((r) => r.category_id === cat.category_id);
    const allCatCount = db.registrations.filter(
      (r) => r.category_id === cat.category_id
    ).length;
    const verified = catRegs.filter((r) => r.status_akhir === 'Terverifikasi').length;
    const revision = catRegs.filter((r) => r.status_akhir === 'Perlu Perbaikan').length;
    const pending = catRegs.length - verified - revision;

    return {
      category_id: cat.category_id,
      category_name: cat.category_name,
      quota: cat.quota,
      terdaftar: catRegs.length,
      terverifikasi: verified,
      menunggu: pending,
      perlu_perbaikan: revision,
      sisa_kuota: Math.max(0, cat.quota - allCatCount),
    };
  });

  // Group daily trend by YYYY-MM-DD of registered_at
  const byDay = new Map<string, number>();
  for (const r of filteredRegs) {
    const dayKey = r.registered_at.slice(0, 10);
    byDay.set(dayKey, (byDay.get(dayKey) ?? 0) + 1);
  }
  const sortedDays = Array.from(byDay.keys()).sort();
  const daily_trend: DashboardDailyPoint[] = sortedDays.map((day) => {
    const [y, m, d] = day.split('-');
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    const monthLabel = months[Math.max(0, Number(m) - 1)] ?? m;
    return {
      date: day,
      label: `${Number(d)} ${monthLabel}`,
      count: byDay.get(day) ?? 0,
    };
  });

  const total_kuota = db.categories.reduce((acc, c) => acc + c.quota, 0);
  const total_all_registered = db.registrations.length;

  return {
    competition,
    generated_at: new Date().toISOString(),
    summary: {
      total_pendaftar: filteredRegs.length,
      terverifikasi,
      menunggu_verifikasi,
      perlu_perbaikan,
      total_kuota,
      sisa_kuota: Math.max(0, total_kuota - total_all_registered),
      total_penerimaan_terverifikasi,
      pembayaran_disetujui,
      pembayaran_menunggu,
      pembayaran_perlu_perbaikan,
    },
    categories,
    daily_trend,
  };
}

interface SwissSeedPlayer {
  registration_code: string;
  participant_name: string;
  institution: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  round_results: RoundOutcome[];
  buchholz: number;
  sonneborn_berger: number;
}

const SWISS_TOURNAMENT_ROSTERS: Record<number, SwissSeedPlayer[]> = {
  // Category 1: Open Putra (12 players, 7 rounds Swiss Rapid 15+5)
  1: [
    {
      registration_code: 'REG-2026-0101',
      participant_name: 'Fikri Ramadhan Putra',
      institution: 'Universitas Gadjah Mada',
      chess_title: 'FM',
      chess_rating: 2145,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'W', 'D', 'W', 'W', 'W'],
      buchholz: 33.5,
      sonneborn_berger: 31.25,
    },
    {
      registration_code: 'REG-2026-0001',
      participant_name: 'Aditya Nugraha',
      institution: 'Universitas Negeri Semarang',
      chess_title: 'MN',
      chess_rating: 1820,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'D', 'W', 'W', 'D', 'W'],
      buchholz: 32.0,
      sonneborn_berger: 27.75,
    },
    {
      registration_code: 'REG-2026-0102',
      participant_name: 'Rizky Mahendra',
      institution: 'Institut Teknologi Bandung',
      chess_title: 'CM',
      chess_rating: 1995,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'L', 'W', 'W', 'W', 'D'],
      buchholz: 31.5,
      sonneborn_berger: 25.0,
    },
    {
      registration_code: 'REG-2026-0002',
      participant_name: 'Bagas Pratama',
      institution: 'Universitas Diponegoro',
      chess_title: null,
      chess_rating: 1755,
      rating_source: 'PERCASI',
      round_results: ['W', 'D', 'W', 'W', 'L', 'W', 'W'],
      buchholz: 30.0,
      sonneborn_berger: 22.5,
    },
    {
      registration_code: 'REG-2026-0103',
      participant_name: 'Hendra Wijaya Kusuma',
      institution: 'Universitas Sebelas Maret',
      chess_title: 'MP',
      chess_rating: 1880,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'W', 'W', 'W', 'D', 'D'],
      buchholz: 29.5,
      sonneborn_berger: 20.25,
    },
    {
      registration_code: 'REG-2026-0007',
      participant_name: 'Gita Permata',
      institution: 'Universitas Negeri Semarang',
      chess_title: null,
      chess_rating: 1690,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'L', 'D', 'W', 'L', 'W'],
      buchholz: 28.5,
      sonneborn_berger: 17.75,
    },
    {
      registration_code: 'REG-2026-0104',
      participant_name: 'Yusuf Al-Farizi',
      institution: 'Universitas Brawijaya',
      chess_title: null,
      chess_rating: 1790,
      rating_source: 'FIDE',
      round_results: ['D', 'W', 'W', 'L', 'D', 'W', 'D'],
      buchholz: 27.5,
      sonneborn_berger: 16.5,
    },
    {
      registration_code: 'REG-2026-0105',
      participant_name: 'Bima Sakti Santoso',
      institution: 'Universitas Negeri Yogyakarta',
      chess_title: null,
      chess_rating: 1715,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'W', 'D', 'L', 'W', 'D'],
      buchholz: 26.5,
      sonneborn_berger: 14.0,
    },
    {
      registration_code: 'REG-2026-0106',
      participant_name: 'Danang Kurniawan',
      institution: 'Politeknik Negeri Semarang',
      chess_title: null,
      chess_rating: 1645,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'D', 'L', 'W', 'D', 'W'],
      buchholz: 25.0,
      sonneborn_berger: 13.25,
    },
    {
      registration_code: 'REG-2026-0010',
      participant_name: 'Joko Susilo',
      institution: 'Klub Catur Merah Putih Semarang',
      chess_title: null,
      chess_rating: 1440,
      rating_source: 'PERCASI',
      round_results: ['L', 'D', 'W', 'L', 'W', 'L', 'W'],
      buchholz: 24.0,
      sonneborn_berger: 11.0,
    },
    {
      registration_code: 'REG-2026-0107',
      participant_name: 'Arif Budiman',
      institution: 'Universitas Islam Sultan Agung',
      chess_title: null,
      chess_rating: 1580,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'L', 'D', 'L', 'W', 'D'],
      buchholz: 22.5,
      sonneborn_berger: 8.75,
    },
    {
      registration_code: 'REG-2026-0108',
      participant_name: 'Reza Pahlevi',
      institution: 'Universitas Semarang',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'L', 'D', 'W', 'L', 'D', 'L'],
      buchholz: 20.5,
      sonneborn_berger: 5.5,
    },
  ],

  // Category 2: Open Putri (12 players, 7 rounds Swiss Rapid 15+5)
  2: [
    {
      registration_code: 'REG-2026-0201',
      participant_name: 'Nadia Kartika Dewi',
      institution: 'Universitas Gadjah Mada',
      chess_title: 'WFM',
      chess_rating: 1965,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'W', 'W', 'D', 'W', 'W'],
      buchholz: 32.5,
      sonneborn_berger: 30.25,
    },
    {
      registration_code: 'REG-2026-0016',
      participant_name: 'Salsa Bila Khairunnisa',
      institution: 'Universitas Diponegoro',
      chess_title: 'WNM',
      chess_rating: 1660,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'D', 'W', 'W', 'L', 'W'],
      buchholz: 31.0,
      sonneborn_berger: 24.5,
    },
    {
      registration_code: 'REG-2026-0202',
      participant_name: 'Aulia Rahmawati',
      institution: 'Universitas Negeri Semarang',
      chess_title: null,
      chess_rating: 1710,
      rating_source: 'PERCASI',
      round_results: ['W', 'D', 'W', 'L', 'W', 'W', 'W'],
      buchholz: 30.0,
      sonneborn_berger: 22.75,
    },
    {
      registration_code: 'REG-2026-0009',
      participant_name: 'Intan Maharani',
      institution: 'Universitas Katolik Soegijapranata',
      chess_title: null,
      chess_rating: 1580,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'L', 'W', 'D', 'W', 'D'],
      buchholz: 29.0,
      sonneborn_berger: 20.0,
    },
    {
      registration_code: 'REG-2026-0203',
      participant_name: 'Zahra Salsabila',
      institution: 'Universitas Sebelas Maret',
      chess_title: null,
      chess_rating: 1645,
      rating_source: 'PERCASI',
      round_results: ['D', 'W', 'W', 'L', 'W', 'D', 'W'],
      buchholz: 28.0,
      sonneborn_berger: 19.25,
    },
    {
      registration_code: 'REG-2026-0204',
      participant_name: 'Meilani Putri Anggraini',
      institution: 'Universitas Negeri Yogyakarta',
      chess_title: null,
      chess_rating: 1605,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'W', 'W', 'L', 'W', 'D'],
      buchholz: 27.5,
      sonneborn_berger: 16.5,
    },
    {
      registration_code: 'REG-2026-0205',
      participant_name: 'Sekar Arum Wulandari',
      institution: 'Universitas Airlangga',
      chess_title: null,
      chess_rating: 1550,
      rating_source: 'FIDE',
      round_results: ['W', 'D', 'L', 'W', 'D', 'L', 'W'],
      buchholz: 26.5,
      sonneborn_berger: 14.75,
    },
    {
      registration_code: 'REG-2026-0206',
      participant_name: 'Dina Safitri',
      institution: 'Universitas Negeri Semarang',
      chess_title: null,
      chess_rating: 1510,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'W', 'L', 'D', 'W', 'D'],
      buchholz: 25.0,
      sonneborn_berger: 13.0,
    },
    {
      registration_code: 'REG-2026-0207',
      participant_name: 'Anisa Nurul Hidayah',
      institution: 'UIN Walisongo Semarang',
      chess_title: null,
      chess_rating: 1465,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'L', 'W', 'D', 'L', 'W'],
      buchholz: 24.0,
      sonneborn_berger: 11.25,
    },
    {
      registration_code: 'REG-2026-0208',
      participant_name: 'Nabila Azzahra',
      institution: 'Universitas Dian Nuswantoro',
      chess_title: null,
      chess_rating: 1420,
      rating_source: 'PERCASI',
      round_results: ['D', 'L', 'W', 'L', 'W', 'D', 'L'],
      buchholz: 23.0,
      sonneborn_berger: 9.5,
    },
    {
      registration_code: 'REG-2026-0209',
      participant_name: 'Tiara Kusumawati',
      institution: 'Klub Catur Tugu Muda',
      chess_title: null,
      chess_rating: 1390,
      rating_source: 'PERCASI',
      round_results: ['L', 'L', 'W', 'D', 'L', 'W', 'L'],
      buchholz: 21.5,
      sonneborn_berger: 7.25,
    },
    {
      registration_code: 'REG-2026-0210',
      participant_name: 'Rani Puspitasari',
      institution: 'Universitas Muhammadiyah Semarang',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'D', 'L', 'L', 'W', 'L', 'D'],
      buchholz: 19.5,
      sonneborn_berger: 4.75,
    },
  ],

  // Category 3: U-16 (12 players, 7 rounds Swiss Rapid 15+5)
  3: [
    {
      registration_code: 'REG-2026-0013',
      participant_name: 'Naufal Hakim',
      institution: 'SMA Negeri 3 Semarang',
      chess_title: null,
      chess_rating: 1620,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'W', 'D', 'W', 'W', 'D'],
      buchholz: 32.0,
      sonneborn_berger: 27.5,
    },
    {
      registration_code: 'REG-2026-0004',
      participant_name: 'Dimas Aryo Wibowo',
      institution: 'SMA Negeri 1 Semarang',
      chess_title: null,
      chess_rating: 1540,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'D', 'W', 'L', 'W', 'W'],
      buchholz: 31.0,
      sonneborn_berger: 24.25,
    },
    {
      registration_code: 'REG-2026-0301',
      participant_name: 'Alvaro Pratama',
      institution: 'SMA Kolese Loyola Semarang',
      chess_title: null,
      chess_rating: 1590,
      rating_source: 'FIDE',
      round_results: ['W', 'D', 'W', 'W', 'W', 'L', 'W'],
      buchholz: 29.5,
      sonneborn_berger: 22.0,
    },
    {
      registration_code: 'REG-2026-0302',
      participant_name: 'Kayla Nadira Putri',
      institution: 'SMA Negeri 2 Semarang',
      chess_title: null,
      chess_rating: 1525,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'L', 'W', 'D', 'W', 'D'],
      buchholz: 28.5,
      sonneborn_berger: 19.5,
    },
    {
      registration_code: 'REG-2026-0303',
      participant_name: 'Farhan Zaki Maulana',
      institution: 'MAN 1 Kota Semarang',
      chess_title: null,
      chess_rating: 1495,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'W', 'D', 'W', 'W', 'L'],
      buchholz: 27.5,
      sonneborn_berger: 17.25,
    },
    {
      registration_code: 'REG-2026-0304',
      participant_name: 'Raka Aditya Nugroho',
      institution: 'SMP Negeri 2 Semarang',
      chess_title: null,
      chess_rating: 1470,
      rating_source: 'PERCASI',
      round_results: ['D', 'W', 'L', 'W', 'W', 'D', 'D'],
      buchholz: 26.5,
      sonneborn_berger: 16.0,
    },
    {
      registration_code: 'REG-2026-0305',
      participant_name: 'Daffa Rizqullah',
      institution: 'SMA Negeri 4 Semarang',
      chess_title: null,
      chess_rating: 1435,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'W', 'L', 'W', 'L', 'W'],
      buchholz: 25.5,
      sonneborn_berger: 13.75,
    },
    {
      registration_code: 'REG-2026-0306',
      participant_name: 'Syahira Azzahra',
      institution: 'SMP Negeri 5 Semarang',
      chess_title: null,
      chess_rating: 1410,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'D', 'W', 'L', 'W', 'D'],
      buchholz: 24.5,
      sonneborn_berger: 12.5,
    },
    {
      registration_code: 'REG-2026-0307',
      participant_name: 'M. Ihsan Fadillah',
      institution: 'SMA Negeri 9 Semarang',
      chess_title: null,
      chess_rating: 1375,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'L', 'D', 'W', 'D', 'D'],
      buchholz: 23.0,
      sonneborn_berger: 10.25,
    },
    {
      registration_code: 'REG-2026-0308',
      participant_name: 'Kevin Wijaya',
      institution: 'SMP Karangturi Semarang',
      chess_title: null,
      chess_rating: 1340,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'L', 'W', 'L', 'D', 'D'],
      buchholz: 22.0,
      sonneborn_berger: 8.5,
    },
    {
      registration_code: 'REG-2026-0309',
      participant_name: 'Bintang Ramadhan',
      institution: 'SMP Negeri 12 Semarang',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'L', 'W', 'L', 'D', 'W', 'L'],
      buchholz: 20.5,
      sonneborn_berger: 6.75,
    },
    {
      registration_code: 'REG-2026-0310',
      participant_name: 'Aisyah Fitriani',
      institution: 'MTs Negeri 1 Semarang',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'D', 'L', 'L', 'L', 'W', 'D'],
      buchholz: 19.0,
      sonneborn_berger: 4.5,
    },
  ],

  // Category 4: U-12 (12 players, 7 rounds Swiss Rapid 15+5)
  4: [
    {
      registration_code: 'REG-2026-0401',
      participant_name: 'Kenzo Alvaro Santoso',
      institution: 'SD Karangturi Semarang',
      chess_title: null,
      chess_rating: 1410,
      rating_source: 'FIDE',
      round_results: ['W', 'W', 'W', 'W', 'W', 'D', 'W'],
      buchholz: 33.0,
      sonneborn_berger: 30.5,
    },
    {
      registration_code: 'REG-2026-0402',
      participant_name: 'Atharizz Rayyan Malik',
      institution: 'SD Islam Al Azhar 25 Semarang',
      chess_title: null,
      chess_rating: 1365,
      rating_source: 'PERCASI',
      round_results: ['W', 'W', 'D', 'W', 'W', 'W', 'L'],
      buchholz: 31.5,
      sonneborn_berger: 24.0,
    },
    {
      registration_code: 'REG-2026-0012',
      participant_name: 'Laila Nur Azizah',
      institution: 'SD Negeri Sekaran 01 Semarang',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['W', 'W', 'L', 'W', 'W', 'D', 'W'],
      buchholz: 30.0,
      sonneborn_berger: 22.25,
    },
    {
      registration_code: 'REG-2026-0403',
      participant_name: 'Rafael Putra Wijaya',
      institution: 'SD Bernardus Semarang',
      chess_title: null,
      chess_rating: 1320,
      rating_source: 'PERCASI',
      round_results: ['W', 'D', 'W', 'L', 'W', 'W', 'D'],
      buchholz: 29.0,
      sonneborn_berger: 19.75,
    },
    {
      registration_code: 'REG-2026-0404',
      participant_name: 'Clarissa Aurelia Tan',
      institution: 'SD Tritunggal Semarang',
      chess_title: null,
      chess_rating: 1290,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'W', 'W', 'D', 'W', 'L'],
      buchholz: 27.5,
      sonneborn_berger: 16.5,
    },
    {
      registration_code: 'REG-2026-0405',
      participant_name: 'Gibran Al-Fatih',
      institution: 'SD IT Bina Amal Semarang',
      chess_title: null,
      chess_rating: 1265,
      rating_source: 'PERCASI',
      round_results: ['D', 'W', 'W', 'L', 'W', 'L', 'W'],
      buchholz: 26.5,
      sonneborn_berger: 15.75,
    },
    {
      registration_code: 'REG-2026-0406',
      participant_name: 'Hafidz Zulfikar',
      institution: 'SD Negeri Pedalangan 02',
      chess_title: null,
      chess_rating: 1240,
      rating_source: 'PERCASI',
      round_results: ['W', 'L', 'D', 'W', 'L', 'W', 'D'],
      buchholz: 25.0,
      sonneborn_berger: 13.5,
    },
    {
      registration_code: 'REG-2026-0407',
      participant_name: 'Mikayla Putri Kirana',
      institution: 'SD Negeri Srondol Wetan 05',
      chess_title: null,
      chess_rating: 1210,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'W', 'L', 'D', 'D', 'W'],
      buchholz: 24.0,
      sonneborn_berger: 12.25,
    },
    {
      registration_code: 'REG-2026-0408',
      participant_name: 'Zaidan Arkananta',
      institution: 'MI Al-Khoiriyyah 01 Semarang',
      chess_title: null,
      chess_rating: 1185,
      rating_source: 'PERCASI',
      round_results: ['L', 'W', 'L', 'W', 'D', 'L', 'W'],
      buchholz: 23.0,
      sonneborn_berger: 10.75,
    },
    {
      registration_code: 'REG-2026-0409',
      participant_name: 'Nadine Calista',
      institution: 'SD Marsudirini Gedangan',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['D', 'L', 'W', 'L', 'W', 'D', 'L'],
      buchholz: 22.0,
      sonneborn_berger: 9.0,
    },
    {
      registration_code: 'REG-2026-0410',
      participant_name: 'Arsenio Pradipta',
      institution: 'SD Negeri Sampangan 01',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'L', 'D', 'W', 'L', 'W', 'L'],
      buchholz: 20.5,
      sonneborn_berger: 6.5,
    },
    {
      registration_code: 'REG-2026-0411',
      participant_name: 'Safa Khairunnisa',
      institution: 'SD Negeri Patemon 01 UNNES',
      chess_title: null,
      chess_rating: null,
      rating_source: null,
      round_results: ['L', 'D', 'L', 'L', 'W', 'L', 'D'],
      buchholz: 19.0,
      sonneborn_berger: 4.75,
    },
  ],
};

function cloneDefaultLeaderboardRosters(): Record<number, StoredLeaderboardPlayer[]> {
  const result: Record<number, StoredLeaderboardPlayer[]> = {};
  for (const [catKey, roster] of Object.entries(SWISS_TOURNAMENT_ROSTERS)) {
    result[Number(catKey)] = roster.map((player) => ({
      ...player,
      round_results: [...player.round_results],
      manual_podium_rank: null,
    }));
  }
  return result;
}

export function resetCategoryLeaderboard(categoryId: number): void {
  const db = getStore();
  if (!db.leaderboard_rosters) {
    db.leaderboard_rosters = cloneDefaultLeaderboardRosters();
  }
  const defaults = SWISS_TOURNAMENT_ROSTERS[categoryId] ?? [];
  db.leaderboard_rosters[categoryId] = defaults.map((player) => ({
    ...player,
    round_results: [...player.round_results],
    manual_podium_rank: null,
  }));
  db.leaderboard_updated_at = new Date().toISOString();
  persistStore();
}

const CATEGORY_CHESS_PIECES: Record<number, string> = {
  1: '♔',
  2: '♕',
  3: '♖',
  4: '♘',
};

function assignPrizeZone(rank: number): PrizeZone {
  if (rank === 1) return 'JUARA_1';
  if (rank === 2) return 'JUARA_2';
  if (rank === 3) return 'JUARA_3';
  if (rank === 4 || rank === 5) return 'HARAPAN';
  return null;
}

/**
 * Privacy-safe public projection of 7-round Swiss standings across all 4 official categories.
 * Reads live Admin-managed standings from db.leaderboard_rosters and honors pinned Juara 1/2/3.
 * Strictly omits private participant fields (email, phone_number, identity_number, files, payments).
 */
export function buildLeaderboardData(params?: {
  categoryId?: number | null;
  q?: string;
}): LeaderboardResponse {
  const db = getStore();
  const competition = db.competitions[0];
  const query = (params?.q ?? '').trim().toLowerCase();
  const requestedCategoryId = params?.categoryId ?? null;

  const currentRound = 7;
  const totalRounds = 7;
  const timeControl = 'Rapid 15+5 · Sistem Swiss';
  const lastUpdatedLabel = db.leaderboard_updated_at
    ? `Diperbarui Admin · ${new Date(db.leaderboard_updated_at).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })} WIB`
    : 'Babak 7 Final · Sinkron Swiss-Manager';

  const categories: LeaderboardCategorySummary[] = [];
  const standings: Record<number, LeaderboardEntry[]> = {};

  for (const cat of db.categories) {
    const rawRoster: StoredLeaderboardPlayer[] =
      db.leaderboard_rosters?.[cat.category_id] ??
      SWISS_TOURNAMENT_ROSTERS[cat.category_id] ??
      [];

    // Compute exact Swiss points and W-D-L from round_results, then sort deterministically
    const computedWithMeta = rawRoster
      .map((player) => {
        let wins = 0;
        let draws = 0;
        let losses = 0;
        for (const r of player.round_results) {
          if (r === 'W') wins++;
          else if (r === 'D') draws++;
          else losses++;
        }
        const points = wins + draws * 0.5;
        const manualRank =
          player.manual_podium_rank === 1 ||
          player.manual_podium_rank === 2 ||
          player.manual_podium_rank === 3
            ? player.manual_podium_rank
            : null;

        return {
          manualRank,
          entry: {
            rank: 0,
            registration_code: player.registration_code,
            participant_name: player.participant_name,
            institution: player.institution,
            category_id: cat.category_id,
            category_name: cat.category_name,
            chess_title: player.chess_title,
            chess_rating: player.chess_rating,
            rating_source: player.rating_source,
            points,
            buchholz: player.buchholz,
            sonneborn_berger: player.sonneborn_berger,
            wins,
            draws,
            losses,
            rounds_played: player.round_results.length,
            round_results: player.round_results,
            prize_zone: null as PrizeZone,
          },
        };
      })
      .sort((a, b) => {
        // Pinned Juara 1, 2, 3 always hold top podium order first
        const aPin = a.manualRank ?? 99;
        const bPin = b.manualRank ?? 99;
        if (aPin !== bPin) return aPin - bPin;

        if (b.entry.points !== a.entry.points) return b.entry.points - a.entry.points;
        if (b.entry.buchholz !== a.entry.buchholz) return b.entry.buchholz - a.entry.buchholz;
        if (b.entry.sonneborn_berger !== a.entry.sonneborn_berger) {
          return b.entry.sonneborn_berger - a.entry.sonneborn_berger;
        }
        const ratingDiff = (b.entry.chess_rating ?? 0) - (a.entry.chess_rating ?? 0);
        if (ratingDiff !== 0) return ratingDiff;
        return a.entry.participant_name.localeCompare(b.entry.participant_name, 'id');
      });

    const computed: LeaderboardEntry[] = computedWithMeta.map((item, idx) => ({
      ...item.entry,
      rank: idx + 1,
      prize_zone: assignPrizeZone(idx + 1),
    }));

    categories.push({
      category_id: cat.category_id,
      category_name: cat.category_name,
      chess_piece: CATEGORY_CHESS_PIECES[cat.category_id] ?? '♟',
      current_round: currentRound,
      total_rounds: totalRounds,
      time_control: timeControl,
      total_players: computed.length,
      leader_points: computed[0]?.points ?? 0,
      last_updated_label: lastUpdatedLabel,
    });

    if (requestedCategoryId && requestedCategoryId !== cat.category_id) {
      continue;
    }

    const filtered = query
      ? computed.filter(
          (entry) =>
            entry.participant_name.toLowerCase().includes(query) ||
            entry.institution.toLowerCase().includes(query) ||
            entry.registration_code.toLowerCase().includes(query) ||
            (entry.chess_title && entry.chess_title.toLowerCase().includes(query))
        )
      : computed;

    standings[cat.category_id] = filtered;
  }

  return {
    competition_name: competition?.competition_name ?? 'Kejuaraan Catur UNNES 2026',
    current_round: currentRound,
    total_rounds: totalRounds,
    time_control: timeControl,
    last_updated_label: lastUpdatedLabel,
    categories,
    standings,
  };
}
