import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { MATCH_DAY_ISO, REGISTRATION_CLOSE_ISO } from '../data/tournamentData';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

function calculateTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isExpired: false };
}

export function CountdownTimer() {
  const [mode, setMode] = useState<'register' | 'match'>('register');
  const targetIso = mode === 'register' ? REGISTRATION_CLOSE_ISO : MATCH_DAY_ISO;
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft(targetIso));

  useEffect(() => {
    setTimeLeft(calculateTimeLeft(targetIso));
    const timer = window.setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  const segments = [
    { label: 'Hari', value: timeLeft.days, accent: 'text-[#FFD426]', strip: 'bg-white' },
    { label: 'Jam', value: timeLeft.hours, accent: 'text-[#FFD426]', strip: 'bg-white' },
    { label: 'Menit', value: timeLeft.minutes, accent: 'text-[#FFD426]', strip: 'bg-white' },
    {
      label: 'Detik',
      value: timeLeft.seconds,
      accent: mode === 'register' ? 'text-[#41CC2B]' : 'text-[#FF6B4A]',
      strip: mode === 'register' ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]',
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border-[3.5px] border-[#161616] poster-gold-halftone text-[#161616] shadow-[6px_6px_0_#161616]">
      {/* Chess-Checkered Mini Top Trim */}
      <div
        className="h-2.5 w-full border-b-[2.5px] border-[#161616] poster-chess-stripe"
        aria-hidden="true"
      />

      <div className="p-4 sm:p-5">
        {/* Top Row: Clock Emblem + Target Date + Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b-2 border-dashed border-[#161616]/25">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#161616] text-[#FFD426] shadow-[2px_2px_0_rgba(22,22,22,0.35)]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-poster text-xs sm:text-sm tracking-wide text-[#161616] leading-tight">
                HITUNG MUNDUR RESMI
              </p>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-[#161616]/80">
                {mode === 'register'
                  ? 'Penutupan: 10 Des 2026 · 23.59 WIB'
                  : 'Hari-H: 12 Des 2026 · 07.30 WIB'}
              </p>
            </div>
          </div>

          {/* Tactile Recessed Mode Switcher */}
          <div
            className="inline-flex items-center rounded-xl border-2 border-[#161616] bg-[#161616] p-1 gap-1 shadow-[2px_2px_0_rgba(255,255,255,0.45)]"
            role="tablist"
            aria-label="Pilih target hitung mundur"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => setMode('register')}
              className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#41CC2B] text-[#161616] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              Tutup Daftar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'match'}
              onClick={() => setMode('match')}
              className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'match'
                  ? 'bg-[#E84118] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              Hari-H Lomba
            </button>
          </div>
        </div>

        {/* Digital Chess-Clock Flip Displays */}
        {timeLeft.isExpired ? (
          <div className="mt-4 rounded-xl border-2 border-[#161616] bg-[#14171F] px-4 py-4 text-center text-white shadow-[3px_3px_0_#161616]">
            <p className="font-poster text-base sm:text-lg text-[#FFD426]">
              {mode === 'register'
                ? 'Pendaftaran Online Telah Ditutup'
                : 'Turnamen Sedang Berlangsung!'}
            </p>
            <p className="mt-1 text-xs font-semibold text-white/80">
              Hubungi panitia di bagian Lokasi &amp; CP untuk info daftar ulang di tempat.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:gap-3 pt-4">
            {segments.map((seg) => (
              <div
                key={seg.label}
                className="overflow-hidden rounded-xl border-[2.5px] border-[#161616] bg-[#14171F] text-center shadow-[3px_3px_0_#161616]"
              >
                {/* Dark Digital Chess-Clock LCD Digit Face */}
                <div className="relative py-2.5 sm:py-3 px-1">
                  {/* Subtle mechanical flip-clock center seam */}
                  <span
                    className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-black/55"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute left-1 top-1/2 h-2 w-1 -translate-y-1/2 rounded-full bg-white/15"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute right-1 top-1/2 h-2 w-1 -translate-y-1/2 rounded-full bg-white/15"
                    aria-hidden="true"
                  />
                  <div
                    className={`relative z-10 font-mono tabular-nums text-2xl sm:text-3xl font-extrabold leading-none tracking-tight ${seg.accent}`}
                  >
                    {String(seg.value).padStart(2, '0')}
                  </div>
                </div>

                {/* Tactile Unit Label Strip */}
                <div
                  className={`border-t-2 border-[#161616] py-1 px-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#161616] ${seg.strip}`}
                >
                  {seg.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
