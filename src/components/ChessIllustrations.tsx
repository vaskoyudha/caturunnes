import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PolaroidPhoto } from '../data/tournamentData';

/**
 * Playful comic-poster Golden Chess King-Knight Mascot on clouds,
 * inspired by the yellow boxy robot mascot on clouds in the reference poster.
 */
export function ChessMascotKnight({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 210 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Cloud Puff Backdrop */}
      <g>
        <path
          d="M36 154C20 154 10 142 13 128C15 117 24 109 36 109C40 94 54 85 70 88C79 75 98 71 113 80C125 74 142 80 146 95C160 95 172 106 172 121C172 136 161 154 144 154H36Z"
          fill="#E8F4FF"
          stroke="#161616"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M28 144C38 147 140 147 158 140"
          stroke="#93C5FD"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>

      {/* Tilted Mascot Body */}
      <g transform="rotate(-11 105 95)">
        {/* Golden Crown Antenna */}
        <path
          d="M84 36L91 18L105 28L119 18L126 36H84Z"
          fill="#E84118"
          stroke="#161616"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="91" cy="15" r="4.5" fill="#FFD426" stroke="#161616" strokeWidth="2.5" />
        <circle cx="119" cy="15" r="4.5" fill="#FFD426" stroke="#161616" strokeWidth="2.5" />

        {/* Expressive Boxy Chess Head */}
        <rect
          x="65"
          y="36"
          width="80"
          height="54"
          rx="10"
          fill="#FFD426"
          stroke="#161616"
          strokeWidth="3.8"
        />
        {/* Side Ear Bolts */}
        <rect x="56" y="54" width="9" height="18" rx="3" fill="#E84118" stroke="#161616" strokeWidth="3" />
        <rect x="145" y="54" width="9" height="18" rx="3" fill="#E84118" stroke="#161616" strokeWidth="3" />

        {/* Visor Face Screen */}
        <rect
          x="74"
          y="45"
          width="62"
          height="36"
          rx="6"
          fill="#1B2845"
          stroke="#161616"
          strokeWidth="3"
        />
        {/* Glowing Friendly Eyes */}
        <circle cx="93" cy="62" r="7" fill="#FFD426" />
        <circle cx="95" cy="60" r="2.5" fill="#161616" />
        <circle cx="117" cy="62" r="7" fill="#FFD426" />
        <circle cx="119" cy="60" r="2.5" fill="#161616" />
        {/* Happy Smile */}
        <path d="M98 73C102 77 108 77 112 73" stroke="#41CC2B" strokeWidth="3" strokeLinecap="round" />

        {/* Chessboard Torso Shield */}
        <rect
          x="76"
          y="92"
          width="58"
          height="46"
          rx="7"
          fill="#FFD426"
          stroke="#161616"
          strokeWidth="3.8"
        />
        {/* Mini 2x2 Checkered Chest Emblem */}
        <rect x="91" y="102" width="14" height="14" fill="#161616" />
        <rect x="105" y="102" width="14" height="14" fill="#FFFFFF" stroke="#161616" strokeWidth="2" />
        <rect x="91" y="116" width="14" height="14" fill="#FFFFFF" stroke="#161616" strokeWidth="2" />
        <rect x="105" y="116" width="14" height="14" fill="#161616" />

        {/* Waving Arms holding a Pawn */}
        <path
          d="M76 104L50 88"
          stroke="#E84118"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M76 104L50 88"
          stroke="#161616"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="47" cy="85" r="7" fill="#FFD426" stroke="#161616" strokeWidth="3" />

        <path
          d="M134 104L160 116"
          stroke="#E84118"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="163" cy="117" r="7" fill="#FFD426" stroke="#161616" strokeWidth="3" />
      </g>

      {/* Accent Spark Stars */}
      <path
        d="M178 44L182 54L192 58L182 62L178 72L174 62L164 58L174 54L178 44Z"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M30 48L33 55L40 58L33 61L30 68L27 61L20 58L27 55L30 48Z"
        fill="#41CC2B"
        stroke="#161616"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Illustrated Chess Clock + Mini Rook Prop, echoing the mechanical corner graphics
 * on the right and bottom-right of the reference poster.
 */
export function ChessClockProp({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top Plunger Buttons */}
      <rect x="38" y="18" width="32" height="14" rx="4" fill="#41CC2B" stroke="#161616" strokeWidth="3.5" />
      <rect x="110" y="23" width="32" height="10" rx="4" fill="#E84118" stroke="#161616" strokeWidth="3.5" />

      {/* Main Yellow Clock Housing */}
      <rect
        x="16"
        y="32"
        width="148"
        height="72"
        rx="12"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="4"
      />
      {/* Shadow Base */}
      <rect
        x="24"
        y="104"
        width="132"
        height="10"
        rx="4"
        fill="#E84118"
        stroke="#161616"
        strokeWidth="3.5"
      />

      {/* Left LCD Display */}
      <rect x="28" y="46" width="56" height="44" rx="6" fill="#161616" />
      <text
        x="56"
        y="74"
        textAnchor="middle"
        fill="#41CC2B"
        fontFamily="JetBrains Mono, monospace"
        fontSize="16"
        fontWeight="700"
      >
        15:00
      </text>

      {/* Right LCD Display */}
      <rect x="96" y="46" width="56" height="44" rx="6" fill="#161616" />
      <text
        x="124"
        y="74"
        textAnchor="middle"
        fill="#FFD426"
        fontFamily="JetBrains Mono, monospace"
        fontSize="16"
        fontWeight="700"
      >
        +05s
      </text>

      {/* Center Bolt */}
      <circle cx="90" cy="68" r="5" fill="#E84118" stroke="#161616" strokeWidth="2.5" />
    </svg>
  );
}

