import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileBadge2,
  FileText,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  CategoryWithQuota,
  Competition,
  DocumentType,
  PublicUser,
  RatingSource,
  RegistrationDetail,
} from '../../types/simpel';
import { readFileAsDataUrl, simpelApi, sniffFileMime } from '../../lib/api';
import { formatRupiah } from '../../data/tournamentData';
import { ChessClockProp, ChessMascotKnight } from '../ChessIllustrations';

interface RegistrationWizardViewProps {
  user: PublicUser;
  competitions: Competition[];
  categories: CategoryWithQuota[];
  initialCategoryId?: number | null;
  onSuccess: (registration: RegistrationDetail) => void;
  onNotify: (message: string) => void;
}

const STEPS = [
  { num: 1, label: 'Kategori Lomba' },
  { num: 2, label: 'Data & KTP' },
  { num: 3, label: 'Bayar QRIS' },
  { num: 4, label: 'Unggah Bukti' },
  { num: 5, label: 'Ringkasan & Kirim' },
];

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  KTP: 'KTP (Kartu Tanda Penduduk)',
  KTM: 'KTM (Kartu Tanda Mahasiswa)',
  KARTU_PELAJAR: 'Kartu Pelajar / KIA',
  IDENTITAS: 'Keterangan Identitas Lainnya',
};

const CATEGORY_VISUALS: Record<
  number,
  { piece: string; badgeBg: string; accentText: string; tag: string }
> = {
  1: {
    piece: '♔',
    badgeBg: 'bg-[#1560DB] text-[#FFD426]',
    accentText: 'text-[#1560DB]',
    tag: 'Rapid 15+5 · 7 Babak Swiss',
  },
  2: {
    piece: '♕',
    badgeBg: 'bg-[#E84118] text-white',
    accentText: 'text-[#E84118]',
    tag: 'Rapid 15+5 · 7 Babak Swiss',
  },
  3: {
    piece: '♖',
    badgeBg: 'bg-[#41CC2B] text-[#161616]',
    accentText: 'text-[#15803D]',
    tag: 'Pelajar ≤ 16 Tahun',
  },
  4: {
    piece: '♘',
    badgeBg: 'bg-[#FFD426] text-[#161616]',
    accentText: 'text-[#B45309]',
    tag: 'Pelajar ≤ 12 Tahun',
  },
};

/**
 * Deterministic 25x25 realistic dummy QRIS QR matrix SVG (finder patterns, timing lines,
 * alignment pattern, deterministic data modules seeded by reference code, and center emblem).
 */
function DummyQrisSvg({ seedText }: { seedText: string }) {
  const size = 25;
  const cells = useMemo(() => {
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const isFinder = (r: number, c: number) => {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

      const lr = r >= size - 7 ? r - (size - 7) : r;
      const lc = c >= size - 7 ? c - (size - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    const isQuietSeparator = (r: number, c: number) =>
      (r === 7 && c <= 7) ||
      (c === 7 && r <= 7) ||
      (r === 7 && c >= size - 8) ||
      (c === size - 8 && r <= 7) ||
      (r === size - 8 && c <= 7) ||
      (c === 7 && r >= size - 8);

    const isAlignment = (r: number, c: number) => {
      if (r >= 16 && r <= 20 && c >= 16 && c <= 20) {
        const dr = Math.abs(r - 18);
        const dc = Math.abs(c - 18);
        return Math.max(dr, dc) === 2 || (dr === 0 && dc === 0);
      }
      return null;
    };

    const isCenterLogo = (r: number, c: number) =>
      r >= 10 && r <= 14 && c >= 10 && c <= 14;

    const grid: { r: number; c: number }[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isCenterLogo(r, c)) continue;
        const f = isFinder(r, c);
        if (f !== null) {
          if (f) grid.push({ r, c });
          continue;
        }
        if (isQuietSeparator(r, c)) continue;

        const a = isAlignment(r, c);
        if (a !== null) {
          if (a) grid.push({ r, c });
          continue;
        }

        if (r === 6 || c === 6) {
          if ((r + c) % 2 === 0) grid.push({ r, c });
          continue;
        }

        const v = Math.imul((r + 1) * 374761393 + (c + 1) * 668265263 + seed, 1274126177);
        if (((v >>> 24) ^ (r * 3 + c * 5)) % 2 === 0) {
          grid.push({ r, c });
        }
      }
    }
    return grid;
  }, [seedText]);

  return (
    <svg
      viewBox={`0 0 ${size + 2} ${size + 2}`}
      className="h-52 w-52 sm:h-56 sm:w-56 rounded-xl border-[2.5px] border-[#161616] bg-white p-1"
      role="img"
      aria-label="Kode QRIS Pembayaran UKM Catur UNNES 2026"
    >
      <rect x="0" y="0" width={size + 2} height={size + 2} fill="#FFFFFF" />
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c + 1}
          y={cell.r + 1}
          width="0.96"
          height="0.96"
          rx="0.14"
          fill="#161616"
        />
      ))}
      <rect
        x="10.7"
        y="10.7"
        width="5.6"
        height="5.6"
        rx="1.1"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="0.45"
      />
      <text
        x="13.5"
        y="14.7"
        textAnchor="middle"
        fontSize="3.6"
        fontWeight="900"
        fill="#161616"
      >
        ♔
      </text>
    </svg>
  );
}

