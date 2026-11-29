import { ComponentType, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ComicChessKing,
  ComicChessKnight,
  ComicChessPawn,
  ComicChessQueen,
  ComicChessRook,
} from './ChessIllustrations';

interface WelcomeProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TeamMemberCard {
  serial: string;
  name: string;
  nim: string;
  pieceTitle: string;
  pieceBadge: string;
  stageClass: string;
  headerTextClass: string;
  nimAccentClass: string;
  PieceIllustration: ComponentType<{ className?: string }>;
}

const TEAM_MEMBERS: TeamMemberCard[] = [
  {
    serial: '#01',
    name: 'Muhammad Fahrur Rozi',
    nim: '2404130056',
    pieceTitle: 'RAJA · KING',
    pieceBadge: 'bg-[#14171F] text-[#FFD426]',
    stageClass: 'poster-gold-halftone',
    headerTextClass: 'text-[#161616]',
    nimAccentClass: 'bg-[#FFD426] text-[#161616]',
    PieceIllustration: ComicChessKing,
  },
  {
    serial: '#02',
    name: 'Muhammad Farhan',
    nim: '2404130092',
    pieceTitle: 'MENTERI · QUEEN',
    pieceBadge: 'bg-[#FFD426] text-[#161616]',
    stageClass: 'poster-blueprint-blue',
    headerTextClass: 'text-white',
    nimAccentClass: 'bg-[#1560DB] text-white',
    PieceIllustration: ComicChessQueen,
  },
  {
    serial: '#03',
    name: 'Daffa Azmi Ikhtiar Fadhil',
    nim: '2404130059',
    pieceTitle: 'BENTENG · ROOK',
    pieceBadge: 'bg-[#14171F] text-[#41CC2B]',
    stageClass: 'poster-lime-halftone',
    headerTextClass: 'text-[#161616]',
    nimAccentClass: 'bg-[#41CC2B] text-[#161616]',
    PieceIllustration: ComicChessRook,
  },
  {
    serial: '#04',
    name: 'Vasco Yudha Nodyatama Sera',
    nim: '2404130013',
    pieceTitle: 'KUDA · KNIGHT',
    pieceBadge: 'bg-[#FFD426] text-[#161616]',
    stageClass: 'poster-coral-halftone',
    headerTextClass: 'text-white',
    nimAccentClass: 'bg-[#E84118] text-white',
    PieceIllustration: ComicChessKnight,
  },
];

const PROJECT_OBJECTIVES = [
  {
    code: '01',
    title: 'Pendaftaran Daring Terpusat',
    description:
      'Formulir 4 langkah terstruktur dengan cek kuota kategori real-time dan proteksi anti-duplikasi otomatis.',
    iconBg: 'bg-[#FFD426] text-[#161616]',
    Icon: Crown,
  },
  {
    code: '02',
    title: 'Verifikasi Ganda Transparan',
    description:
      'Pemisahan wewenang pemeriksaan identitas (Kestari) dan validasi transfer (Bendahara) dengan pantauan status langsung.',
    iconBg: 'bg-[#41CC2B] text-[#161616]',
    Icon: ShieldCheck,
  },
  {
    code: '03',
    title: 'Klasemen Swiss & Ekspor Pairing',
    description:
      'Leaderboard publik 7 babak Sistem Swiss beserta ekspor daftar final peserta yang siap masuk Swiss-Manager.',
    iconBg: 'bg-[#1560DB] text-white',
    Icon: Trophy,
  },
];

interface ChessMoveFrame {
  notation: string;
  label: string;
  highlightSquare: [number, number];
  isCheckmate?: boolean;
  pieces: {
    pawnWhite: [number, number];
    knight: [number, number];
    rook: [number, number];
    queen: [number, number];
    rivalPawn: [number, number];
  };
}

