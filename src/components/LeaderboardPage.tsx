import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Info,
  LogIn,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import {
  LeaderboardResponse,
  PublicUser,
  RoundOutcome,
  roleToLabel,
} from '../types/simpel';
import { simpelApi } from '../lib/api';
import { ChampionshipPodiumStage } from './ChampionshipPodiumStage';

interface LeaderboardPageProps {
  initialCategoryId: number;
  currentUser: PublicUser | null;
  onCategoryUrlSync: (categoryId: number) => void;
  onNavigateHome: (sectionHash?: string) => void;
  onOpenPortal: (categoryId?: number) => void;
  onOpenGuidebook: () => void;
}

function formatScore(val: number): string {
  return val.toFixed(1);
}

function formatSb(val: number): string {
  return Number.isInteger(val) ? val.toFixed(1) : val.toFixed(2).replace(/0$/, '');
}

function RoundHistoryStrip({ results }: { results: RoundOutcome[] }) {
  return (
    <div className="inline-flex items-center gap-1" aria-label="Tren hasil 7 babak">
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
            className={`inline-flex h-5 w-5 items-center justify-center rounded-[5px] border-[1.5px] border-[#161616] font-mono text-[10px] font-extrabold leading-none ${cls}`}
          >
            {outcome === 'W' ? 'M' : outcome === 'D' ? 'S' : 'K'}
          </span>
        );
      })}
    </div>
  );
}