/**
 * Deterministic crisp SVG QR matrix for the poster's Registration & Guidebook cards.
 */
export function StylizedQrMatrix({
  variant = 'register',
  className = '',
}: {
  variant?: 'register' | 'guidebook';
  className?: string;
}) {
  // Deterministic 9x9 internal pattern cells (excluding the 3 finder corners)
  const registerDots: [number, number][] = [
    [4, 0], [5, 1], [4, 2], [5, 3], [0, 4], [2, 4], [4, 4], [6, 4], [8, 4],
    [1, 5], [3, 5], [5, 5], [7, 5], [4, 6], [6, 6], [8, 6], [5, 7], [7, 7],
    [4, 8], [6, 8], [8, 8], [3, 3], [6, 2], [2, 6],
  ];
  const guidebookDots: [number, number][] = [
    [5, 0], [4, 1], [6, 1], [4, 3], [1, 4], [3, 4], [5, 4], [7, 4], [0, 5],
    [2, 5], [4, 5], [6, 5], [8, 5], [5, 6], [7, 6], [4, 7], [6, 7], [8, 7],
    [5, 8], [7, 8], [3, 1], [6, 3], [8, 3],
  ];

  const dots = variant === 'register' ? registerDots : guidebookDots;
  const cellSize = 8;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="100" height="100" rx="6" fill="#FFFFFF" />
      {/* Top-Left Finder */}
      <rect x="8" y="8" width="24" height="24" rx="2" stroke="#161616" strokeWidth="4" />
      <rect x="15" y="15" width="10" height="10" fill="#161616" />

      {/* Top-Right Finder */}
      <rect x="68" y="8" width="24" height="24" rx="2" stroke="#161616" strokeWidth="4" />
      <rect x="75" y="15" width="10" height="10" fill="#161616" />

      {/* Bottom-Left Finder */}
      <rect x="8" y="68" width="24" height="24" rx="2" stroke="#161616" strokeWidth="4" />
      <rect x="15" y="75" width="10" height="10" fill="#161616" />

      {/* Data Modules */}
      <g fill="#161616">
        {dots.map(([col, row], idx) => (
          <rect
            key={idx}
            x={14 + col * cellSize}
            y={14 + row * cellSize}
            width="6.5"
            height="6.5"
            rx="1"
          />
        ))}
      </g>

      {/* Center Accent Square */}
      <rect
        x="42"
        y="42"
        width="16"
        height="16"
        rx="3"
        fill={variant === 'register' ? '#E84118' : '#1560DB'}
        stroke="#161616"
        strokeWidth="2.5"
      />
      <rect x="47" y="47" width="6" height="6" fill="#FFD426" />
    </svg>
  );
}

/**
 * Polaroid-framed photo card with yellow corner pins matching the reference poster,
 * complete with graceful fallback state so zero broken images ever appear.
 */
