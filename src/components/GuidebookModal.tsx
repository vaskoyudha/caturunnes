import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  HelpCircle,
  Scale,
  Search,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { GUIDEBOOK_SECTIONS, PRIZE_POOL } from '../data/tournamentData';

interface GuidebookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToRegister: () => void;
}

const TAB_ICONS: Record<string, typeof BookOpen> = {
  'alur-daftar': Compass,
  format: Swords,
  peraturan: Scale,
  hadiah: Trophy,
  faq: HelpCircle,
};

const NUMBER_BADGE_COLORS = [
  'bg-[#FFD426] text-[#161616]',
  'bg-[#41CC2B] text-[#161616]',
  'bg-[#1560DB] text-white',
  'bg-[#E84118] text-white',
];

export function GuidebookModal({
  isOpen,
  onClose,
  onProceedToRegister,
}: GuidebookModalProps) {
  const [activeTab, setActiveTab] = useState<string>(GUIDEBOOK_SECTIONS[0].id);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const matches: { sectionLabel: string; title: string; detail: string }[] = [];
    for (const sec of GUIDEBOOK_SECTIONS) {
      for (const pt of sec.points) {
        if (
          pt.title.toLowerCase().includes(trimmedQuery) ||
          pt.detail.toLowerCase().includes(trimmedQuery) ||
          sec.heading.toLowerCase().includes(trimmedQuery)
        ) {
          matches.push({
            sectionLabel: sec.tabLabel,
            title: pt.title,
            detail: pt.detail,
          });
        }
      }
    }
    return matches;
  }, [trimmedQuery]);

  if (!isOpen) return null;

  const activeSection =
    GUIDEBOOK_SECTIONS.find((s) => s.id === activeTab) ?? GUIDEBOOK_SECTIONS[0];
  const ActiveSectionIcon = TAB_ICONS[activeSection.id] ?? BookOpen;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171F]/80 p-3 sm:p-5 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guidebook-modal-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-[3.5px] border-[#161616] poster-parchment shadow-[10px_10px_0_#161616]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Blueprint Modal Banner */}
        <div className="flex items-center justify-between gap-4 border-b-[3px] border-[#161616] poster-blueprint-blue px-5 py-4 sm:px-6 text-white">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-xl border-[2.5px] border-[#161616] poster-gold-halftone text-[#161616] shadow-[3px_3px_0_#161616]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="guidebook-modal-title"
                className="font-poster poster-item-outline text-lg sm:text-xl tracking-wide text-white truncate"
              >
                Guidebook Kejuaraan Catur UNNES 2026
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-blue-50/95">
                Sistem Swiss 7 Babak · Rapid 15+5 · Standar FIDE / PERCASI
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-3d btn-3d-vermilion flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer"
            aria-label="Tutup guidebook"
          >
            <X className="h-5 w-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Chess-Checkered Divider Strip */}
        <div
          className="h-2.5 w-full shrink-0 border-b-[2.5px] border-[#161616] poster-chess-stripe"
          aria-hidden="true"
        />

        {/* Search & Chapter Tabs Toolbar */}
        <div className="border-b-[2.5px] border-[#161616] bg-[#EAE2CC] px-5 py-4 sm:px-6 space-y-3.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161616]/60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aturan (mis. Swiss, verifikasi, KTM, rating, CSV)..."
              className="w-full rounded-xl border-[2.5px] border-[#161616] bg-white py-2.5 pl-10 pr-10 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/45 shadow-[3px_3px_0_#161616] focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#161616]/60 hover:bg-black/5 hover:text-[#161616] cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!trimmedQuery && (
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Bab buku panduan"
            >
              {GUIDEBOOK_SECTIONS.map((sec) => {
                const isActive = sec.id === activeTab;
                const TabIcon = TAB_ICONS[sec.id] ?? BookOpen;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(sec.id)}
                    className={`poster-btn inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#161616] px-3.5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'poster-gold-halftone text-[#161616] shadow-[3px_3px_0_#161616]'
                        : 'bg-white text-[#161616]/80 hover:bg-[#F4EFE0]'
                    }`}
                  >
                    <TabIcon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#1560DB]' : 'text-[#161616]/60'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{sec.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Rulebook Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {searchResults !== null ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#161616]">
                  Ditemukan <span className="text-[#1560DB]">{searchResults.length}</span> aturan untuk &ldquo;{searchQuery}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-extrabold text-[#E84118] underline underline-offset-2 cursor-pointer"
                >
                  Reset
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="rounded-2xl border-[2.5px] border-dashed border-[#161616]/40 bg-white p-7 text-center">
                  <p className="font-poster text-base text-[#161616]">
                    Tidak ditemukan aturan dengan kata kunci tersebut
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#161616]/70">
                    Coba kata kunci lain seperti &ldquo;Swiss&rdquo;, &ldquo;KTM&rdquo;, &ldquo;hadiah&rdquo;, atau &ldquo;rating&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="btn-3d btn-3d-gold mt-4 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    Tampilkan Semua Bab
                  </button>
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border-[2.5px] border-[#161616] bg-white p-4 shadow-[4px_4px_0_#161616]"
                  >
                    <span className="inline-block rounded-md border-[1.5px] border-[#161616] bg-[#FFD426] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#161616] mb-2">
                      BAB {item.sectionLabel.toUpperCase()}
                    </span>
                    <h3 className="font-poster text-sm sm:text-base text-[#161616]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm font-medium leading-relaxed text-[#161616]/80">
                      {item.detail}
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Chapter Intro Banner Card */}
              <div className="flex items-start gap-3.5 rounded-2xl border-[2.5px] border-[#161616] border-l-[8px] border-l-[#1560DB] bg-white p-4 sm:p-5 shadow-[4px_4px_0_#161616]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#FFD426] text-[#161616] shadow-[2px_2px_0_#161616]">
                  <ActiveSectionIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-poster text-lg sm:text-xl leading-snug text-[#161616]">
                      {activeSection.heading}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm font-medium leading-relaxed text-[#161616]/80">
                    {activeSection.summary}
                  </p>
                </div>
              </div>

              {/* Tactile Numbered Rule Cards */}
              <div className="space-y-3.5">
                {activeSection.points.map((pt, idx) => {
                  const badgeStyle = NUMBER_BADGE_COLORS[idx % NUMBER_BADGE_COLORS.length];
                  return (
                    <div
                      key={pt.title}
                      className="flex items-start gap-3.5 rounded-2xl border-[2.5px] border-[#161616] bg-white p-4 shadow-[4px_4px_0_#161616] transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] font-mono text-xs font-extrabold shadow-[2px_2px_0_#161616] ${badgeStyle}`}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-poster text-sm sm:text-[15px] leading-snug text-[#161616]">
                          {pt.title}
                        </h4>
                        <p className="mt-1 text-xs sm:text-sm font-medium leading-relaxed text-[#161616]/80">
                          {pt.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Prize Pool Breakdown Table inside Hadiah Tab */}
              {activeSection.id === 'hadiah' && (
                <div className="overflow-x-auto rounded-2xl border-[3px] border-[#161616] bg-white shadow-[5px_5px_0_#161616]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b-[2.5px] border-[#161616] poster-gold-halftone text-[#161616]">
                      <tr>
                        <th className="px-4 py-3 font-extrabold">Peringkat</th>
                        <th className="px-4 py-3 font-extrabold">Open Putra</th>
                        <th className="px-4 py-3 font-extrabold">Open Putri</th>
                        <th className="px-4 py-3 font-extrabold">U-16 &amp; U-12</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-2 divide-[#161616]/10 font-mono tabular-nums">
                      {PRIZE_POOL.map((row, idx) => {
                        const rankColor =
                          idx === 0
                            ? 'bg-[#FFD426] text-[#161616]'
                            : idx === 1
                            ? 'bg-[#E5E7EB] text-[#161616]'
                            : idx === 2
                            ? 'bg-[#F59E0B] text-[#161616]'
                            : 'bg-[#1560DB] text-white';
                        return (
                          <tr key={row.rank} className="odd:bg-white even:bg-[#F4EFE0]/65">
                            <td className="px-4 py-3 font-sans font-extrabold text-[#161616]">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] border-[#161616] font-mono text-[11px] font-extrabold ${rankColor}`}
                                >
                                  {idx < 3 ? `#${idx + 1}` : '★'}
                                </span>
                                <span>{row.rank}</span>
                              </span>
                            </td>
                            <td className="px-4 py-3 font-extrabold text-[#161616]">
                              {row.openPutra}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-[#161616]">
                              {row.openPutri}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-[#1560DB]">
                              {row.u16u12}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tactile 3D Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#161616] bg-white px-5 py-4 sm:px-6">
          <p className="text-xs font-semibold text-[#161616]/75">
            Masih ada pertanyaan teknis? Hubungi CP di bagian bawah halaman.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-3d btn-3d-gold rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToRegister();
              }}
              className="btn-3d btn-3d-vermilion inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