export function LeaderboardPage({
  initialCategoryId,
  currentUser,
  onCategoryUrlSync,
  onNavigateHome,
  onOpenPortal,
  onOpenGuidebook,
}: LeaderboardPageProps) {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<number>(initialCategoryId || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setActiveCategoryId(initialCategoryId || 1);
  }, [initialCategoryId]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await simpelApi.getLeaderboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat klasemen kejuaraan.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const handleSelectCategory = (catId: number) => {
    setActiveCategoryId(catId);
    onCategoryUrlSync(catId);
  };

  const activeCategorySummary = useMemo(
    () =>
      data?.categories.find((c) => c.category_id === activeCategoryId) ??
      data?.categories[0] ??
      null,
    [data, activeCategoryId]
  );

  const allCategoryEntries = useMemo(() => {
    if (!data) return [];
    return data.standings[activeCategoryId] ?? [];
  }, [data, activeCategoryId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredEntries = useMemo(() => {
    if (!normalizedQuery) return allCategoryEntries;
    return allCategoryEntries.filter(
      (entry) =>
        entry.participant_name.toLowerCase().includes(normalizedQuery) ||
        entry.institution.toLowerCase().includes(normalizedQuery) ||
        entry.registration_code.toLowerCase().includes(normalizedQuery) ||
        (entry.chess_title && entry.chess_title.toLowerCase().includes(normalizedQuery))
    );
  }, [allCategoryEntries, normalizedQuery]);

  const topThree = allCategoryEntries.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EFE0] text-[#161616]">
      {/* Scroll-Morphing 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto bg-[#F4EFE0]/95 backdrop-blur-sm transition-all duration-300 ease-out ${
            isScrolled
              ? 'translate-y-2.5 w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] max-w-[1160px] h-14 sm:h-[58px] rounded-full border-[3px] border-[#161616] px-5 sm:px-7 shadow-[4px_4px_0_#161616]'
              : 'translate-y-0 w-full max-w-full h-16 rounded-none border-b-[3px] border-x-0 border-t-0 border-[#161616] px-4 sm:px-6 shadow-none'
          }`}
        >
          <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-6">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => onNavigateHome()}
              className="font-poster text-lg sm:text-xl tracking-tight text-[#161616] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1560DB] rounded-full px-1"
            >
              CATUR UNNES
            </button>

            {/* Zone 2: 5 Single-Line Navigation Links with Tactile 3D Hover */}
            <nav
              className="hidden md:flex items-center gap-1.5 lg:gap-2.5 text-sm font-extrabold text-[#161616]/85"
              aria-label="Navigasi utama"
            >
              <button
                type="button"
                onClick={() => onNavigateHome('tentang')}
                className="nav-link-3d nav-link-3d-gold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tentang
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('biaya')}
                className="nav-link-3d nav-link-3d-lime whitespace-nowrap shrink-0 cursor-pointer"
              >
                Biaya &amp; Hadiah
              </button>
              <span
                aria-current="page"
                className="nav-link-3d nav-link-3d-blue nav-link-3d-active whitespace-nowrap shrink-0"
              >
                Leaderboard
              </span>
              <button
                type="button"
                onClick={() => onNavigateHome('timeline')}
                className="nav-link-3d nav-link-3d-vermilion whitespace-nowrap shrink-0 cursor-pointer"
              >
                Timeline
              </button>
              <button
                type="button"
                onClick={onOpenGuidebook}
                className="nav-link-3d nav-link-3d-gold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Guidebook
              </button>
            </nav>

            {/* Zone 3: Primary CTA + Mobile Trigger */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenPortal(activeCategoryId)}
                className={`poster-btn border-[2.5px] border-[#161616] bg-[#E84118] px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[3px_3px_0_#161616] whitespace-nowrap shrink-0 cursor-pointer transition-[border-radius] duration-300 ${
                  isScrolled ? 'rounded-full' : 'rounded-lg'
                }`}
              >
                {currentUser ? `Portal (${roleToLabel(currentUser.role)})` : 'Masuk / Daftar'}
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className={`md:hidden flex h-9 w-9 items-center justify-center border-2 border-[#161616] bg-white text-[#161616] cursor-pointer transition-[border-radius] duration-300 ${
                  isScrolled ? 'rounded-full' : 'rounded-lg'
                }`}
                aria-label={isMobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div
            className={`pointer-events-auto md:hidden bg-[#F4EFE0] px-4 py-3 space-y-1 transition-all duration-300 ${
              isScrolled
                ? 'mx-auto mt-4 w-[calc(100%-1.5rem)] max-w-[1160px] rounded-2xl border-[3px] border-[#161616] shadow-[4px_4px_0_#161616]'
                : 'w-full border-b-[3px] border-[#161616] shadow-[0_4px_0_#161616]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onNavigateHome();
              }}
              className="block w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
            >
              Kembali ke Beranda
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onNavigateHome('biaya');
              }}
              className="block w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
            >
              Biaya &amp; Hadiah
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onNavigateHome('timeline');
              }}
              className="block w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
            >
              Timeline &amp; Jadwal
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenGuidebook();
              }}
              className="block w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-[#1560DB] hover:bg-[#FFD426] cursor-pointer"
            >
              Baca Guidebook &amp; Peraturan
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SCOREBOARD BANNER */}
        <section className="poster-sunburst relative overflow-hidden border-b-[4px] border-[#161616]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-7 pb-10 sm:pt-9 sm:pb-12">
            {/* Top Action Row: 3D Back to Home + Portal CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
              <button
                type="button"
                onClick={() => onNavigateHome()}
                className="btn-3d btn-3d-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </button>

              <p className="font-mono text-xs font-extrabold text-[#FFD426]">
                {data?.last_updated_label ?? 'Babak 7 Final · Sinkron Swiss-Manager'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              {/* Left Title Plaques */}
              <div className="lg:col-span-7 space-y-3">
                <h1 className="flex flex-col items-start gap-2">
                  <span className="inline-block w-fit -rotate-1 rounded-xl border-[3.5px] border-[#161616] bg-[#FFD426] px-4 sm:px-5 py-1.5 shadow-[5px_5px_0_#161616]">
                    <span className="block font-poster text-[clamp(1.35rem,2.8vw,2.25rem)] leading-tight text-[#161616] whitespace-nowrap">
                      KLASEMEN RESMI SWISS
                    </span>
                  </span>
                  <span className="inline-block w-fit rotate-1 rounded-xl border-[3.5px] border-[#161616] bg-[#E84118] px-4 sm:px-5 py-1.5 shadow-[5px_5px_0_#161616]">
                    <span className="block font-poster poster-title-shadow text-[clamp(1.25rem,2.5vw,2.05rem)] leading-tight text-white whitespace-nowrap">
                      KEJUARAAN CATUR UNNES 2026
                    </span>
                  </span>
                </h1>

                <p className="max-w-2xl text-xs sm:text-sm font-semibold leading-relaxed text-white/95 pt-1">
                  Papan skor resmi 7 Babak Rapid 15+5 Sistem Swiss dengan urutan tie-break standar FIDE &amp; PERCASI (Poin, Buchholz, dan Sonneborn-Berger).
                </p>
              </div>

              {/* Right Scoreboard Summary Strip */}
              <div className="lg:col-span-5 grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-xl border-[2.5px] border-[#161616] bg-[#14171F] p-3 text-center shadow-[4px_4px_0_#161616]">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#F4EFE0]/70">
                    Babak
                  </p>
                  <p className="mt-1 font-poster text-lg sm:text-xl tabular-nums text-[#FFD426]">
                    {data ? `${data.current_round}/${data.total_rounds}` : '7/7'}
                  </p>
                </div>
                <div className="rounded-xl border-[2.5px] border-[#161616] bg-[#14171F] p-3 text-center shadow-[4px_4px_0_#161616]">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#F4EFE0]/70">
                    Peserta
                  </p>
                  <p className="mt-1 font-poster text-lg sm:text-xl tabular-nums text-[#41CC2B]">
                    {activeCategorySummary?.total_players ?? 12}
                  </p>
                </div>
                <div className="rounded-xl border-[2.5px] border-[#161616] bg-[#14171F] p-3 text-center shadow-[4px_4px_0_#161616]">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#F4EFE0]/70">
                    Poin Puncak
                  </p>
                  <p className="mt-1 font-poster text-lg sm:text-xl tabular-nums text-white">
                    {activeCategorySummary ? formatScore(activeCategorySummary.leader_points) : '6.5'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Checkered Trim */}
          <div
            className="h-3.5 w-full border-t-[3px] border-[#161616] poster-chess-stripe"
            aria-hidden="true"
          />
        </section>

        {/* PARCHMENT WORKSPACE */}
        <section className="poster-parchment py-8 sm:py-12">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 space-y-8">
            {/* Interactive Toolbar: Category Switcher + Live Player Search */}
            <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-4 sm:p-5 shadow-[6px_6px_0_#161616]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* 4-Category Switcher */}
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Pilih kategori turnamen"
                >
                  {(data?.categories ?? []).map((cat) => {
                    const isSelected = cat.category_id === activeCategoryId;
                    return (
                      <button
                        key={cat.category_id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSelectCategory(cat.category_id)}
                        className={`poster-btn inline-flex items-center gap-2 rounded-xl border-[2.5px] border-[#161616] px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                          isSelected
                            ? 'poster-blueprint-blue text-white shadow-[3px_3px_0_#161616]'
                            : 'bg-[#F4EFE0] text-[#161616] shadow-[2px_2px_0_#161616] hover:bg-[#FFD426]/45'
                        }`}
                      >
                        <span aria-hidden="true" className="text-base leading-none">
                          {cat.chess_piece}
                        </span>
                        <span>{cat.category_name}</span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-[#FFD426]' : 'text-[#161616]/60'
                          }`}
                        >
                          ({cat.total_players})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Player Search Input */}
                <div className="relative w-full lg:w-[360px] shrink-0">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161616]/60"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama peserta, instansi, gelar, kode..."
                    aria-label="Cari peserta di klasemen"
                    className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/70 py-2.5 pl-10 pr-10 text-xs sm:text-sm font-bold text-[#161616] placeholder:font-semibold placeholder:text-[#161616]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Bersihkan pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md border border-[#161616] bg-[#FFD426] text-[#161616] hover:bg-[#FFE46B] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Active Filter Feedback Line */}
              {normalizedQuery && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#161616]/15 pt-3 text-xs font-bold text-[#161616]/80">
                  <span>
                    Menampilkan{' '}
                    <span className="font-mono font-extrabold text-[#1560DB]">
                      {filteredEntries.length}
                    </span>{' '}
                    hasil untuk &ldquo;{searchQuery.trim()}&rdquo; pada kategori{' '}
                    <span className="font-extrabold text-[#161616]">
                      {activeCategorySummary?.category_name}
                    </span>
                    .
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#E84118] underline underline-offset-2 hover:text-[#161616] cursor-pointer"
                  >
                    Tampilkan semua peserta
                  </button>
                </div>
              )}
            </div>

            {/* Loading Skeleton */}
            {loading && (
              <div className="space-y-6" aria-busy="true">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-56 animate-pulse rounded-2xl border-[3px] border-[#161616] bg-white/80 shadow-[6px_6px_0_#161616]"
                    />
                  ))}
                </div>
                <div className="h-96 animate-pulse rounded-2xl border-[3px] border-[#161616] bg-white/80 shadow-[7px_7px_0_#161616]" />
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-8 text-center shadow-[6px_6px_0_#161616]">
                <p className="text-base font-extrabold text-[#E84118]">{error}</p>
                <p className="mt-1 text-xs font-semibold text-[#161616]/70">
                  Periksa koneksi server lalu coba muat ulang klasemen resmi.
                </p>
                <button
                  type="button"
                  onClick={fetchLeaderboard}
                  className="btn-3d btn-3d-gold mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Muat Ulang Data</span>
                </button>
              </div>
            )}

            {/* Main Content */}
            {!loading && !error && data && (
              <>
                {/* Animated 3D Stepped Block Podium Stage (shown when not actively searching) */}
                {!normalizedQuery && topThree.length === 3 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-poster text-lg sm:text-xl text-[#161616]">
                        PODIUM 3 BESAR · {activeCategorySummary?.category_name.toUpperCase()}
                      </h2>
                      <span className="font-mono text-xs font-bold text-[#161616]/70">
                        Zona Medali &amp; Piala Rektor UNNES
                      </span>
                    </div>

                    <ChampionshipPodiumStage
                      entries={topThree}
                      categoryKey={activeCategoryId}
                      variant="full"
                    />
                  </div>
                )}

                {/* Full Swiss Standings Table */}
                <div className="overflow-hidden rounded-2xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#161616] bg-[#14171F] px-5 py-3.5 text-white">
                    <div className="flex items-center gap-2.5">
                      <Trophy className="h-4 w-4 text-[#FFD426] shrink-0" aria-hidden="true" />
                      <h2 className="font-poster text-sm sm:text-base tracking-wide text-white">
                        KLASEMEN LENGKAP · {activeCategorySummary?.category_name.toUpperCase()}
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[#FFD426]">
                      {filteredEntries.length} / {allCategoryEntries.length} Peserta
                    </span>
                  </div>

                  {filteredEntries.length === 0 ? (
                    <div className="px-6 py-14 text-center space-y-3">
                      <p className="font-poster text-lg text-[#161616]">
                        Peserta Tidak Ditemukan
                      </p>
                      <p className="mx-auto max-w-md text-xs sm:text-sm font-semibold text-[#161616]/70">
                        Tidak ada nama peserta, instansi, atau kode registrasi yang cocok dengan &ldquo;
                        {searchQuery.trim()}&rdquo; di kategori {activeCategorySummary?.category_name}.
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="btn-3d btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          <span>Reset Pencarian</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                        <thead className="border-b-[2.5px] border-[#161616] bg-[#F4EFE0] font-mono text-[11px] uppercase text-[#161616]">
                          <tr>
                            <th className="px-4 py-3.5 font-extrabold w-16 text-center">Pos</th>
                            <th className="px-4 py-3.5 font-extrabold">Peserta &amp; Instansi</th>
                            <th className="px-4 py-3.5 font-extrabold text-right">Rating</th>
                            <th className="px-4 py-3.5 font-extrabold text-center">M-S-K</th>
                            <th className="px-4 py-3.5 font-extrabold text-right bg-[#FFD426]/30">
                              Poin
                            </th>
                            <th className="px-4 py-3.5 font-extrabold text-right">BH</th>
                            <th className="px-4 py-3.5 font-extrabold text-right">SB</th>
                            <th className="px-4 py-3.5 font-extrabold text-center">
                              Tren 7 Babak
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-[#161616]/10">
                          {filteredEntries.map((row) => {
                            const leftBorder =
                              row.prize_zone === 'JUARA_1'
                                ? 'border-l-[5px] border-l-[#FFD426]'
                                : row.prize_zone === 'JUARA_2'
                                ? 'border-l-[5px] border-l-[#1560DB]'
                                : row.prize_zone === 'JUARA_3'
                                ? 'border-l-[5px] border-l-[#D97706]'
                                : row.prize_zone === 'HARAPAN'
                                ? 'border-l-[5px] border-l-[#41CC2B]'
                                : 'border-l-[5px] border-l-transparent';

                            const badgeClass =
                              row.rank === 1
                                ? 'bg-[#FFD426] text-[#161616]'
                                : row.rank === 2
                                ? 'bg-[#E5E7EB] text-[#161616]'
                                : row.rank === 3
                                ? 'bg-[#F59E0B] text-[#161616]'
                                : row.prize_zone === 'HARAPAN'
                                ? 'bg-[#41CC2B]/30 text-[#161616]'
                                : 'bg-[#F4EFE0] text-[#161616]';

                            return (
                              <tr
                                key={row.registration_code}
                                className={`odd:bg-white even:bg-[#F4EFE0]/45 hover:bg-[#FFD426]/15 transition-colors ${leftBorder}`}
                              >
                                <td className="px-4 py-3.5 text-center">
                                  <span
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#161616] font-mono text-xs font-extrabold tabular-nums ${badgeClass}`}
                                  >
                                    {row.rank}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {row.chess_title && (
                                      <span className="rounded border border-[#161616] bg-[#1560DB] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                                        {row.chess_title}
                                      </span>
                                    )}
                                    <span className="font-extrabold text-[#161616]">
                                      {row.participant_name}
                                    </span>
                                    {row.prize_zone === 'HARAPAN' && (
                                      <span className="font-mono text-[10px] font-extrabold text-[#1D7510]">
                                        · Harapan
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-[11px] font-semibold text-[#161616]/65">
                                    {row.institution} ·{' '}
                                    <span className="font-mono">{row.registration_code}</span>
                                  </p>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                                  {row.chess_rating ? (
                                    <div>
                                      <span className="font-extrabold text-[#161616]">
                                        {row.chess_rating}
                                      </span>
                                      <span className="ml-1 text-[10px] font-bold text-[#161616]/55">
                                        {row.rating_source}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-xs font-semibold text-[#161616]/45">
                                      Unrated
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-center font-mono text-xs font-bold tabular-nums text-[#161616]/80">
                                  {row.wins}-{row.draws}-{row.losses}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-sm sm:text-base font-extrabold tabular-nums text-[#1560DB] bg-[#FFD426]/15">
                                  {formatScore(row.points)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-[#161616]">
                                  {formatScore(row.buchholz)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-[#161616]/85">
                                  {formatSb(row.sonneborn_berger)}
                                </td>
                                <td className="px-4 py-3.5 text-center">
                                  <RoundHistoryStrip results={row.round_results} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Tie-Break & Legend Footer Strip */}
                  <div className="border-t-[2.5px] border-[#161616] bg-[#EAE2CC] px-5 py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#161616]">
                      <div className="flex items-start sm:items-center gap-2">
                        <Info className="h-4 w-4 shrink-0 text-[#1560DB] mt-0.5 sm:mt-0" aria-hidden="true" />
                        <span>
                          Urutan Tie-Break Sistem Swiss:{' '}
                          <span className="font-mono font-extrabold">
                            1. Poin · 2. Buchholz (BH) · 3. Sonneborn-Berger (SB) · 4. Rating
                          </span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-[3px] border border-[#161616] bg-[#41CC2B]" />
                          <span>M = Menang (1)</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-[3px] border border-[#161616] bg-[#FFD426]" />
                          <span>S = Remis (0.5)</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-[3px] border border-[#161616] bg-[#E84118]" />
                          <span>K = Kalah (0)</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-[#161616]/75">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FFD426] border border-[#161616]" />
                        Juara 1
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1560DB] border border-[#161616]" />
                        Juara 2
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#D97706] border border-[#161616]" />
                        Juara 3
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#41CC2B] border border-[#161616]" />
                        Juara Harapan (#4–#5)
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      {/* Consistent Dark Neo-Brutalist Chess Poster Footer */}
      <footer className="relative bg-[#14171F] text-[#F4EFE0]">
        <div
          className="h-4 w-full border-t-[4px] border-b-[3px] border-[#161616] poster-chess-stripe"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="inline-block -rotate-2 rounded-xl border-[2.5px] border-[#161616] bg-[#FFD426] px-3.5 py-1.5 font-poster text-base tracking-tight text-[#161616] shadow-[4px_4px_0_#E84118]">
                  CATUR UNNES
                </span>
                <span className="font-mono text-xs font-extrabold text-[#41CC2B]">
                  KLASEMEN RESMI 2026
                </span>
              </div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#F4EFE0]/70">
                <MapPin className="h-3.5 w-3.5 text-[#FFD426]" aria-hidden="true" />
                <span>Auditorium Prof. Wuryanto UNNES · Standar PERCASI &amp; Swiss-Manager</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateHome()}
                className="btn-3d btn-3d-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPortal(activeCategoryId)}
                className="btn-3d btn-3d-vermilion inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Portal Lomba</span>
              </button>
              <button
                type="button"
                onClick={onOpenGuidebook}
                className="btn-3d btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Guidebook</span>
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="btn-3d btn-3d-lime inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                aria-label="Kembali ke atas"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ke Atas</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