export function PolaroidCard({
  photo,
  onSelect,
  className = '',
}: {
  photo: PolaroidPhoto;
  onSelect: (photo: PolaroidPhoto) => void;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(photo)}
      className={`group relative block text-left bg-white p-2 pb-7 border-[3px] border-[#161616] shadow-[5px_5px_0_#161616] transition-transform duration-200 hover:scale-[1.03] hover:z-20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD426] cursor-pointer ${photo.rotationClass} ${className}`}
      aria-label={`Perbesar foto: ${photo.caption}`}
    >
      {/* Signature Yellow Corner Pins from Reference Poster */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -left-2 w-4 h-4 bg-[#FFD426] border-2 border-[#161616]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -right-2 w-4 h-4 bg-[#FFD426] border-2 border-[#161616]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 -left-2 w-4 h-4 bg-[#FFD426] border-2 border-[#161616]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 -right-2 w-4 h-4 bg-[#FFD426] border-2 border-[#161616]"
      />

      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D47B0] border-2 border-[#161616]">
        {!hasError ? (
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1560DB] to-[#0D47B0] p-4 text-center text-white">
            <span className="font-poster text-lg tracking-tight">Checkmate Arena</span>
            <span className="mt-1 text-xs text-blue-100">{photo.yearTag}</span>
          </div>
        )}
      </div>

      <p className="mt-2 px-0.5 text-[11px] font-bold leading-tight text-[#161616] line-clamp-2">
        {photo.caption}
      </p>
    </button>
  );
}

/**
 * Bold Comic-Poster Golden Chess King Illustration
 */
export function ComicChessKing({ className = '' }: { className?: string }) {
  const gradId = `heroKingGold-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 110 154"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="50%" stopColor="#FFD426" />
          <stop offset="100%" stopColor="#E5A200" />
        </linearGradient>
      </defs>

      {/* Royal Cross Finial */}
      <path
        d="M49 6 H61 V16 H71 V27 H61 V36 H49 V27 H39 V16 H49 Z"
        fill="#E84118"
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Cross Specular Dot */}
      <rect x="52" y="10" width="4" height="6" rx="1.5" fill="#FFD426" />

      {/* King Crown Head */}
      <path
        d="M31 40 C31 35 42 33 55 33 C68 33 79 35 79 40 L73 68 H37 Z"
        fill={`url(#${gradId})`}
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Highlight Stripe on Crown */}
      <path d="M39 42 L47 42 L45 64 L40 64 Z" fill="#FFFFFF" opacity="0.72" />
      {/* Crown Jewel */}
      <circle cx="55" cy="51" r="6" fill="#E84118" stroke="#161616" strokeWidth="2.6" />

      {/* Neck Collar Ring */}
      <rect
        x="30"
        y="67"
        width="50"
        height="11"
        rx="5.5"
        fill="#41CC2B"
        stroke="#161616"
        strokeWidth="3.6"
      />

      {/* Sculpted King Body */}
      <path
        d="M37 78 H73 L82 119 H28 Z"
        fill={`url(#${gradId})`}
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Specular Highlight on Body */}
      <path d="M42 82 L49 82 L43 114 L35 114 Z" fill="#FFFFFF" opacity="0.65" />

      {/* Mini Checkered Royal Waist Trim */}
      <rect x="33" y="103" width="44" height="10" fill="#14171F" stroke="#161616" strokeWidth="2.5" />
      <rect x="35" y="105" width="8" height="6" fill="#FFFFFF" />
      <rect x="51" y="105" width="8" height="6" fill="#FFFFFF" />
      <rect x="67" y="105" width="8" height="6" fill="#FFFFFF" />

      {/* Pedestal Base */}
      <rect
        x="21"
        y="119"
        width="68"
        height="13"
        rx="6"
        fill="#FFE46B"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="14"
        y="131"
        width="82"
        height="16"
        rx="6"
        fill="#14171F"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect x="26" y="136" width="58" height="5" rx="2.5" fill="#FFD426" />
    </svg>
  );
}

/**
 * Playful Comic-Poster Chess Pawn Illustration (Ivory or Dark-Gold variant)
 */
export function ComicChessPawn({
  variant = 'ivory',
  className = '',
}: {
  variant?: 'ivory' | 'dark';
  className?: string;
}) {
  const isDark = variant === 'dark';
  const bodyFill = isDark ? '#1E293B' : '#FFFDF5';
  const accentFill = isDark ? '#FFD426' : '#41CC2B';
  const baseFill = isDark ? '#E84118' : '#FFD426';

  return (
    <svg
      viewBox="0 0 96 124"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pawn Spherical Head */}
      <circle
        cx="48"
        cy="28"
        r="20"
        fill={bodyFill}
        stroke="#161616"
        strokeWidth="4"
      />
      {/* Comic Shine Arc on Head */}
      <path
        d="M37 22 C38 16 44 13 49 14"
        stroke={isDark ? '#93C5FD' : '#FFFFFF'}
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity={isDark ? '0.6' : '0.95'}
      />

      {/* Collar Ring */}
      <rect
        x="28"
        y="46"
        width="40"
        height="11"
        rx="5.5"
        fill={accentFill}
        stroke="#161616"
        strokeWidth="3.6"
      />

      {/* Tapered Pawn Torso */}
      <path
        d="M34 57 H62 L71 92 H25 Z"
        fill={bodyFill}
        stroke="#161616"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Highlight */}
      <path
        d="M38 61 L44 61 L39 87 L32 87 Z"
        fill={isDark ? '#64748B' : '#EAE2CC'}
        opacity="0.7"
      />

      {/* Chunky Base */}
      <rect
        x="17"
        y="91"
        width="62"
        height="12"
        rx="6"
        fill={baseFill}
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="11"
        y="102"
        width="74"
        height="14"
        rx="5.5"
        fill="#14171F"
        stroke="#161616"
        strokeWidth="3.8"
      />
    </svg>
  );
}