const CHESS_CHOREOGRAPHY: ChessMoveFrame[] = [
  {
    notation: '1. e4',
    label: 'Pembukaan Pusat',
    highlightSquare: [1, 2],
    pieces: {
      pawnWhite: [1, 2],
      knight: [0, 3],
      rook: [3, 3],
      queen: [2, 2],
      rivalPawn: [3, 0],
    },
  },
  {
    notation: '2. Nf3',
    label: 'Lompatan Kuda',
    highlightSquare: [1, 1],
    pieces: {
      pawnWhite: [1, 2],
      knight: [1, 1],
      rook: [3, 3],
      queen: [2, 2],
      rivalPawn: [3, 0],
    },
  },
  {
    notation: '3. Re1',
    label: 'Kontrol Lajur',
    highlightSquare: [2, 3],
    pieces: {
      pawnWhite: [1, 2],
      knight: [1, 1],
      rook: [2, 3],
      queen: [2, 2],
      rivalPawn: [3, 0],
    },
  },
  {
    notation: '4. Qh5#',
    label: 'SKAKMAT!',
    highlightSquare: [3, 1],
    isCheckmate: true,
    pieces: {
      pawnWhite: [1, 2],
      knight: [1, 1],
      rook: [2, 3],
      queen: [3, 1],
      rivalPawn: [3, 0],
    },
  },
];

const BOARD_SQUARES = Array.from({ length: 16 }, (_, idx) => ({
  col: idx % 4,
  row: Math.floor(idx / 4),
}));

