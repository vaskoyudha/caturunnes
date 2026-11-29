import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { LeaderboardEntry, RoundOutcome } from '../types/simpel';

interface ChampionshipPodiumStageProps {
  entries: LeaderboardEntry[];
  categoryKey: number | string;
  variant?: 'preview' | 'full';
}

function formatScore(val: number): string {
  return val.toFixed(1);
}

function formatSb(val: number): string {
  return Number.isInteger(val) ? val.toFixed(1) : val.toFixed(2).replace(/0$/, '');
}

function CompactRoundStrip({ results }: { results: RoundOutcome[] }) {
  return (
    <div className="inline-flex items-center gap-1" aria-label="Riwayat 7 babak">
      {results.map((outcome, idx) => {
        const cls =
          outcome === 'W'
            ? 'bg-[#41CC2B] text-[#161616]'
            : outcome === 'D'
            ? 'bg-[#FFD426] text-[#161616]'
            : 'bg-[#E84118] text-white';
        const label =
          outcome === 'W' ? 'Menang (1)' : outcome === 'D' ? 'Remis (0.5)' : 'Kalah (0)';
        return (
          <span
            key={idx}
            title={`Babak ${idx + 1}: ${label}`}
            className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border-[1.5px] border-[#161616] font-mono text-[9px] font-extrabold leading-none ${cls}`}
          >
            {outcome === 'W' ? 'M' : outcome === 'D' ? 'S' : 'K'}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Giant Custom Illustrated Gold Chess-King Chalice Trophy + Floating Royal Crown (#1)
 */
function GoldKingTrophy({
  hovered,
  reducedMotion,
  large,
}: {
  hovered: boolean;
  reducedMotion: boolean;
  large: boolean;
}) {
  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-end select-none ${
        large ? 'h-[156px] w-[164px]' : 'h-[138px] w-[148px]'
      }`}
      aria-hidden="true"
    >
      {/* Radiating Comic Gold Starburst Halo behind the trophy */}
      <motion.svg
        viewBox="0 0 180 180"
        className="pointer-events-none absolute -top-3 left-1/2 h-[156px] w-[156px] -translate-x-1/2"
        animate={
          reducedMotion
            ? undefined
            : {
                rotate: [0, 360],
                scale: hovered ? 1.1 : [0.97, 1.04, 0.97],
              }
        }
        transition={{
          rotate: { duration: 28, repeat: Infinity, ease: 'linear' },
          scale: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <g fill="#FFD426" opacity="0.55">
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="90,8 97,74 83,74"
              transform={`rotate(${i * 30} 90 90)`}
            />
          ))}
        </g>
      </motion.svg>

      {/* Twinkling 4-Point Comic Sparkles */}
      {!reducedMotion && (
        <>
          <motion.svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-3 left-3 h-5 w-5"
            animate={{ scale: [0.7, 1.25, 0.7], opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
              fill="#FFD426"
              stroke="#161616"
              strokeWidth="1.6"
            />
          </motion.svg>
          <motion.svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-7 right-2 h-4 w-4"
            animate={{ scale: [1.15, 0.65, 1.15], opacity: [1, 0.6, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          >
            <path
              d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
              fill="#FFFFFF"
              stroke="#161616"
              strokeWidth="1.6"
            />
          </motion.svg>
        </>
      )}

      {/* Floating Tilted Royal Crown */}
      <motion.svg
        viewBox="0 0 84 48"
        className="relative z-20 -mb-2.5 h-10 w-[72px] drop-shadow-[3px_3px_0_#161616]"
        animate={
          reducedMotion
            ? undefined
            : hovered
            ? { y: -9, rotate: -6, scale: 1.12 }
            : { y: [0, -6, 0], rotate: [-4, 4, -4], scale: 1 }
        }
        transition={
          hovered
            ? { type: 'spring', stiffness: 320, damping: 16 }
            : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <path
          d="M10 38 L6 14 L25 25 L42 6 L59 25 L78 14 L74 38 Z"
          fill="#FFD426"
          stroke="#161616"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect
          x="10"
          y="36"
          width="64"
          height="9"
          rx="3"
          fill="#F59E0B"
          stroke="#161616"
          strokeWidth="3.2"
        />
        <circle cx="42" cy="6" r="4" fill="#E84118" stroke="#161616" strokeWidth="2.4" />
        <circle cx="7" cy="14" r="3.5" fill="#1560DB" stroke="#161616" strokeWidth="2.2" />
        <circle cx="77" cy="14" r="3.5" fill="#1560DB" stroke="#161616" strokeWidth="2.2" />
        <circle cx="42" cy="28" r="4" fill="#E84118" stroke="#161616" strokeWidth="2" />
        <circle cx="26" cy="31" r="2.6" fill="#41CC2B" stroke="#161616" strokeWidth="1.8" />
        <circle cx="58" cy="31" r="2.6" fill="#41CC2B" stroke="#161616" strokeWidth="1.8" />
      </motion.svg>

      {/* Main Golden Chess-King Chalice Trophy */}
      <motion.svg
        viewBox="0 0 148 122"
        className={`relative z-10 ${large ? 'h-[118px] w-[142px]' : 'h-[106px] w-[128px]'} drop-shadow-[5px_5px_0_#161616]`}
        animate={
          reducedMotion
            ? undefined
            : hovered
            ? { y: -7, scale: 1.06 }
            : { y: [0, -4, 0], scale: 1 }
        }
        transition={
          hovered
            ? { type: 'spring', stiffness: 300, damping: 17 }
            : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <defs>
          <linearGradient id="goldCupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="48%" stopColor="#FFD426" />
            <stop offset="100%" stopColor="#E09B00" />
          </linearGradient>
        </defs>

        {/* Ornate Left & Right Handles */}
        <path
          d="M36 22 C12 22 10 58 38 64"
          fill="none"
          stroke="#161616"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M36 22 C12 22 10 58 38 64"
          fill="none"
          stroke="#FFD426"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M112 22 C136 22 138 58 110 64"
          fill="none"
          stroke="#161616"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M112 22 C136 22 138 58 110 64"
          fill="none"
          stroke="#FFD426"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Sculpted Trophy Cup Body */}
        <path
          d="M34 12 H114 L106 58 C103 77 91 86 74 86 C57 86 45 77 42 58 Z"
          fill="url(#goldCupGrad)"
          stroke="#161616"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Bold Comic Specular Gloss Stripe */}
        <path
          d="M45 18 L55 18 L51 64 L44 58 Z"
          fill="#FFFFFF"
          opacity="0.7"
        />

        {/* Chess King Cross + Crest Medallion on Cup */}
        <circle
          cx="74"
          cy="47"
          r="19"
          fill="#14171F"
          stroke="#161616"
          strokeWidth="3"
        />
        <circle cx="74" cy="47" r="14.5" fill="none" stroke="#FFD426" strokeWidth="1.8" />
        {/* Chess King Silhouette inside Medallion */}
        <path
          d="M72 34 H76 V37 H79 V40 H76 V42 C80 43 82 46 80 51 L79 55 H69 L68 51 C66 46 68 43 72 42 V40 H69 V37 H72 Z"
          fill="#FFD426"
        />
        <rect x="67" y="56" width="14" height="3.2" rx="1.2" fill="#FFFFFF" />

        {/* Rim Lip */}
        <rect
          x="30"
          y="7"
          width="88"
          height="9"
          rx="4.5"
          fill="#FFE875"
          stroke="#161616"
          strokeWidth="3.5"
        />

        {/* Trophy Stem */}
        <path
          d="M65 86 H83 L86 98 H62 Z"
          fill="#F59E0B"
          stroke="#161616"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Chunky Dark Championship Plinth Base */}
        <rect
          x="44"
          y="98"
          width="60"
          height="18"
          rx="4"
          fill="#14171F"
          stroke="#161616"
          strokeWidth="3.8"
        />
        <rect
          x="56"
          y="103"
          width="36"
          height="8"
          rx="2"
          fill="#FFD426"
          stroke="#161616"
          strokeWidth="1.8"
        />
      </motion.svg>
    </div>
  );
}

/**
 * Custom Illustrated Silver-Cobalt Chess-Queen Goblet Trophy (#2)
 */
function SilverQueenTrophy({
  hovered,
  reducedMotion,
  large,
}: {
  hovered: boolean;
  reducedMotion: boolean;
  large: boolean;
}) {
  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-end select-none ${
        large ? 'h-[126px] w-[136px]' : 'h-[114px] w-[124px]'
      }`}
      aria-hidden="true"
    >
      {/* Subtle Cobalt Aura Ring */}
      <div className="pointer-events-none absolute top-4 h-20 w-20 rounded-full bg-[#1560DB]/20 blur-md" />

      <motion.svg
        viewBox="0 0 136 124"
        className={`relative z-10 ${large ? 'h-[112px] w-[126px]' : 'h-[100px] w-[112px]'} drop-shadow-[4px_4px_0_#161616]`}
        animate={
          reducedMotion
            ? undefined
            : hovered
            ? { y: -8, scale: 1.07, rotate: -2 }
            : { y: [0, -4, 0], scale: 1, rotate: 0 }
        }
        transition={
          hovered
            ? { type: 'spring', stiffness: 300, damping: 17 }
            : { duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.45 }
        }
      >
        <defs>
          <linearGradient id="silverCupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="52%" stopColor="#DCE6F5" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
        </defs>

        {/* Handles */}
        <path
          d="M34 30 C14 32 14 62 38 66"
          fill="none"
          stroke="#161616"
          strokeWidth="10.5"
          strokeLinecap="round"
        />
        <path
          d="M34 30 C14 32 14 62 38 66"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M102 30 C122 32 122 62 98 66"
          fill="none"
          stroke="#161616"
          strokeWidth="10.5"
          strokeLinecap="round"
        />
        <path
          d="M102 30 C122 32 122 62 98 66"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Chess Queen Coronet Points atop Rim */}
        <path
          d="M36 22 L44 9 L56 19 L68 6 L80 19 L92 9 L100 22 Z"
          fill="#1560DB"
          stroke="#161616"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="68" cy="6" r="3.4" fill="#FFD426" stroke="#161616" strokeWidth="2" />
        <circle cx="44" cy="9" r="2.8" fill="#FFFFFF" stroke="#161616" strokeWidth="2" />
        <circle cx="92" cy="9" r="2.8" fill="#FFFFFF" stroke="#161616" strokeWidth="2" />

        {/* Silver Goblet Body */}
        <path
          d="M34 22 H102 L95 64 C92 80 82 88 68 88 C54 88 44 80 41 64 Z"
          fill="url(#silverCupGrad)"
          stroke="#161616"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />

        {/* Specular Highlight */}
        <path d="M44 27 L52 27 L49 66 L43 60 Z" fill="#FFFFFF" opacity="0.85" />

        {/* Cobalt Queen Emblem Medallion */}
        <circle cx="68" cy="54" r="16" fill="#1560DB" stroke="#161616" strokeWidth="3" />
        <path
          d="M59 61 L57 49 L63 53 L68 45 L73 53 L79 49 L77 61 Z"
          fill="#FFFFFF"
        />
        <rect x="60" y="62.5" width="16" height="2.8" rx="1" fill="#FFD426" />

        {/* Stem & Base */}
        <path
          d="M60 88 H76 L79 100 H57 Z"
          fill="#CBD5E1"
          stroke="#161616"
          strokeWidth="3.4"
        />
        <rect
          x="42"
          y="100"
          width="52"
          height="16"
          rx="4"
          fill="#1560DB"
          stroke="#161616"
          strokeWidth="3.6"
        />
        <rect
          x="54"
          y="105"
          width="28"
          height="6.5"
          rx="1.8"
          fill="#FFFFFF"
          stroke="#161616"
          strokeWidth="1.6"
        />
      </motion.svg>
    </div>
  );
}

/**
 * Custom Illustrated Bronze Chess-Rook Cup Trophy (#3)
 */
function BronzeRookTrophy({
  hovered,
  reducedMotion,
  large,
}: {
  hovered: boolean;
  reducedMotion: boolean;
  large: boolean;
}) {
  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-end select-none ${
        large ? 'h-[118px] w-[128px]' : 'h-[106px] w-[118px]'
      }`}
      aria-hidden="true"
    >
      {/* Subtle Warm Bronze Glow */}
      <div className="pointer-events-none absolute top-5 h-16 w-16 rounded-full bg-[#D97706]/20 blur-md" />

      <motion.svg
        viewBox="0 0 132 120"
        className={`relative z-10 ${large ? 'h-[104px] w-[116px]' : 'h-[94px] w-[106px]'} drop-shadow-[4px_4px_0_#161616]`}
        animate={
          reducedMotion
            ? undefined
            : hovered
            ? { y: -8, scale: 1.07, rotate: 2 }
            : { y: [0, -3.5, 0], scale: 1, rotate: 0 }
        }
        transition={
          hovered
            ? { type: 'spring', stiffness: 300, damping: 17 }
            : { duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }
        }
      >
        <defs>
          <linearGradient id="bronzeCupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* Handles */}
        <path
          d="M34 32 C16 34 16 60 38 64"
          fill="none"
          stroke="#161616"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M34 32 C16 34 16 60 38 64"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M98 32 C116 34 116 60 94 64"
          fill="none"
          stroke="#161616"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M98 32 C116 34 116 60 94 64"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4.8"
          strokeLinecap="round"
        />

        {/* Chess Rook Battlement Crown */}
        <path
          d="M36 24 V11 H47 V17 H57 V11 H75 V17 H85 V11 H96 V24 Z"
          fill="#D97706"
          stroke="#161616"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />

        {/* Cup Body */}
        <path
          d="M34 24 H98 L91 64 C88 78 79 86 66 86 C53 86 44 78 41 64 Z"
          fill="url(#bronzeCupGrad)"
          stroke="#161616"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />

        {/* Gloss Highlight */}
        <path d="M44 29 L51 29 L48 64 L43 58 Z" fill="#FFFBEB" opacity="0.7" />

        {/* Rook Medallion */}
        <circle cx="66" cy="54" r="15" fill="#7C2D12" stroke="#161616" strokeWidth="2.8" />
        <path
          d="M58 62 V51 H61 V54 H64 V51 H68 V54 H71 V51 H74 V62 Z"
          fill="#FDE68A"
        />
        <rect x="57" y="63" width="18" height="2.6" rx="1" fill="#FFD426" />

        {/* Stem & Base */}
        <path
          d="M58 86 H74 L77 98 H55 Z"
          fill="#B45309"
          stroke="#161616"
          strokeWidth="3.4"
        />
        <rect
          x="42"
          y="98"
          width="48"
          height="15"
          rx="4"
          fill="#14171F"
          stroke="#161616"
          strokeWidth="3.6"
        />
        <rect
          x="53"
          y="102.5"
          width="26"
          height="6"
          rx="1.6"
          fill="#F59E0B"
          stroke="#161616"
          strokeWidth="1.5"
        />
      </motion.svg>
    </div>
  );
}

function PodiumColumn({
  entry,
  place,
  variant,
  reducedMotion,
}: {
  entry: LeaderboardEntry;
  place: 1 | 2 | 3;
  variant: 'preview' | 'full';
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const isFirst = place === 1;
  const isSecond = place === 2;
  const isLarge = variant === 'full';

  // Ceremony entrance order: #3 Bronze -> #2 Silver -> #1 Gold Champion
  const enterDelay = isFirst ? 0.24 : isSecond ? 0.13 : 0.03;

  // Real stepped block heights on desktop so #1 towers cleanly above #2 and #3
  const blockHeightClass = isFirst
    ? isLarge
      ? 'min-h-[158px] md:min-h-[224px]'
      : 'min-h-[144px] md:min-h-[196px]'
    : isSecond
    ? isLarge
      ? 'min-h-[132px] md:min-h-[160px]'
      : 'min-h-[120px] md:min-h-[142px]'
    : isLarge
    ? 'min-h-[112px] md:min-h-[116px]'
    : 'min-h-[104px] md:min-h-[104px]';

  const blockFaceClass = isFirst
    ? 'poster-gold-halftone text-[#161616]'
    : isSecond
    ? 'poster-blueprint-blue text-white'
    : 'poster-bronze-halftone text-white';

  const capClass = isFirst
    ? 'bg-[#14171F] text-[#FFD426]'
    : isSecond
    ? 'poster-silver-bevel text-[#161616]'
    : 'bg-[#FEF3C7] text-[#78350F]';

  const cardSurfaceClass = isFirst
    ? 'bg-white border-[#161616] shadow-[5px_5px_0_#161616]'
    : 'bg-white/95 border-[#161616] shadow-[4px_4px_0_#161616]';

  const rankTitle = isFirst ? 'JUARA 1' : isSecond ? 'JUARA 2' : 'JUARA 3';
  const ordinalSuffix = isFirst ? 'ST' : isSecond ? 'ND' : 'RD';
  const subAward = isFirst
    ? 'PIALA REKTOR · EMAS'
    : isSecond
    ? 'MEDALI PERAK'
    : 'MEDALI PERUNGGU';
  const numeralExtrusionClass = isFirst
    ? 'podium-numeral-gold'
    : isSecond
    ? 'podium-numeral-silver'
    : 'podium-numeral-bronze';
  const capTitleClass = isFirst
    ? 'text-[#FFD426]'
    : isSecond
    ? 'text-[#1560DB]'
    : 'text-[#9A3412]';
  const ribbonAccentClass = isFirst
    ? 'bg-[#E84118] text-white'
    : isSecond
    ? 'bg-[#FFD426] text-[#161616]'
    : 'bg-[#FEF3C7] text-[#161616]';

  return (
    <motion.article
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 54 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: isFirst ? 210 : 230,
        damping: isFirst ? 17 : 20,
        delay: reducedMotion ? 0 : enterDelay,
      }}
      className="flex flex-col items-stretch justify-end w-full"
    >
      {/* 1. BIG ILLUSTRATED CHESS TROPHY CENTERPIECE */}
      <div className="relative z-20 -mb-3 px-2">
        {isFirst ? (
          <GoldKingTrophy hovered={hovered} reducedMotion={reducedMotion} large={isLarge} />
        ) : isSecond ? (
          <SilverQueenTrophy hovered={hovered} reducedMotion={reducedMotion} large={isLarge} />
        ) : (
          <BronzeRookTrophy hovered={hovered} reducedMotion={reducedMotion} large={isLarge} />
        )}
      </div>

      {/* 2. CHAMPION NAMEPLATE & SWISS SCORE PLAQUE */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: hovered ? -4 : 0 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className={`relative z-10 mx-1.5 sm:mx-2 -mb-2 rounded-2xl border-[3px] p-3.5 sm:p-4 text-center ${cardSurfaceClass}`}
      >
        {/* Title + Player Name */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {entry.chess_title && (
            <span className="rounded border-[1.5px] border-[#161616] bg-[#1560DB] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
              {entry.chess_title}
            </span>
          )}
          <h3 className="font-poster text-sm sm:text-base lg:text-[17px] leading-snug text-[#161616]">
            {entry.participant_name}
          </h3>
        </div>

        {/* Clean Unboxed Institution & Rating Metadata */}
        <p className="mt-1 text-xs font-bold text-[#161616]/80 truncate" title={entry.institution}>
          {entry.institution}
        </p>
        <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#161616]/65 tabular-nums">
          {entry.chess_rating
            ? `${entry.chess_rating} ${entry.rating_source ?? ''}`
            : 'Unrated'}{' '}
          · {entry.wins}M-{entry.draws}S-{entry.losses}K
        </p>

        {/* Compact Swiss Score Strip */}
        <div className="mt-3 grid grid-cols-3 divide-x divide-[#161616]/15 rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/85 py-2 font-mono tabular-nums">
          <div className="px-1">
            <p className="text-[9px] font-bold uppercase text-[#161616]/60">Poin</p>
            <p className="text-sm sm:text-base font-extrabold text-[#1560DB]">
              {formatScore(entry.points)}
            </p>
          </div>
          <div className="px-1">
            <p className="text-[9px] font-bold uppercase text-[#161616]/60">BH</p>
            <p className="text-xs sm:text-sm font-extrabold text-[#161616]">
              {formatScore(entry.buchholz)}
            </p>
          </div>
          <div className="px-1">
            <p className="text-[9px] font-bold uppercase text-[#161616]/60">SB</p>
            <p className="text-xs sm:text-sm font-extrabold text-[#161616]">
              {formatSb(entry.sonneborn_berger)}
            </p>
          </div>
        </div>

        {/* 7-Round Match Form Strip */}
        <div className="mt-2.5 flex items-center justify-center">
          <CompactRoundStrip results={entry.round_results} />
        </div>
      </motion.div>

      {/* 3. CHUNKY 3D STEPPED COMIC-POSTER PEDESTAL BLOCK */}
      <div className="relative flex flex-col">
        {/* 3D Beveled Top Platform Cap with Bold Championship Display Header */}
        <div
          className={`relative z-[5] mx-0 flex items-center justify-between gap-2 rounded-t-xl border-[3px] border-[#161616] px-3.5 pt-4 pb-2 ${capClass}`}
        >
          <span
            className={`font-poster italic text-xs sm:text-sm tracking-wider uppercase ${capTitleClass}`}
          >
            ★ {rankTitle}
          </span>
          <span className="font-mono text-[10px] font-extrabold opacity-75 tabular-nums">
            {entry.registration_code}
          </span>
        </div>

        {/* Extruded Stepped Pedestal Front Face */}
        <div
          className={`relative overflow-hidden border-x-[3.5px] border-b-[3.5px] border-[#161616] px-4 py-4 flex flex-col items-center justify-between shadow-[6px_0_0_rgba(22,22,22,0.18)] ${blockFaceClass} ${blockHeightClass}`}
        >
          {/* Animated Diagonal Comic Gloss Sheen on Hover */}
          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
              initial={{ x: '-140%' }}
              animate={{ x: hovered ? '420%' : '-140%' }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* Architectural Corner Rivet Bolts */}
          <span
            aria-hidden="true"
            className="absolute top-2.5 left-2.5 h-2 w-2 rounded-full border-[1.5px] border-[#161616] bg-white/80"
          />
          <span
            aria-hidden="true"
            className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full border-[1.5px] border-[#161616] bg-white/80"
          />

          {/* Heroic 3D Extruded Numeral + Tilted JUARA Banner Lockup */}
          <motion.div
            animate={reducedMotion ? undefined : { scale: hovered ? 1.06 : 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="my-auto flex flex-col items-center justify-center text-center select-none"
          >
            <div className="inline-flex items-start justify-center leading-none">
              <span
                className={`podium-numeral-3d tabular-nums leading-[0.88] ${numeralExtrusionClass} ${
                  isFirst
                    ? 'text-[4.4rem] sm:text-[5.25rem]'
                    : isSecond
                    ? 'text-[3.6rem] sm:text-[4.35rem]'
                    : 'text-[3.15rem] sm:text-[3.75rem]'
                }`}
              >
                {place}
              </span>
              <span
                className={`podium-juara-banner -ml-0.5 mt-1 leading-none ${
                  isFirst
                    ? 'text-lg sm:text-xl text-[#FFD426]'
                    : isSecond
                    ? 'text-sm sm:text-base text-[#FFD426]'
                    : 'text-xs sm:text-sm text-[#FEF3C7]'
                }`}
              >
                {ordinalSuffix}
              </span>
            </div>

            {/* Tilted Championship Ribbon Wordmark */}
            <div
              className={`-mt-1.5 -rotate-2 rounded-lg border-[2.5px] border-[#161616] px-3.5 py-0.5 shadow-[3px_3px_0_#161616] ${ribbonAccentClass}`}
            >
              <span
                className={`font-poster italic uppercase tracking-wider leading-none ${
                  isFirst
                    ? 'text-sm sm:text-base poster-item-outline text-white'
                    : 'text-xs sm:text-sm text-[#161616]'
                }`}
              >
                {rankTitle}
              </span>
            </div>
          </motion.div>

          {/* Engraved Riveted Championship Award Plaque */}
          <div className="relative z-10 mt-3 inline-flex items-center gap-2 rounded-xl border-[2.5px] border-[#161616] bg-[#14171F] px-3.5 py-1.5 text-center shadow-[3px_3px_0_rgba(22,22,22,0.55)]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#FFD426]"
            />
            <span className="font-poster italic text-[11px] sm:text-xs tracking-wider text-[#FFD426] whitespace-nowrap">
              {subAward}
            </span>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#FFD426]"
            />
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ChampionshipPodiumStage({
  entries,
  categoryKey,
  variant = 'full',
}: ChampionshipPodiumStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  if (entries.length < 3) {
    return null;
  }

  const [first, second, third] = entries;

  return (
    <div className="relative pt-2" aria-label="Podium 3 besar kejuaraan">
      {/* Category-Keyed Ceremony Stage Container */}
      <div
        key={String(categoryKey)}
        className="grid grid-cols-1 md:grid-cols-3 md:items-end gap-6 md:gap-4 lg:gap-5 px-1 sm:px-2"
      >
        {/* Center Hero Pedestal (#1) — Renders first on mobile, center tallest on desktop */}
        <div className="order-1 md:order-2 flex">
          <PodiumColumn
            entry={first}
            place={1}
            variant={variant}
            reducedMotion={prefersReducedMotion}
          />
        </div>

        {/* Left Pedestal (#2) — Mid Height */}
        <div className="order-2 md:order-1 flex">
          <PodiumColumn
            entry={second}
            place={2}
            variant={variant}
            reducedMotion={prefersReducedMotion}
          />
        </div>

        {/* Right Pedestal (#3) — Lower Step */}
        <div className="order-3 md:order-3 flex">
          <PodiumColumn
            entry={third}
            place={3}
            variant={variant}
            reducedMotion={prefersReducedMotion}
          />
        </div>
      </div>

      {/* Unified Chess-Checkered Championship Stage Floor & Architectural Plinth */}
      <div className="relative z-20 -mt-[3px] overflow-hidden rounded-b-2xl rounded-t-md border-[3.5px] border-[#161616] shadow-[6px_6px_0_#161616]">
        <div className="h-4 w-full poster-chess-stripe border-b-[2.5px] border-[#161616]" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#14171F] px-4 py-2 font-mono text-[10px] sm:text-[11px] font-extrabold text-[#F4EFE0]/85">
          <span className="text-[#FFD426]">PANGGUNG KEJUARAAN CATUR UNNES 2026</span>
          <span>RAPID 15+5 · 7 BABAK SWISS · PERCASI</span>
        </div>
      </div>
    </div>
  );
}