/**
 * Heroic Comic-Poster Chess Knight Illustration
 */
export function ComicChessKnight({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 108 136"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Horse Mane Accent */}
      <path
        d="M62 18 C82 26 90 48 84 82 L68 82 C72 56 68 38 56 30 Z"
        fill="#E84118"
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Knight Sculpted Head & Neck */}
      <path
        d="M42 14 L52 24 C66 26 78 44 74 88 H34 C34 72 44 64 46 54 L28 60 C21 62 16 56 18 49 L25 32 L35 22 Z"
        fill="#FFFDF5"
        stroke="#161616"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Expressive Eye & Bridle */}
      <circle cx="43" cy="36" r="4.5" fill="#161616" />
      <circle cx="44.5" cy="34.5" r="1.6" fill="#FFD426" />
      <path d="M23 50 L31 48" stroke="#161616" strokeWidth="3" strokeLinecap="round" />

      {/* Collar & Pedestal */}
      <rect
        x="26"
        y="86"
        width="56"
        height="12"
        rx="6"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="18"
        y="98"
        width="72"
        height="13"
        rx="5.5"
        fill="#41CC2B"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="12"
        y="110"
        width="84"
        height="15"
        rx="6"
        fill="#14171F"
        stroke="#161616"
        strokeWidth="3.8"
      />
    </svg>
  );
}

/**
 * Bold Comic-Poster Chess Rook Illustration
 */
export function ComicChessRook({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Battlement Crown */}
      <path
        d="M22 14 H36 V26 H44 V14 H56 V26 H64 V14 H78 V42 H22 Z"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Collar Band */}
      <rect
        x="26"
        y="41"
        width="48"
        height="10"
        rx="4"
        fill="#E84118"
        stroke="#161616"
        strokeWidth="3.6"
      />
      {/* Tower Body */}
      <path
        d="M31 51 H69 L75 94 H25 Z"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Window Slit + Specular Shine */}
      <rect x="46" y="61" width="8" height="17" rx="4" fill="#14171F" />
      <path d="M35 55 L41 55 L38 89 L32 89 Z" fill="#FFFFFF" opacity="0.65" />

      {/* Plinth Base */}
      <rect
        x="18"
        y="94"
        width="64"
        height="12"
        rx="5"
        fill="#FFFDF5"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="12"
        y="105"
        width="76"
        height="15"
        rx="5.5"
        fill="#14171F"
        stroke="#161616"
        strokeWidth="3.8"
      />
    </svg>
  );
}

/**
 * Royal Comic-Poster Chess Queen Illustration (Azure & Pearl Crown)
 */
export function ComicChessQueen({ className = '' }: { className?: string }) {
  const gradId = `comicQueenBody-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 110 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2ECFF" />
          <stop offset="100%" stopColor="#B8D2FF" />
        </linearGradient>
      </defs>

      {/* Coronet Jewels */}
      <circle cx="22" cy="24" r="6" fill="#FFD426" stroke="#161616" strokeWidth="3.4" />
      <circle cx="39" cy="15" r="6" fill="#FFD426" stroke="#161616" strokeWidth="3.4" />
      <circle cx="55" cy="11" r="7" fill="#E84118" stroke="#161616" strokeWidth="3.4" />
      <circle cx="71" cy="15" r="6" fill="#FFD426" stroke="#161616" strokeWidth="3.4" />
      <circle cx="88" cy="24" r="6" fill="#FFD426" stroke="#161616" strokeWidth="3.4" />

      {/* 5-Pointed Queen Crown */}
      <path
        d="M23 30 L34 52 L40 22 L51 50 L55 19 L59 50 L70 22 L76 52 L87 30 L78 66 H32 Z"
        fill={`url(#${gradId})`}
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Crown Center Gem */}
      <circle cx="55" cy="54" r="5" fill="#1560DB" stroke="#161616" strokeWidth="2.4" />

      {/* Gold Collar Ring */}
      <rect
        x="29"
        y="65"
        width="52"
        height="11"
        rx="5.5"
        fill="#FFD426"
        stroke="#161616"
        strokeWidth="3.6"
      />

      {/* Sculpted Royal Torso */}
      <path
        d="M36 76 H74 L83 115 H27 Z"
        fill={`url(#${gradId})`}
        stroke="#161616"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Specular Highlight */}
      <path d="M41 81 L48 81 L43 110 L35 110 Z" fill="#FFFFFF" opacity="0.85" />
      <circle cx="55" cy="96" r="4.5" fill="#1560DB" stroke="#161616" strokeWidth="2.4" />

      {/* Pedestal Plinth */}
      <rect
        x="20"
        y="114"
        width="70"
        height="12"
        rx="6"
        fill="#41CC2B"
        stroke="#161616"
        strokeWidth="3.8"
      />
      <rect
        x="13"
        y="125"
        width="84"
        height="15"
        rx="6"
        fill="#14171F"
        stroke="#161616"
        strokeWidth="3.8"
      />
    </svg>
  );
}