export function RegistrationWizardView({
  user,
  competitions,
  categories,
  initialCategoryId,
  onSuccess,
  onNotify,
}: RegistrationWizardViewProps) {
  const [step, setStep] = useState<number>(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    initialCategoryId ?? categories[0]?.category_id ?? 1
  );

  // Step 2: Participant data + KTP / Identity Document
  const [participantName, setParticipantName] = useState(user.full_name);
  const [identityNumber, setIdentityNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [chessTitle, setChessTitle] = useState('');
  const [chessRating, setChessRating] = useState('');
  const [ratingSource, setRatingSource] = useState<'' | RatingSource>('');
  const [documentType, setDocumentType] = useState<DocumentType>('KTP');
  const [docFileData, setDocFileData] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [docMimeType, setDocMimeType] = useState('');

  // Step 3: QRIS Payment Modal & Green Checklist Celebration
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [qrisPhase, setQrisPhase] = useState<'scan' | 'celebrating'>('scan');
  const [qrisCountdownSec, setQrisCountdownSec] = useState(15 * 60);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentCompletedAt, setPaymentCompletedAt] = useState<string | null>(null);
  const [qrisReference] = useState(
    () => `QRIS-UNNES-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const celebrateTimerRef = useRef<number | null>(null);

  // Step 4: Upload Screenshot Bukti Pembayaran
  const [payFileData, setPayFileData] = useState('');
  const [payFileName, setPayFileName] = useState('');
  const [payMimeType, setPayMimeType] = useState('');

  // Step 5: Declaration & Final Submission
  const [confirmed, setConfirmed] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedReg, setSubmittedReg] = useState<RegistrationDetail | null>(null);

  const activeCategory = useMemo(
    () =>
      categories.find((c) => c.category_id === selectedCategoryId) ?? categories[0],
    [categories, selectedCategoryId]
  );

  const activeCompetition = useMemo(
    () =>
      competitions.find(
        (c) => c.competition_id === activeCategory?.competition_id
      ) ?? competitions[0],
    [competitions, activeCategory]
  );

  const activeVisual =
    CATEGORY_VISUALS[activeCategory?.category_id ?? 1] ?? CATEGORY_VISUALS[1];

  const completedChecklistCount =
    (docFileData ? 1 : 0) + (paymentCompleted ? 1 : 0) + (payFileData ? 1 : 0);
  const completionPct = Math.round((completedChecklistCount / 3) * 100);

  useEffect(() => {
    if (!qrisModalOpen || qrisPhase !== 'scan') return;
    const interval = window.setInterval(() => {
      setQrisCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [qrisModalOpen, qrisPhase]);

  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current) {
        window.clearTimeout(celebrateTimerRef.current);
      }
    };
  }, []);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleFileChange = async (
    e: ChangeEvent<HTMLInputElement>,
    kind: 'doc' | 'pay'
  ) => {
    setStepError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setStepError('Ukuran file maksimal 2 MB (JPG, PNG, WebP, atau PDF).');
      return;
    }
    const detectedMime = await sniffFileMime(file);
    if (!detectedMime) {
      setStepError('Format berkas tidak dikenali. Unggah JPG, PNG, WebP, atau PDF.');
      return;
    }
    try {
      // Re-declare the detected type: the browser derives File.type from the
      // extension, so a WebP named ".png" would otherwise be sent as image/png.
      const dataUrl = (await readFileAsDataUrl(file)).replace(
        /^data:[^;]+;/,
        `data:${detectedMime};`
      );
      if (kind === 'doc') {
        setDocFileData(dataUrl);
        setDocFileName(file.name);
        setDocMimeType(detectedMime);
      } else {
        setPayFileData(dataUrl);
        setPayFileName(file.name);
        setPayMimeType(detectedMime);
      }
    } catch {
      setStepError('Gagal membaca berkas unggahan.');
    }
  };

  const openQrisPopup = () => {
    setStepError(null);
    setQrisCountdownSec(15 * 60);
    setQrisPhase('scan');
    setQrisModalOpen(true);
  };

  const proceedToUploadStep = () => {
    if (celebrateTimerRef.current) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    setQrisModalOpen(false);
    setStep(4);
  };

  const handleFinishQrisPayment = () => {
    setPaymentCompleted(true);
    setPaymentCompletedAt(
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setQrisPhase('celebrating');
    onNotify('Pembayaran QRIS selesai! Silakan unggah screenshot bukti pembayaran Anda.');

    if (celebrateTimerRef.current) {
      window.clearTimeout(celebrateTimerRef.current);
    }
    celebrateTimerRef.current = window.setTimeout(() => {
      setQrisModalOpen(false);
      setStep(4);
    }, 2800);
  };

  const validateAndAdvance = (nextStep: number) => {
    setStepError(null);

    if (step === 1) {
      if (!activeCategory) {
        setStepError('Pilih salah satu kategori lomba.');
        return;
      }
      if (activeCategory.remaining_quota <= 0) {
        setStepError('Kuota kategori ini sudah penuh. Pilih kategori lain.');
        return;
      }
    }

    if (step === 2 && nextStep > 2) {
      if (participantName.trim().length < 3) {
        setStepError('Nama peserta minimal 3 karakter.');
        return;
      }
      if (identityNumber.trim().length < 5) {
        setStepError('NIK / NIM / NISN minimal 5 karakter.');
        return;
      }
      if (institution.trim().length < 2) {
        setStepError('Asal institusi / universitas / klub wajib diisi.');
        return;
      }
      const hasRating = chessRating.trim() !== '';
      const hasSource = ratingSource !== '';
      if (hasRating !== hasSource) {
        setStepError(
          'Rating dan Sumber Rating (FIDE/PERCASI) wajib diisi bersama atau dikosongkan bersama.'
        );
        return;
      }
      if (hasRating) {
        const num = Number(chessRating);
        if (!Number.isInteger(num) || num < 0 || num > 3500) {
          setStepError('Angka rating harus berupa bilangan bulat antara 0 hingga 3500.');
          return;
        }
      }
      if (!docFileData) {
        setStepError(
          'Unggah foto atau scan KTP / Keterangan Identitas Anda terlebih dahulu sebelum lanjut ke pembayaran.'
        );
        return;
      }
    }

    if (step === 3 && nextStep > 3) {
      if (!paymentCompleted) {
        setStepError(
          'Selesaikan pembayaran melalui pop-up QRIS terlebih dahulu sebelum mengunggah bukti bayar.'
        );
        return;
      }
    }

    if (step === 4 && nextStep > 4) {
      if (!payFileData) {
        setStepError(
          'Unggah screenshot bukti pembayaran QRIS terlebih dahulu untuk melanjutkan.'
        );
        return;
      }
    }

    setStep(nextStep);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStepError(null);
    if (!confirmed) {
      setStepError('Centang pernyataan kebenaran data sebelum menyelesaikan pendaftaran.');
      return;
    }
    if (!activeCategory) return;

    setSubmitting(true);
    try {
      const res = await simpelApi.createRegistration({
        category_id: activeCategory.category_id,
        participant_name: participantName.trim(),
        identity_number: identityNumber.trim(),
        institution: institution.trim(),
        chess_title: chessTitle.trim() || undefined,
        chess_rating: chessRating.trim() !== '' ? Number(chessRating) : null,
        rating_source: ratingSource || null,
        document_type: documentType,
        document_file_data: docFileData,
        document_file_name: docFileName,
        payment_amount: activeCategory.registration_fee,
        payment_proof_data: payFileData,
        payment_proof_name: payFileName,
      });
      setSubmittedReg(res.registration);
      onNotify(
        `Pendaftaran ${res.registration.registration_code} selesai dikirim! Menunggu verifikasi Admin.`
      );
    } catch (err) {
      setStepError(
        err instanceof Error ? err.message : 'Pendaftaran gagal dikirim.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // FINAL COMPLETION CELEBRATION SCREEN
  if (submittedReg) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="mx-auto max-w-2xl overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[8px_8px_0_#161616]"
      >
        <div className="poster-sunburst px-6 py-7 text-center text-white relative overflow-hidden">
          <div className="flex flex-col items-center relative z-10">
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="relative flex h-20 w-20 items-center justify-center rounded-full border-[3.5px] border-[#161616] bg-[#41CC2B] shadow-[4px_4px_0_#161616]"
            >
              <svg viewBox="0 0 36 36" className="h-11 w-11" aria-hidden="true">
                <motion.path
                  d="M8 18.5L15 25.5L28.5 11"
                  fill="none"
                  stroke="#161616"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.15, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>

            <h1 className="mt-4 font-poster poster-title-shadow text-2xl sm:text-3xl text-white">
              Pendaftaran Anda Selesai!
            </h1>
            <p className="mt-1.5 max-w-md text-xs sm:text-sm font-semibold text-blue-100">
              Data identitas KTP dan screenshot bukti pembayaran QRIS telah diterima dan masuk antrean verifikasi Admin UKM Catur UNNES.
            </p>
          </div>
        </div>

        <div className="h-3 w-full border-y-[3px] border-[#161616] poster-chess-stripe" aria-hidden="true" />

        <div className="p-6 sm:p-8 text-center space-y-6">
          <div className="rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0] p-4 sm:p-5 text-left space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-dashed border-[#161616]/25">
              <span className="text-xs font-bold text-[#161616]/70">Kode Registrasi Resmi</span>
              <span className="font-mono text-base sm:text-lg font-extrabold text-[#1560DB]">
                {submittedReg.registration_code}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <span className="font-bold text-[#161616]/65">Nama Peserta</span>
              <span className="font-extrabold text-right text-[#161616]">
                {submittedReg.participant_name}
              </span>
              <span className="font-bold text-[#161616]/65">Kategori Lomba</span>
              <span className="font-extrabold text-right text-[#161616]">
                {submittedReg.category_name}
              </span>
              <span className="font-bold text-[#161616]/65">Biaya Dibayarkan</span>
              <span className="font-mono font-extrabold text-right text-[#E84118]">
                {formatRupiah(submittedReg.payment?.amount ?? submittedReg.category_fee)}
              </span>
              <span className="font-bold text-[#161616]/65">Status Saat Ini</span>
              <span className="font-extrabold text-right text-[#B45309]">
                {submittedReg.status_akhir}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSuccess(submittedReg)}
            className="btn-3d btn-3d-blue inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-extrabold cursor-pointer"
          >
            <span>Pantau Status Pendaftaran Saya</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* CHAMPIONSHIP HERO HEADER & 5-STEP ARENA TRACKER */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        {/* Electric Cobalt Sunburst Top Banner */}
        <div className="relative overflow-hidden poster-sunburst px-5 sm:px-7 py-5 sm:py-6 text-white">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold text-[#FFD426]">
                {activeCompetition?.competition_name ?? 'Kejuaraan Catur UNNES 2026'} · Batas Pendaftaran 10 Desember 2026
              </p>
              <h1 className="mt-1 font-poster poster-title-shadow text-2xl sm:text-3xl leading-tight text-white">
                Formulir Pendaftaran Lomba
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm font-medium text-blue-50/95">
                Lengkapi 5 tahap singkat: pilih kategori, unggah KTP/identitas, bayar QRIS, lalu kirim screenshot bukti pembayaran.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="font-mono text-[11px] font-bold text-blue-100">Status Portal</p>
                <p className="font-poster text-base text-[#41CC2B] poster-item-outline">
                  Pendaftaran Dibuka
                </p>
                <p className="font-mono text-[11px] font-semibold text-white/85">
                  Tahap {step} dari 5
                </p>
              </div>
              <ChessMascotKnight className="hidden md:block w-24 h-auto -my-3 drop-shadow-[4px_4px_0_rgba(22,22,22,0.45)] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Classic Checkered Chess Divider */}
        <div
          className="h-3 w-full border-y-[3px] border-[#161616] poster-chess-stripe"
          aria-hidden="true"
        />

        {/* 5-Step Interactive Progress Strip */}
        <div className="bg-[#F4EFE0]/70 px-4 sm:px-6 py-4">
          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {STEPS.map((s) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              return (
                <li key={s.num}>
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num < step) {
                        setStepError(null);
                        setStep(s.num);
                      }
                    }}
                    disabled={s.num > step}
                    className={`flex w-full items-center gap-2.5 rounded-xl border-[2.5px] border-[#161616] px-3 py-2.5 text-left text-xs font-extrabold transition-all ${
                      isCurrent
                        ? 'poster-gold-halftone text-[#161616] shadow-[4px_4px_0_#161616] -translate-y-0.5'
                        : isDone
                        ? 'poster-lime-halftone text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer hover:-translate-y-0.5'
                        : 'bg-white text-[#161616]/50 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] font-mono text-[11px] font-extrabold ${
                        isCurrent
                          ? 'bg-[#161616] text-[#FFD426]'
                          : isDone
                          ? 'bg-white text-[#15803D]'
                          : 'bg-[#F4EFE0] text-[#161616]/55'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : s.num}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* MAIN SPLIT GRID: STEP WORKSPACE (LEFT 8) + CHAMPIONSHIP TOURNAMENT PASS (RIGHT 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
          {/* Step Context Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#161616] bg-[#EAE2CC] px-5 sm:px-6 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#161616] bg-[#1560DB] font-mono text-xs font-extrabold text-[#FFD426]">
                {step}
              </span>
              <h2 className="font-poster text-base sm:text-lg text-[#161616]">
                {step === 1
                  ? 'Pilih Kategori Pertandingan'
                  : step === 2
                  ? 'Biodata Peserta & Unggah KTP'
                  : step === 3
                  ? 'Pembayaran Biaya Lomba via QRIS'
                  : step === 4
                  ? 'Unggah Screenshot Bukti Pembayaran'
                  : 'Ringkasan Akhir & Kirim Pendaftaran'}
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-[#161616]/70">
              {activeCategory?.category_name} · {formatRupiah(activeCategory?.registration_fee ?? 0)}
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-6">
            {/* STEP 1: KATEGORI LOMBA — COLLECTIBLE CHAMPIONSHIP CARDS */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-medium text-[#161616]/75">
                  Pilih satu kategori sesuai kelompok usia atau status pelajar/mahasiswa Anda. Kuota kursi diperbarui secara langsung.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {categories.map((cat) => {
                    const selected = cat.category_id === selectedCategoryId;
                    const isFull = cat.remaining_quota <= 0;
                    const vis = CATEGORY_VISUALS[cat.category_id] ?? CATEGORY_VISUALS[1];
                    const filledCount = Math.max(0, cat.quota - cat.remaining_quota);
                    const fillPct = Math.min(100, Math.round((filledCount / Math.max(1, cat.quota)) * 100));

                    return (
                      <button
                        key={cat.category_id}
                        type="button"
                        disabled={isFull}
                        onClick={() => setSelectedCategoryId(cat.category_id)}
                        className={`trading-card-3d group relative rounded-2xl border-[3px] border-[#161616] p-4 sm:p-5 text-left cursor-pointer disabled:opacity-50 ${
                          selected
                            ? 'poster-gold-halftone'
                            : 'bg-[#F4EFE0]/70 hover:bg-white'
                        }`}
                      >
                        {/* Top row: Chess piece emblem + Title + Fee */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#161616] text-2xl shadow-[3px_3px_0_#161616] ${vis.badgeBg}`}
                              aria-hidden="true"
                            >
                              {vis.piece}
                            </span>
                            <div>
                              <span className="block font-poster text-lg leading-tight text-[#161616]">
                                {cat.category_name}
                              </span>
                              <span className="mt-0.5 block text-[11px] font-bold text-[#161616]/65">
                                {vis.tag}
                              </span>
                            </div>
                          </div>

                          {selected && (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] bg-[#41CC2B] text-[#161616] shadow-[2px_2px_0_#161616]">
                              <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                        </div>

                        <p className="mt-3.5 text-xs font-semibold leading-relaxed text-[#161616]/85">
                          {cat.eligibility_hint}
                        </p>

                        {/* Price + Quota Progress Bar */}
                        <div className="mt-4 pt-3 border-t-2 border-dashed border-[#161616]/20 space-y-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#161616]/70">
                              Biaya Pendaftaran
                            </span>
                            <span className="font-mono tabular-nums text-base font-extrabold text-[#E84118]">
                              {formatRupiah(cat.registration_fee)}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between font-mono tabular-nums text-[11px] font-bold">
                              <span className={vis.accentText}>
                                Sisa {cat.remaining_quota} dari {cat.quota} kursi
                              </span>
                              <span className="text-[#161616]/60">{fillPct}% terisi</span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full border-[1.5px] border-[#161616] bg-white">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  selected ? 'bg-[#1560DB]' : 'bg-[#41CC2B]'
                                }`}
                                style={{ width: `${Math.max(8, fillPct)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: DATA PESERTA + KTP / KETERANGAN IDENTITAS */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="wiz-name"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      Nama Peserta (Sesuai KTP / Identitas) *
                    </label>
                    <input
                      id="wiz-name"
                      type="text"
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-idnum"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      NIK (KTP) / NIM / NISN *
                    </label>
                    <input
                      id="wiz-idnum"
                      type="text"
                      value={identityNumber}
                      onChange={(e) => setIdentityNumber(e.target.value)}
                      placeholder="Contoh: 3374061204030002 / 2404130056"
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 font-mono text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-inst"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      Asal Institusi / Universitas / Klub *
                    </label>
                    <input
                      id="wiz-inst"
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Contoh: Universitas Negeri Semarang"
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-title"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      Gelar Catur (Opsional)
                    </label>
                    <input
                      id="wiz-title"
                      type="text"
                      value={chessTitle}
                      onChange={(e) => setChessTitle(e.target.value)}
                      placeholder="Contoh: NM, CM, FM, WNM"
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-rating"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      Rating Catur (Opsional)
                    </label>
                    <input
                      id="wiz-rating"
                      type="number"
                      min={0}
                      max={3500}
                      value={chessRating}
                      onChange={(e) => setChessRating(e.target.value)}
                      placeholder="Contoh: 1820"
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 font-mono text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-source"
                      className="block text-xs font-extrabold text-[#161616] mb-1.5"
                    >
                      Sumber Rating (Opsional)
                    </label>
                    <select
                      id="wiz-source"
                      value={ratingSource}
                      onChange={(e) => setRatingSource(e.target.value as '' | RatingSource)}
                      className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/50 px-3.5 py-2.5 text-sm font-semibold text-[#161616] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                    >
                      <option value="">— Tanpa Rating —</option>
                      <option value="PERCASI">PERCASI</option>
                      <option value="FIDE">FIDE</option>
                    </select>
                  </div>
                </div>

                {/* KTP / Keterangan Identitas Upload Card */}
                <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/80">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] poster-blueprint-blue px-4 py-2.5 text-white">
                    <label
                      htmlFor="wiz-doctype"
                      className="flex items-center gap-2 text-xs font-extrabold"
                    >
                      <FileBadge2 className="h-4 w-4 text-[#FFD426]" aria-hidden="true" />
                      <span>Unggah KTP / Keterangan Identitas *</span>
                    </label>
                    <select
                      id="wiz-doctype"
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value as DocumentType)}
                      className="rounded-lg border-2 border-[#161616] bg-white px-2.5 py-1 text-xs font-extrabold text-[#161616]"
                    >
                      <option value="KTP">KTP (Kartu Tanda Penduduk)</option>
                      <option value="KTM">KTM (Kartu Tanda Mahasiswa)</option>
                      <option value="KARTU_PELAJAR">Kartu Pelajar / KIA</option>
                      <option value="IDENTITAS">Keterangan Identitas Lainnya</option>
                    </select>
                  </div>

                  <div className="p-4">
                    {docFileData ? (
                      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border-2 border-[#161616] bg-white p-3.5 shadow-[3px_3px_0_#161616]">
                        {docMimeType.startsWith('image/') ? (
                          <img
                            src={docFileData}
                            alt="Pratinjau KTP / Identitas"
                            className="h-24 w-36 rounded-lg border-2 border-[#161616] object-cover shrink-0"
                          />
                        ) : (
                          <div className="flex h-24 w-36 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-[#161616] bg-[#F4EFE0] text-[#1560DB]">
                            <FileText className="h-7 w-7" aria-hidden="true" />
                            <span className="mt-1 font-mono text-[10px] font-extrabold">
                              BERKAS PDF
                            </span>
                          </div>
                        )}
                        <div className="flex-1 min-w-0 text-center sm:text-left">
                          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Berkas {documentType} siap diverifikasi</span>
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-[#161616] truncate">
                            {docFileName}
                          </p>
                          <label className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-1.5 text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ganti Berkas</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              onChange={(e) => handleFileChange(e, 'doc')}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#161616] bg-white p-6 text-center hover:bg-[#FFD426]/20 transition-colors">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#DBEAFE] text-[#1560DB] shadow-[3px_3px_0_#161616]">
                          <Upload className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="mt-3 text-xs sm:text-sm font-extrabold text-[#161616]">
                          Klik untuk unggah foto KTP / Keterangan Identitas
                        </span>
                        <span className="mt-1 text-[11px] font-medium text-[#161616]/65">
                          Format JPG, PNG, WebP, atau PDF · Maksimal 2 MB · Pastikan NIK &amp; nama terbaca jelas
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          onChange={(e) => handleFileChange(e, 'doc')}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: PEMBAYARAN QRIS */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0] shadow-[4px_4px_0_#161616]">
                  <div className="poster-coral-halftone flex flex-wrap items-center justify-between gap-3 border-b-[2.5px] border-[#161616] px-5 py-4 text-white">
                    <div>
                      <p className="text-[11px] font-extrabold text-[#FFD426]">
                        Tagihan Pendaftaran Resmi
                      </p>
                      <p className="font-poster text-lg sm:text-xl text-white poster-item-outline">
                        {activeCategory?.category_name} — {participantName}
                      </p>
                    </div>
                    <div className="rounded-xl border-2 border-[#161616] bg-white px-4 py-2 text-right text-[#161616] shadow-[3px_3px_0_#161616]">
                      <p className="text-[10px] font-bold text-[#161616]/65">Total Bayar</p>
                      <p className="font-mono tabular-nums text-xl font-extrabold text-[#E84118]">
                        {formatRupiah(activeCategory?.registration_fee ?? 0)}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border-2 border-[#161616] bg-white p-3.5">
                        <p className="font-bold text-[#161616]/65">Merchant Tujuan</p>
                        <p className="mt-0.5 font-extrabold text-[#161616]">
                          UKM CATUR UNNES 2026
                        </p>
                        <p className="font-mono text-[11px] font-bold text-[#1560DB]">
                          NMID: ID1026041300567
                        </p>
                      </div>
                      <div className="rounded-xl border-2 border-[#161616] bg-white p-3.5">
                        <p className="font-bold text-[#161616]/65">Nomor Referensi Tagihan</p>
                        <p className="mt-0.5 font-mono font-extrabold text-[#161616]">
                          {qrisReference}
                        </p>
                        <p className="text-[11px] font-bold text-[#161616]/65">
                          Metode: QRIS Nasional (Bebas Biaya Admin)
                        </p>
                      </div>
                    </div>

                    {paymentCompleted ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[2.5px] border-[#161616] bg-[#DCFCE7] p-4 shadow-[3px_3px_0_#161616]">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] bg-[#41CC2B] text-[#161616]">
                            <Check className="h-6 w-6 stroke-[3]" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-[#14532D]">
                              Pembayaran QRIS Selesai ({paymentCompletedAt} WIB)
                            </p>
                            <p className="text-xs font-medium text-[#14532D]/85">
                              Lanjut ke Langkah 4 untuk mengunggah screenshot bukti pembayaran Anda.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={openQrisPopup}
                          className="rounded-lg border-2 border-[#161616] bg-white px-3.5 py-2 text-xs font-extrabold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
                        >
                          Lihat QRIS Lagi
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border-[2.5px] border-[#161616] bg-white p-4 shadow-[3px_3px_0_#161616]">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] poster-gold-halftone text-[#161616] shadow-[2px_2px_0_#161616]">
                            <QrCode className="h-6 w-6" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-[#161616]">
                              Siap membayar dengan QRIS?
                            </p>
                            <p className="text-[11px] font-medium text-[#161616]/70">
                              Mendukung GoPay, OVO, DANA, ShopeePay, BCA Mobile, BRImo, dan Livin&apos;.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={openQrisPopup}
                          className="btn-3d btn-3d-blue inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          <QrCode className="h-4 w-4" aria-hidden="true" />
                          <span>Buka QRIS &amp; Bayar Sekarang</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: UNGGAH SCREENSHOT BUKTI PEMBAYARAN */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#161616] bg-[#DCFCE7] px-4 py-3 text-xs font-bold text-[#14532D] shadow-[3px_3px_0_#161616]">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Pembayaran QRIS {formatRupiah(activeCategory?.registration_fee ?? 0)} telah diselesaikan ({qrisReference})
                    </span>
                  </span>
                  <span className="font-mono text-[11px]">{paymentCompletedAt} WIB</span>
                </div>

                <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/80">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] poster-gold-halftone px-4 py-2.5 text-[#161616]">
                    <span className="flex items-center gap-2 text-xs font-extrabold">
                      <ImageIcon className="h-4 w-4 text-[#E84118]" aria-hidden="true" />
                      <span>Screenshot Bukti Pembayaran QRIS *</span>
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#E84118]">
                      Nominal Wajib: {formatRupiah(activeCategory?.registration_fee ?? 0)}
                    </span>
                  </div>

                  <div className="p-4">
                    {payFileData ? (
                      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border-2 border-[#161616] bg-white p-4 shadow-[3px_3px_0_#161616]">
                        {payMimeType.startsWith('image/') ? (
                          <img
                            src={payFileData}
                            alt="Pratinjau Screenshot Bukti Pembayaran"
                            className="h-36 w-28 rounded-lg border-2 border-[#161616] object-cover shrink-0"
                          />
                        ) : (
                          <div className="flex h-36 w-28 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-[#161616] bg-[#F4EFE0] text-[#E84118]">
                            <FileText className="h-8 w-8" aria-hidden="true" />
                            <span className="mt-1 font-mono text-[10px] font-extrabold">
                              BUKTI PDF
                            </span>
                          </div>
                        )}
                        <div className="flex-1 min-w-0 text-center sm:text-left">
                          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Screenshot bukti pembayaran terunggah!</span>
                          </p>
                          <p className="mt-1 font-mono text-xs font-bold text-[#161616] truncate">
                            {payFileName}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-[#161616]/70">
                            Pastikan nominal, tanggal transaksi, dan nama merchant UKM Catur UNNES terlihat jelas.
                          </p>
                          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-1.5 text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ganti Screenshot</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              onChange={(e) => handleFileChange(e, 'pay')}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#161616] bg-white p-7 text-center hover:bg-[#FFD426]/20 transition-colors">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#FEE2E2] text-[#E84118] shadow-[3px_3px_0_#161616]">
                          <Upload className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="mt-3 text-xs sm:text-sm font-extrabold text-[#161616]">
                          Klik untuk unggah Screenshot Bukti Pembayaran
                        </span>
                        <span className="mt-1 text-[11px] font-medium text-[#161616]/65">
                          Format JPG, PNG, WebP, atau PDF · Maksimal 2 MB
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          onChange={(e) => handleFileChange(e, 'pay')}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: RINGKASAN & SELESAIKAN PENDAFTARAN */}
            {step === 5 && (
              <div className="space-y-4">
                <div className="rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0] p-4 sm:p-5 space-y-3 text-xs sm:text-sm">
                  <div className="grid grid-cols-2 gap-2.5">
                    <span className="font-bold text-[#161616]/70">Lomba</span>
                    <span className="font-extrabold text-[#161616]">
                      {activeCompetition?.competition_name}
                    </span>
                    <span className="font-bold text-[#161616]/70">Kategori</span>
                    <span className="font-extrabold text-[#1560DB]">
                      {activeCategory?.category_name}
                    </span>
                    <span className="font-bold text-[#161616]/70">Biaya Lomba</span>
                    <span className="font-mono font-extrabold text-[#E84118]">
                      {formatRupiah(activeCategory?.registration_fee ?? 0)} (QRIS Lunas)
                    </span>
                    <span className="font-bold text-[#161616]/70">Nama Peserta</span>
                    <span className="font-bold text-[#161616]">{participantName}</span>
                    <span className="font-bold text-[#161616]/70">NIK / NIM / NISN</span>
                    <span className="font-mono font-bold text-[#161616]">{identityNumber}</span>
                    <span className="font-bold text-[#161616]/70">Asal Institusi</span>
                    <span className="font-bold text-[#161616]">{institution}</span>
                    <span className="font-bold text-[#161616]/70">Gelar / Rating</span>
                    <span className="font-mono font-bold text-[#161616]">
                      {chessTitle ? `${chessTitle} · ` : ''}
                      {chessRating ? `${chessRating} (${ratingSource})` : '—'}
                    </span>
                  </div>

                  {/* Mini Preview Strip of KTP & Payment Screenshot */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t-2 border-dashed border-[#161616]/25">
                    <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#161616] bg-white p-2.5">
                      {docMimeType.startsWith('image/') && docFileData ? (
                        <img
                          src={docFileData}
                          alt="KTP"
                          className="h-12 w-16 rounded border border-[#161616] object-cover shrink-0"
                        />
                      ) : (
                        <FileText className="h-8 w-8 shrink-0 text-[#1560DB]" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-[#1560DB]">
                          {DOC_TYPE_LABELS[documentType]}
                        </p>
                        <p className="font-mono text-[10px] text-[#161616]/75 truncate">
                          {docFileName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#161616] bg-white p-2.5">
                      {payMimeType.startsWith('image/') && payFileData ? (
                        <img
                          src={payFileData}
                          alt="Bukti Pembayaran"
                          className="h-12 w-16 rounded border border-[#161616] object-cover shrink-0"
                        />
                      ) : (
                        <FileText className="h-8 w-8 shrink-0 text-[#E84118]" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-[#15803D]">
                          Screenshot Bukti QRIS
                        </p>
                        <p className="font-mono text-[10px] text-[#161616]/75 truncate">
                          {payFileName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-xl border-[2.5px] border-[#161616] bg-white p-4 cursor-pointer hover:bg-[#F4EFE0]/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1560DB]"
                  />
                  <span className="text-xs font-semibold leading-relaxed text-[#161616]/85">
                    Saya menyatakan seluruh data peserta, berkas KTP/Identitas, dan screenshot bukti pembayaran QRIS adalah benar dan siap diverifikasi oleh Admin UKM Catur UNNES.
                  </span>
                </label>
              </div>
            )}

            {stepError && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] px-4 py-3 text-xs font-extrabold text-[#991B1B]"
              >
                {stepError}
              </div>
            )}

            {/* Tactile 3D Wizard Action Controls */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t-2 border-dashed border-[#161616]/20">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => {
                  setStepError(null);
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="btn-3d btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali</span>
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => validateAndAdvance(step + 1)}
                  className="btn-3d btn-3d-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  <span>
                    {step === 1
                      ? 'Lanjut ke Data & KTP'
                      : step === 2
                      ? 'Lanjut ke Bayar QRIS'
                      : step === 3
                      ? 'Lanjut Unggah Bukti Bayar'
                      : 'Lanjut ke Ringkasan'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-3d btn-3d-lime inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitting ? 'Menyelesaikan Pendaftaran...' : 'Selesaikan Pendaftaran'}
                  </span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* RIGHT SIDEBAR: CHAMPIONSHIP TOURNAMENT PASS TICKET */}
        <aside className="lg:col-span-4 overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
          {/* Ticket Header */}
          <div className="poster-blueprint-blue px-5 py-4 text-white border-b-[3px] border-[#161616]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold text-[#FFD426]">
                  PASS PESERTA · 2026
                </p>
                <h3 className="font-poster text-lg leading-tight text-white poster-item-outline">
                  Ringkasan Pilihan
                </h3>
              </div>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] text-2xl shadow-[3px_3px_0_#161616] ${activeVisual.badgeBg}`}
                aria-hidden="true"
              >
                {activeVisual.piece}
              </span>
            </div>
          </div>

          {/* Ticket Body */}
          <div className="p-5 space-y-4">
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Lomba</dt>
                <dd className="font-extrabold text-right text-[#161616]">
                  {activeCompetition?.competition_name}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Kategori</dt>
                <dd className="font-extrabold text-[#1560DB]">
                  {activeCategory?.category_name}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Kuota Tersisa</dt>
                <dd className="font-mono tabular-nums font-extrabold text-[#161616]">
                  {activeCategory?.remaining_quota ?? 0} dari {activeCategory?.quota ?? 0}
                </dd>
              </div>
            </dl>

            {/* Bold Fee Plaque */}
            <div className="rounded-xl border-2 border-[#161616] poster-gold-halftone px-4 py-3 flex items-center justify-between shadow-[3px_3px_0_#161616]">
              <span className="text-xs font-extrabold text-[#161616]">Biaya Kategori</span>
              <span className="font-mono tabular-nums text-lg font-extrabold text-[#161616]">
                {formatRupiah(activeCategory?.registration_fee ?? 0)}
              </span>
            </div>

            {/* Perforated Ticket Divider */}
            <div className="relative py-1">
              <div className="border-t-2 border-dashed border-[#161616]/30" />
            </div>

            {/* Live Kelengkapan Progress Meter */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#161616]">Progres Kelengkapan</span>
                <span className="font-mono tabular-nums text-[#1560DB]">{completionPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#161616] bg-[#F4EFE0]">
                <div
                  className="h-full bg-[#41CC2B] transition-all duration-300"
                  style={{ width: `${Math.max(5, completionPct)}%` }}
                />
              </div>

              <ul className="space-y-2 pt-1 text-xs font-bold">
                <li
                  className={`flex items-center gap-2 rounded-lg border border-[#161616]/20 px-2.5 py-2 ${
                    docFileData
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-[#F4EFE0]/60 text-[#161616]/60'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>KTP / Keterangan Identitas</span>
                </li>
                <li
                  className={`flex items-center gap-2 rounded-lg border border-[#161616]/20 px-2.5 py-2 ${
                    paymentCompleted
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-[#F4EFE0]/60 text-[#161616]/60'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pembayaran QRIS Selesai</span>
                </li>
                <li
                  className={`flex items-center gap-2 rounded-lg border border-[#161616]/20 px-2.5 py-2 ${
                    payFileData
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-[#F4EFE0]/60 text-[#161616]/60'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Screenshot Bukti Pembayaran</span>
                </li>
              </ul>
            </div>

            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-3d btn-3d-gold w-full rounded-xl py-2 text-xs font-extrabold cursor-pointer"
              >
                Ganti Kategori
              </button>
            )}

            {/* Compact Tournament Clock Prop Footer */}
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#161616] bg-[#F4EFE0] p-3">
              <div className="text-[11px] leading-snug">
                <p className="font-extrabold text-[#161616] inline-flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>Rapid 15+5 · Swiss</span>
                </p>
                <p className="mt-0.5 font-medium text-[#161616]/70">
                  Auditorium Prof. Wuryanto UNNES · 12 Des 2026
                </p>
              </div>
              <ChessClockProp className="w-16 h-auto shrink-0" />
            </div>
          </div>
        </aside>
      </div>

      {/* QRIS SCAN POP-UP MODAL & GREEN CHECKLIST CELEBRATION */}
      {qrisModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Pop-up Pembayaran QRIS"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[9px_9px_0_#161616]"
          >
            {qrisPhase === 'scan' ? (
              <div>
                <div className="flex items-center justify-between border-b-[3px] border-[#161616] poster-sunburst px-5 py-3.5 text-white">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border-2 border-[#161616] bg-[#FFD426] px-2 py-0.5 font-poster text-xs text-[#161616]">
                      QRIS
                    </span>
                    <div>
                      <p className="font-poster text-sm leading-tight">
                        Pembayaran Resmi Turnamen
                      </p>
                      <p className="font-mono text-[10px] text-blue-100">
                        QR Code Indonesian Standard
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrisModalOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#161616] bg-white text-[#161616] hover:bg-[#FFD426] cursor-pointer"
                    aria-label="Tutup pop-up QRIS"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-4 text-center">
                  <div>
                    <p className="font-poster text-lg text-[#161616]">
                      UKM CATUR UNNES 2026
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[#161616]/65">
                      NMID: ID1026041300567 · Semarang
                    </p>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="rounded-2xl border-[3px] border-[#161616] bg-[#F4EFE0] p-3 shadow-[4px_4px_0_#161616]">
                      <DummyQrisSvg
                        seedText={`${qrisReference}-${activeCategory?.category_id ?? 1}-${participantName}`}
                      />
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-[#B45309]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Berlaku {formatTimer(qrisCountdownSec)}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-[#161616] poster-gold-halftone px-4 py-3 flex items-center justify-between">
                    <div className="text-left">
                      <p className="text-[11px] font-bold text-[#161616]/75">
                        Nominal Pembayaran
                      </p>
                      <p className="text-xs font-extrabold text-[#161616]">
                        {activeCategory?.category_name}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xl font-extrabold text-[#161616]">
                      {formatRupiah(activeCategory?.registration_fee ?? 0)}
                    </span>
                  </div>

                  <p className="text-[11px] font-semibold text-[#161616]/70">
                    Scan QRIS dengan GoPay, OVO, DANA, ShopeePay, BCA Mobile, BRImo, atau Livin&apos;. Setelah transaksi berhasil, simpan screenshot lalu klik tombol di bawah.
                  </p>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={handleFinishQrisPayment}
                      className="btn-3d btn-3d-lime flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold cursor-pointer"
                    >
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      <span>Selesaikan Pembayaran</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrisModalOpen(false)}
                      className="w-full py-1.5 text-xs font-bold text-[#161616]/65 hover:text-[#161616] cursor-pointer"
                    >
                      Batalkan / Kembali
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* GREEN ANIMATED CHECKLIST CELEBRATION PHASE */
              <div className="bg-gradient-to-b from-[#DCFCE7] via-white to-white p-6 sm:p-7 text-center space-y-5">
                <div className="flex flex-col items-center">
                  <div className="relative flex items-center justify-center">
                    <motion.span
                      initial={{ scale: 0.7, opacity: 0.85 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className="absolute h-20 w-20 rounded-full bg-[#41CC2B]"
                      aria-hidden="true"
                    />
                    <motion.div
                      initial={{ scale: 0.3, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                      className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full border-[3.5px] border-[#161616] bg-[#22C55E] shadow-[4px_4px_0_#161616]"
                    >
                      <svg viewBox="0 0 36 36" className="h-11 w-11" aria-hidden="true">
                        <motion.path
                          d="M8 18.5L15 25.5L28.5 11"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
                        />
                      </svg>
                    </motion.div>
                  </div>

                  <motion.h3
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                    className="mt-4 font-poster text-xl sm:text-2xl text-[#14532D]"
                  >
                    Pembayaran Selesai!
                  </motion.h3>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.35 }}
                    className="mt-1 font-mono text-xs font-bold text-[#15803D]"
                  >
                    {qrisReference} · {formatRupiah(activeCategory?.registration_fee ?? 0)}
                  </motion.p>
                </div>

                <div className="rounded-2xl border-2 border-[#161616] bg-white p-4 text-left space-y-2.5 shadow-[4px_4px_0_#161616]">
                  {[
                    'Transaksi QRIS UKM Catur UNNES terkonfirmasi',
                    `Nominal biaya (${formatRupiah(activeCategory?.registration_fee ?? 0)}) sesuai kategori`,
                    'Lanjut ke tahap unggah screenshot bukti bayar',
                  ].map((label, idx) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.35 + idx * 0.22, duration: 0.3 }}
                      className="flex items-center gap-2.5"
                    >
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          delay: 0.4 + idx * 0.22,
                          type: 'spring',
                          stiffness: 350,
                          damping: 18,
                        }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] bg-[#41CC2B] text-[#161616]"
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                      </motion.span>
                      <span className="text-xs font-extrabold text-[#161616]">
                        {label}
                      </span>
                    </motion.div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="h-2 w-full overflow-hidden rounded-full border border-[#161616] bg-[#DCFCE7]">
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 2.7, ease: 'linear' }}
                      className="h-full bg-[#22C55E]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={proceedToUploadStep}
                    className="btn-3d btn-3d-blue flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Lanjut Unggah Screenshot Bukti Bayar →</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