function AnimatedChessStage({ isActive }: { isActive: boolean }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!isActive || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % CHESS_CHOREOGRAPHY.length);
    }, 1750);
    return () => window.clearInterval(timer);
  }, [isActive, prefersReducedMotion]);

  const frame = CHESS_CHOREOGRAPHY[stepIndex];
  const [hlCol, hlRow] = frame.highlightSquare;

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#161616] poster-sunburst p-4 sm:p-5 text-white shadow-[6px_6px_0_#161616]">
      {/* Subtle Top-Right Comic Radial Highlight */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFD426]/25 blur-2xl"
        aria-hidden="true"
      />

      {/* Top Stage Header + Floating Golden Chess King */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FFD426]">
            SIMULASI TAKTIS · SWISS 7 BABAK
          </p>
          <p className="mt-0.5 font-poster poster-item-outline text-base sm:text-lg leading-tight text-white">
            {frame.notation} · {frame.label}
          </p>
        </div>

        {frame.isCheckmate ? (
          <motion.span
            key="checkmate"
            initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0.72, rotate: -10, opacity: 0 }}
            animate={{ scale: 1, rotate: -4, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="rounded-lg border-2 border-[#161616] bg-[#FFD426] px-2.5 py-1 font-poster text-[11px] tracking-wide text-[#161616] shadow-[3px_3px_0_#161616]"
          >
            SKAKMAT!
          </motion.span>
        ) : (
          <span className="font-mono text-[11px] font-extrabold text-blue-100 tabular-nums">
            LANGKAH {stepIndex + 1}/4
          </span>
        )}
      </div>

      {/* Floating Golden King Hero Emblem with Orbiting Sparkles */}
      <div className="relative z-10 mx-auto my-2 flex h-24 w-full items-center justify-center">
        {/* Rotating Golden Starburst Aura */}
        <motion.svg
          viewBox="0 0 120 120"
          className="pointer-events-none absolute h-28 w-28 opacity-45"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        >
          <path
            d="M60 4 L69 38 L103 24 L82 54 L116 64 L82 74 L98 104 L67 84 L58 116 L50 84 L19 102 L37 72 L4 62 L38 52 L22 22 L52 38 Z"
            fill="#FFD426"
          />
        </motion.svg>

        {/* Ground Glow Shadow Beneath Floating King */}
        <motion.div
          className="pointer-events-none absolute bottom-1 h-3 w-16 rounded-full bg-[#14171F]/55 blur-[3px]"
          animate={
            prefersReducedMotion
              ? undefined
              : { scaleX: [1, 0.78, 1], opacity: [0.6, 0.35, 0.6] }
          }
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        />

        {/* Levitating Golden Chess King */}
        <motion.div
          className="relative z-10 w-[68px] drop-shadow-[5px_5px_0_rgba(22,22,22,0.75)]"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -10, 0],
                  rotate: [-4, 4, -4],
                }
          }
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ComicChessKing className="w-full h-auto" />
        </motion.div>

        {/* Left & Right Twinkling Comic Stars */}
        {!prefersReducedMotion && (
          <>
            <motion.svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-10 top-3 h-5 w-5"
              animate={{ scale: [0.65, 1.2, 0.65], rotate: [0, 20, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                fill="#FFD426"
                stroke="#161616"
                strokeWidth="1.8"
              />
            </motion.svg>
            <motion.svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute right-10 bottom-4 h-4 w-4"
              animate={{ scale: [0.7, 1.3, 0.7], rotate: [0, -25, 0] }}
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.7,
              }}
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                fill="#41CC2B"
                stroke="#161616"
                strokeWidth="1.8"
              />
            </motion.svg>
          </>
        )}
      </div>

      {/* 3D Comic-Slab Mini Chessboard with Live Gliding Moves */}
      <div className="relative z-10 mx-auto w-full max-w-[238px]">
        <div className="rounded-2xl border-[3px] border-[#161616] bg-[#14171F] p-2 pb-3 shadow-[0_6px_0_#161616]">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border-2 border-[#161616]">
            {/* 4x4 Alternating Comic Board Squares */}
            <div className="grid h-full w-full grid-cols-4 grid-rows-4">
              {BOARD_SQUARES.map(({ col, row }) => {
                const isLight = (col + row) % 2 === 0;
                const isHighlighted = col === hlCol && row === hlRow;
                return (
                  <div
                    key={`${col}-${row}`}
                    className={`relative transition-colors duration-300 ${
                      isHighlighted
                        ? frame.isCheckmate
                          ? 'bg-[#FFD426]'
                          : 'bg-[#41CC2B]'
                        : isLight
                        ? 'bg-[#F4EFE0]'
                        : 'bg-[#1D72EA]'
                    }`}
                  >
                    {isHighlighted && (
                      <div
                        className="pointer-events-none absolute inset-1 rounded-md border-2 border-[#161616]/85"
                        aria-hidden="true"
                      />
                    )}
                    {/* Subtle Corner Coordinates */}
                    {row === 3 && (
                      <span
                        className={`pointer-events-none absolute bottom-0.5 right-1 font-mono text-[8px] font-extrabold ${
                          isLight || isHighlighted ? 'text-[#161616]/60' : 'text-white/70'
                        }`}
                      >
                        {['e', 'f', 'g', 'h'][col]}
                      </span>
                    )}
                    {col === 0 && (
                      <span
                        className={`pointer-events-none absolute top-0.5 left-1 font-mono text-[8px] font-extrabold ${
                          isLight || isHighlighted ? 'text-[#161616]/60' : 'text-white/70'
                        }`}
                      >
                        {5 - row}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Animated Chess Pieces Layer (Pure GPU Compositor x/y Transforms) */}
            <div className="pointer-events-none absolute inset-0">
              {/* Rival Dark Pawn */}
              <motion.div
                className="absolute left-0 top-0 flex h-1/4 w-1/4 items-center justify-center p-1"
                animate={{
                  x: `${frame.pieces.rivalPawn[0] * 100}%`,
                  y: `${frame.pieces.rivalPawn[1] * 100}%`,
                  rotate: frame.isCheckmate && !prefersReducedMotion ? [0, -14, 10, -8] : 0,
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              >
                <ComicChessPawn
                  variant="dark"
                  className="h-full w-auto drop-shadow-[2px_2px_0_rgba(22,22,22,0.55)]"
                />
              </motion.div>

              {/* Ivory Pawn */}
              <motion.div
                className="absolute left-0 top-0 flex h-1/4 w-1/4 items-center justify-center p-1"
                animate={{
                  x: `${frame.pieces.pawnWhite[0] * 100}%`,
                  y: `${frame.pieces.pawnWhite[1] * 100}%`,
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 21 }}
              >
                <ComicChessPawn
                  variant="ivory"
                  className="h-full w-auto drop-shadow-[2px_2px_0_rgba(22,22,22,0.55)]"
                />
              </motion.div>

              {/* Heroic Knight */}
              <motion.div
                className="absolute left-0 top-0 flex h-1/4 w-1/4 items-center justify-center p-0.5"
                animate={{
                  x: `${frame.pieces.knight[0] * 100}%`,
                  y: `${frame.pieces.knight[1] * 100}%`,
                  scale: stepIndex === 1 && !prefersReducedMotion ? [1, 1.22, 1] : 1,
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 20 }}
              >
                <ComicChessKnight className="h-full w-auto drop-shadow-[2px_2px_0_rgba(22,22,22,0.6)]" />
              </motion.div>

              {/* Golden Rook */}
              <motion.div
                className="absolute left-0 top-0 flex h-1/4 w-1/4 items-center justify-center p-0.5"
                animate={{
                  x: `${frame.pieces.rook[0] * 100}%`,
                  y: `${frame.pieces.rook[1] * 100}%`,
                }}
                transition={{ type: 'spring', stiffness: 250, damping: 22 }}
              >
                <ComicChessRook className="h-full w-auto drop-shadow-[2px_2px_0_rgba(22,22,22,0.6)]" />
              </motion.div>

              {/* Royal Queen */}
              <motion.div
                className="absolute left-0 top-0 flex h-1/4 w-1/4 items-center justify-center p-0.5"
                animate={{
                  x: `${frame.pieces.queen[0] * 100}%`,
                  y: `${frame.pieces.queen[1] * 100}%`,
                  scale: frame.isCheckmate && !prefersReducedMotion ? [1, 1.22, 1.06] : 1,
                }}
                transition={{ type: 'spring', stiffness: 240, damping: 19 }}
              >
                <ComicChessQueen className="h-full w-auto drop-shadow-[2px_2px_0_rgba(22,22,22,0.65)]" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Live Algebraic Move Ticker */}
      <div
        className="relative z-10 mt-3.5 grid grid-cols-4 gap-1.5"
        role="group"
        aria-label="Pilih langkah animasi papan catur"
      >
        {CHESS_CHOREOGRAPHY.map((move, idx) => {
          const isCurrent = idx === stepIndex;
          return (
            <button
              key={move.notation}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`rounded-lg border-2 border-[#161616] px-1.5 py-1 font-mono text-[10.5px] font-extrabold tabular-nums transition-transform duration-150 cursor-pointer ${
                isCurrent
                  ? 'bg-[#FFD426] text-[#161616] -translate-y-0.5 shadow-[2px_2px_0_#161616]'
                  : 'bg-[#14171F]/70 text-white/85 hover:bg-[#14171F]'
              }`}
            >
              {move.notation}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function WelcomeProjectModal({
  isOpen,
  onClose,
}: WelcomeProjectModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const goToSlide = (target: 0 | 1) => {
    if (target === activeSlide) return;
    setDirection(target > activeSlide ? 1 : -1);
    setActiveSlide(target);
  };

  // Reset to Slide 1 (Kelompok 7) whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveSlide(0);
      setDirection(1);
    }
  }, [isOpen]);

  // Body scroll lock & keyboard navigation (Escape, Left/Right arrows)
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setDirection(1);
        setActiveSlide(1);
      } else if (e.key === 'ArrowLeft') {
        setDirection(-1);
        setActiveSlide(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171F]/80 p-3 sm:p-5 backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-project-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.94, y: 18 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{
              duration: 0.24,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[3.5px] border-[#161616] poster-parchment shadow-[10px_10px_0_#161616]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Comic Poster Header Banner */}
            <div className="relative overflow-hidden border-b-[3px] border-[#161616] poster-blueprint-blue px-5 py-4 sm:px-7 sm:py-4 text-white">
              <div
                className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#FFD426]/20 blur-2xl"
                aria-hidden="true"
              />

              <div className="relative flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 -rotate-3 items-center justify-center rounded-2xl border-[3px] border-[#161616] bg-white p-1.5 shadow-[4px_4px_0_#161616]">
                    <ComicChessKing className="h-full w-auto" />
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono text-[10.5px] sm:text-[11px] font-extrabold tracking-wide text-[#FFD426]">
                      SISTEM INFORMASI MANAJEMEN · TEKNIK INFORMATIKA UNNES · 2026
                    </p>
                    <h2
                      id="welcome-project-modal-title"
                      className="mt-0.5 font-poster poster-title-shadow text-lg sm:text-2xl leading-tight tracking-wide text-white"
                    >
                      UKM <span className="text-[#FFD426]">CATUR UNNES</span>
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="btn-3d btn-3d-vermilion flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                  aria-label="Tutup kartu perkenalan"
                >
                  <X className="h-5 w-5 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Signature Chess-Checkered Divider Trim */}
            <div
              className="h-2.5 w-full shrink-0 border-b-[2.5px] border-[#161616] poster-chess-stripe"
              aria-hidden="true"
            />

            {/* Two-Slide Animated Content Stage */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-5 sm:px-7 sm:py-6">
              {activeSlide === 0 ? (
                /* SLIDE 1: HORIZONTAL COLLECTIBLE CHESS-PIECE TRADING CARDS (KELOMPOK 7) */
                <motion.div
                  key="slide-team"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, x: direction * 28 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                    {/* Section Headline Bar */}
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="inline-flex -rotate-1 items-center gap-2 rounded-xl border-[3px] border-[#161616] poster-gold-halftone px-4 py-1.5 shadow-[4px_4px_0_#161616]">
                          <Users className="h-4 w-4 stroke-[2.5] text-[#161616]" aria-hidden="true" />
                          <span className="font-poster text-sm sm:text-base tracking-wide text-[#161616]">
                            DISUSUN OLEH KELOMPOK 7
                          </span>
                        </div>
                      </div>
                      <p className="text-xs font-extrabold text-[#161616]/70">
                        4 Anggota · FMIPA Universitas Negeri Semarang · 2026
                      </p>
                    </div>

                    {/* 4 Horizontal Collectible Chess-Piece Trading Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {TEAM_MEMBERS.map((member, idx) => {
                        const PieceSvg = member.PieceIllustration;
                        return (
                          <motion.div
                            key={member.nim}
                            initial={
                              prefersReducedMotion
                                ? { opacity: 1, y: 0 }
                                : { opacity: 0, y: 18 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: prefersReducedMotion ? 0 : 0.05 + idx * 0.06,
                              duration: 0.24,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="trading-card-3d group flex flex-col rounded-2xl border-[3px] border-[#161616] bg-white"
                          >
                            {/* Foil Halftone Illustrated Chess Piece Stage */}
                            <div
                              className={`relative flex flex-col items-center justify-between overflow-hidden px-3.5 pt-3 pb-4 ${member.stageClass}`}
                            >
                              {/* Top Serial & Chess Piece Rank */}
                              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                                <span
                                  className={`rounded-md border-[1.5px] border-[#161616] px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${member.pieceBadge}`}
                                >
                                  {member.pieceTitle}
                                </span>
                                <span
                                  className={`font-mono text-xs font-extrabold tabular-nums ${member.headerTextClass}`}
                                >
                                  {member.serial}
                                </span>
                              </div>

                              {/* Circular Foil Spotlight Behind Chess Piece */}
                              <div className="relative mt-3 flex h-28 w-full items-center justify-center">
                                <div
                                  className="pointer-events-none absolute h-20 w-20 rounded-full border-2 border-[#161616]/20 bg-white/35"
                                  aria-hidden="true"
                                />
                                <div className="relative z-10 h-24 w-auto drop-shadow-[4px_4px_0_rgba(22,22,22,0.5)] transition-transform duration-200 ease-out group-hover:-translate-y-1.5 group-hover:scale-105">
                                  <PieceSvg className="h-full w-auto" />
                                </div>
                              </div>
                            </div>

                            {/* Mini Checkered Trading Card Divider */}
                            <div
                              className="h-2 w-full border-y-2 border-[#161616] poster-chess-stripe"
                              aria-hidden="true"
                            />

                            {/* Member Identity & Tabular NIM Plate */}
                            <div className="flex flex-1 flex-col justify-between p-3.5 bg-white">
                              <div>
                                <p className="font-poster text-[13.5px] sm:text-sm leading-snug text-[#161616]">
                                  {member.name}
                                </p>
                              </div>

                              <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#161616]/15 flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-extrabold uppercase text-[#161616]/55">
                                  NIM
                                </span>
                                <span
                                  className={`rounded-md border-[1.5px] border-[#161616] px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums shadow-[2px_2px_0_#161616] ${member.nimAccentClass}`}
                                >
                                  {member.nim}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Sleek Dark Academic Footer Plaque (Dosen Pengampu + Prodi) */}
                    <div className="rounded-2xl border-[3px] border-[#161616] bg-[#14171F] px-5 py-4 text-white shadow-[5px_5px_0_#161616]">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FFD426] bg-[#FFD426]/15 text-[#FFD426]">
                            <GraduationCap className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                              Dosen Pengampu
                            </p>
                            <p className="font-poster text-sm sm:text-base tracking-wide text-white">
                              Ir. Jumanto, S.Kom., M.Cs.
                            </p>
                          </div>
                        </div>

                        <div className="sm:text-right border-t border-white/10 pt-2.5 sm:border-t-0 sm:pt-0">
                          <p className="text-xs font-extrabold text-[#F4EFE0]">
                            Mata Kuliah Sistem Informasi Manajemen
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-[#F4EFE0]/70">
                            Program Studi Teknik Informatika · FMIPA · Universitas Negeri Semarang
                          </p>
                        </div>
                      </div>
                    </div>
                </motion.div>
              ) : (
                /* SLIDE 2: LEFT ANIMATED CHESSBOARD STAGE + RIGHT ELEVATED CATUR UNNES OVERVIEW */
                <motion.div
                  key="slide-overview"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, x: direction * 28 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch"
                >
                    {/* LEFT COLUMN: Super-Cool Animated Mini Chessboard + Floating Golden King */}
                    <div className="lg:col-span-5">
                      <AnimatedChessStage isActive={activeSlide === 1} />
                    </div>

                    {/* RIGHT COLUMN: Stylized CATUR UNNES Typography & Tactile Objective Cards */}
                    <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                      {/* Elevated Comic Brand Showcase Card */}
                      <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#161616] bg-white p-5 shadow-[6px_6px_0_#161616]">
                        <div className="flex flex-wrap items-center gap-2 mb-2.5">
                          <span className="inline-block -rotate-2 rounded-lg border-[2.5px] border-[#161616] bg-[#FFD426] px-2.5 py-0.5 font-poster text-xs sm:text-sm tracking-wide text-[#161616] shadow-[3px_3px_0_#161616]">
                            UKM
                          </span>
                          <span className="inline-block rotate-1 rounded-lg border-[2.5px] border-[#161616] bg-[#E84118] px-3 py-0.5 font-poster poster-item-outline text-sm sm:text-lg tracking-wide text-white shadow-[3px_3px_0_#161616]">
                            CATUR UNNES 2026
                          </span>
                        </div>

                        <h3 className="font-poster text-base sm:text-lg leading-snug text-[#161616]">
                          Perancangan Sistem Informasi Manajemen Pendaftaran &amp; Monitoring Peserta Lomba
                        </h3>
                        <p className="mt-2 text-xs sm:text-[13.5px] font-medium leading-relaxed text-[#161616]/80">
                          Platform web terpadu bagi <strong className="font-extrabold text-[#1560DB]">UKM Catur Universitas Negeri Semarang</strong> untuk mendigitalisasi registrasi atlet, mempercepat verifikasi berkas &amp; pembayaran panitia, sekaligus menghadirkan papan klasemen Swiss secara transparan.
                        </p>
                      </div>

                      {/* 3 Crisp Tactile Objective Cards */}
                      <div className="space-y-2.5">
                        {PROJECT_OBJECTIVES.map((obj, idx) => {
                          const ObjIcon = obj.Icon;
                          return (
                            <motion.div
                              key={obj.code}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 1, y: 0 }
                                  : { opacity: 0, y: 12 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                delay: prefersReducedMotion ? 0 : 0.08 + idx * 0.06,
                                duration: 0.22,
                                ease: 'easeOut',
                              }}
                              className="flex items-start gap-3.5 rounded-2xl border-[2.5px] border-[#161616] bg-white px-4 py-3.5 shadow-[4px_4px_0_#161616] transition-transform duration-150 hover:-translate-y-0.5"
                            >
                              <div
                                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] shadow-[2px_2px_0_#161616] ${obj.iconBg}`}
                              >
                                <ObjIcon className="h-5 w-5 stroke-[2.3]" aria-hidden="true" />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-poster text-sm sm:text-[15px] leading-snug text-[#161616]">
                                    {obj.title}
                                  </h4>
                                  <span className="font-mono text-[11px] font-extrabold text-[#161616]/40 tabular-nums shrink-0">
                                    {obj.code}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#161616]/75">
                                  {obj.description}
                                </p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                </motion.div>
              )}
            </div>

            {/* Clean Streamlined Slide Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#161616] bg-white px-5 py-3.5 sm:px-7">
              {/* Interactive 2-Slide Stepper */}
              <div
                className="flex items-center gap-2.5"
                role="tablist"
                aria-label="Navigasi slide perkenalan"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === 0}
                  onClick={() => goToSlide(0)}
                  className={`poster-btn inline-flex items-center rounded-xl border-[2.5px] border-[#161616] px-4 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSlide === 0
                      ? 'poster-gold-halftone text-[#161616] shadow-[3px_3px_0_#161616]'
                      : 'bg-[#F4EFE0] text-[#161616]/80 shadow-[2px_2px_0_#161616] hover:bg-[#EAE2CC]'
                  }`}
                >
                  Kelompok 7
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === 1}
                  onClick={() => goToSlide(1)}
                  className={`poster-btn inline-flex items-center rounded-xl border-[2.5px] border-[#161616] px-4 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSlide === 1
                      ? 'poster-blueprint-blue text-white shadow-[3px_3px_0_#161616]'
                      : 'bg-[#F4EFE0] text-[#161616]/80 shadow-[2px_2px_0_#161616] hover:bg-[#EAE2CC]'
                  }`}
                >
                  Tentang Website
                </button>
              </div>

              {/* Contextual Slide Actions */}
              <div className="flex items-center gap-2.5 ml-auto">
                {activeSlide === 0 ? (
                  <button
                    type="button"
                    onClick={() => goToSlide(1)}
                    className="btn-3d btn-3d-vermilion inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Lanjut · Tentang Website</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => goToSlide(0)}
                      className="btn-3d btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Kembali</span>
                    </button>

                    <button
                      type="button"
                      onClick={onClose}
                      className="btn-3d btn-3d-vermilion inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Mulai Jelajahi Website</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