/**
 * Floating Chess Piece Atmosphere Layer for the Hero Sunburst Canvas.
 * Positioned in open breathing pockets so text, countdown, and Polaroids stay 100% unobstructed.
 */
export function HeroFloatingChessPieces() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-[1]"
      aria-hidden="true"
    >
      {/* 1. Heroic Floating Golden Chess King (Center-Top open pocket between title & Polaroids) */}
      <motion.div
        className="hidden lg:block absolute top-[54px] left-[42%] xl:left-[44%] w-[78px] xl:w-[92px] drop-shadow-[6px_6px_0_rgba(22,22,22,0.55)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -14, 0], rotate: [-8, 3, -8] }
        }
        transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ComicChessKing className="w-full h-auto" />
        {/* Twinkling Comic Sparkle beside King */}
        {!prefersReducedMotion && (
          <motion.svg
            viewBox="0 0 24 24"
            className="absolute -top-2 -right-3 h-5 w-5"
            animate={{ scale: [0.7, 1.25, 0.7], opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
              fill="#FFD426"
              stroke="#161616"
              strokeWidth="1.8"
            />
          </motion.svg>
        )}
      </motion.div>

      {/* 2. Floating Ivory & Lime Chess Pawn (Far Left edge beside Hero Title on wide screens) */}
      <motion.div
        className="hidden xl:block absolute top-[110px] left-4 2xl:left-10 w-[62px] drop-shadow-[5px_5px_0_rgba(22,22,22,0.48)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -12, 0], rotate: [-15, -5, -15] }
        }
        transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
      >
        <ComicChessPawn variant="ivory" className="w-full h-auto" />
      </motion.div>

      {/* 3. Floating Comic Chess Knight (Lower-Center open blue pocket right of Guidebook button) */}
      <motion.div
        className="hidden lg:block absolute bottom-6 left-[45%] xl:left-[47%] w-[72px] xl:w-[82px] drop-shadow-[5px_5px_0_rgba(22,22,22,0.52)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -11, 0], rotate: [7, -4, 7] }
        }
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      >
        <ComicChessKnight className="w-full h-auto" />
      </motion.div>

      {/* 4. Floating Golden Chess Rook (Lower-Right open sunburst pocket below right Polaroid) */}
      <motion.div
        className="hidden md:block absolute bottom-12 right-3 xl:right-8 w-[64px] xl:w-[76px] drop-shadow-[5px_5px_0_rgba(22,22,22,0.5)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -13, 0], rotate: [11, 1, 11] }
        }
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
      >
        <ComicChessRook className="w-full h-auto" />
      </motion.div>

      {/* 5. Floating Dark-Gold Accent Pawn (Top-Right corner framing the Polaroid collage) */}
      <motion.div
        className="hidden md:block absolute top-[58px] right-4 xl:right-10 w-[52px] xl:w-[58px] drop-shadow-[4px_4px_0_rgba(22,22,22,0.48)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -10, 0], rotate: [15, 5, 15] }
        }
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        <ComicChessPawn variant="dark" className="w-full h-auto" />
      </motion.div>

      {/* 6. Subtle Floating Mini Ivory Pawn (Bottom-Left margin on wide viewports) */}
      <motion.div
        className="hidden 2xl:block absolute bottom-10 left-8 w-[54px] drop-shadow-[4px_4px_0_rgba(22,22,22,0.45)]"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -10, 0], rotate: [10, 18, 10] }
        }
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
      >
        <ComicChessPawn variant="ivory" className="w-full h-auto" />
      </motion.div>
    </div>
  );
}
