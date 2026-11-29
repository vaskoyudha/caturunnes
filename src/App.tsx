/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  Copy,
  LogIn,
  MapPin,
  Menu,
  Share2,
  Ticket,
  X,
} from 'lucide-react';
import {
  BENEFITS_LEFT,
  BENEFITS_RIGHT,
  CONTACT_PERSONS,
  PRIZE_POOL,
  PolaroidPhoto,
  TOURNAMENT_IMAGES,
  formatRupiah,
} from './data/tournamentData';
import {
  CategoryWithQuota,
  Competition,
  PublicUser,
  roleToLabel,
} from './types/simpel';
import { simpelApi } from './lib/api';
import {
  ChessClockProp,
  ChessMascotKnight,
  HeroFloatingChessPieces,
  PolaroidCard,
  StylizedQrMatrix,
} from './components/ChessIllustrations';
import { CountdownTimer } from './components/CountdownTimer';
import { GuidebookModal } from './components/GuidebookModal';
import { LeaderboardPage } from './components/LeaderboardPage';
import { LeaderboardPreviewSection } from './components/LeaderboardPreviewSection';
import { TimelineSection } from './components/TimelineSection';
import { WelcomeProjectModal } from './components/WelcomeProjectModal';
import { PortalWorkspace } from './components/portal/PortalWorkspace';

const WELCOME_SEEN_KEY = 'simpel_unnes_intro_seen_v2';

type AppRouteMode = 'landing' | 'leaderboard' | 'portal';

function readRouteFromLocation(): { mode: AppRouteMode; categoryId: number | null } {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const rawCat = Number(params.get('category'));
  const categoryId = Number.isInteger(rawCat) && rawCat >= 1 && rawCat <= 4 ? rawCat : null;

  if (pathname === '/leaderboard') {
    return { mode: 'leaderboard', categoryId };
  }
  if (pathname === '/portal') {
    return { mode: 'portal', categoryId };
  }
  return { mode: 'landing', categoryId };
}

const LOKASI_LETTERS = ['L', 'O', 'K', 'A', 'S', 'I'];

const FALLBACK_CATEGORIES: CategoryWithQuota[] = [
  {
    category_id: 1,
    competition_id: 1,
    category_name: 'Open Putra',
    registration_fee: 75000,
    quota: 64,
    registered_count: 5,
    remaining_quota: 59,
    eligibility_hint:
      'Mahasiswa aktif & pelajar putra tingkat nasional (unggah KTM / Identitas).',
  },
  {
    category_id: 2,
    competition_id: 1,
    category_name: 'Open Putri',
    registration_fee: 75000,
    quota: 32,
    registered_count: 5,
    remaining_quota: 27,
    eligibility_hint:
      'Mahasiswa aktif & pelajar putri tingkat nasional (unggah KTM / Identitas).',
  },
  {
    category_id: 3,
    competition_id: 1,
    category_name: 'U-16',
    registration_fee: 50000,
    quota: 32,
    registered_count: 3,
    remaining_quota: 29,
    eligibility_hint:
      'Pelajar usia maksimal 16 tahun (unggah Kartu Pelajar / KIA / Akta).',
  },
  {
    category_id: 4,
    competition_id: 1,
    category_name: 'U-12',
    registration_fee: 50000,
    quota: 32,
    registered_count: 3,
    remaining_quota: 29,
    eligibility_hint:
      'Pelajar usia maksimal 12 tahun (unggah Kartu Pelajar / KIA).',
  },
];

export default function App() {
  const initialRoute = useMemo(() => readRouteFromLocation(), []);

  // SPA view: Vibrant Poster Landing Page, Dedicated /leaderboard, OR Full 6-Module SIMPEL Portal
  const [appMode, setAppMode] = useState<AppRouteMode>(initialRoute.mode);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);

  // Live relational data from Express server
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [categories, setCategories] = useState<CategoryWithQuota[]>(FALLBACK_CATEGORIES);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    initialRoute.categoryId ?? 1
  );

  // Modals & UI feedback
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState<boolean>(() => {
    // The intro card belongs to the landing page only; the portal and
    // leaderboard routes must never be covered by it.
    if (initialRoute.mode !== 'landing') return false;
    try {
      return window.localStorage.getItem(WELCOME_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isGuidebookOpen, setIsGuidebookOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<PolaroidPhoto | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const closeWelcomeModal = useCallback(() => {
    setIsWelcomeModalOpen(false);
    try {
      window.localStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const res = await simpelApi.getCompetitions();
      if (res.competitions.length > 0) setCompetitions(res.competitions);
      if (res.categories.length > 0) setCategories(res.categories);
    } catch {
      // Retain fallback categories if server is restarting
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxPhoto]);

  useEffect(() => {
    const handlePopState = () => {
      const next = readRouteFromLocation();
      setAppMode(next.mode);
      if (next.categoryId) setSelectedCategoryId(next.categoryId);
      setIsMobileMenuOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const activeCategory = useMemo(
    () =>
      categories.find((c) => c.category_id === selectedCategoryId) ??
      categories[0],
    [categories, selectedCategoryId]
  );

  const openPortal = (categoryId?: number) => {
    if (categoryId) setSelectedCategoryId(categoryId);
    setIsMobileMenuOpen(false);
    setAppMode('portal');
    window.history.pushState(null, '', '/portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLeaderboard = (categoryId?: number) => {
    const targetCat = categoryId ?? selectedCategoryId;
    if (categoryId) setSelectedCategoryId(categoryId);
    setIsMobileMenuOpen(false);
    setAppMode('leaderboard');
    window.history.pushState(null, '', `/leaderboard?category=${targetCat}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = (sectionHash?: string) => {
    setIsMobileMenuOpen(false);
    setAppMode('landing');
    refreshPublicData();
    const targetUrl = sectionHash ? `/#${sectionHash}` : '/';
    window.history.pushState(null, '', targetUrl);
    if (sectionHash) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const syncLeaderboardCategoryUrl = useCallback((categoryId: number) => {
    setSelectedCategoryId(categoryId);
    if (window.location.pathname.replace(/\/+$/, '') === '/leaderboard') {
      window.history.replaceState(null, '', `/leaderboard?category=${categoryId}`);
    }
  }, []);

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} (${value}) disalin ke papan klip.`);
    } catch {
      showToast(`${label}: ${value}`);
    }
  };

  const handleSharePage = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Tautan Kejuaraan Catur UNNES 2026 berhasil disalin.');
    } catch {
      showToast('Salin tautan dari bilah alamat peramban untuk berbagi.');
    }
  };

  const toastNode = toastMessage ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border-[2.5px] border-[#161616] bg-[#FFD426] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#161616] shadow-[4px_4px_0_#161616] print:hidden"
    >
      <span>{toastMessage}</span>
      <button
        type="button"
        onClick={() => setToastMessage(null)}
        className="shrink-0 rounded p-0.5 hover:bg-black/10 cursor-pointer"
        aria-label="Tutup notifikasi"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  const welcomeModalNode = (
    <WelcomeProjectModal
      isOpen={isWelcomeModalOpen}
      onClose={closeWelcomeModal}
    />
  );

  // Render Full SIMPEL CATUR UNNES 6-Module Portal
  if (appMode === 'portal') {
    return (
      <>
        <PortalWorkspace
          user={currentUser}
          competitions={competitions}
          categories={categories}
          initialCategoryId={selectedCategoryId}
          onUserChange={setCurrentUser}
          onRefreshPublicData={refreshPublicData}
          onBackToLanding={() => navigateHome()}
          onNotify={showToast}
        />
        {toastNode}
      </>
    );
  }

  // Render Dedicated /leaderboard Route Page
  if (appMode === 'leaderboard') {
    return (
      <>
        <LeaderboardPage
          initialCategoryId={selectedCategoryId}
          currentUser={currentUser}
          onCategoryUrlSync={syncLeaderboardCategoryUrl}
          onNavigateHome={navigateHome}
          onOpenPortal={openPortal}
          onOpenGuidebook={() => setIsGuidebookOpen(true)}
        />
        <GuidebookModal
          isOpen={isGuidebookOpen}
          onClose={() => setIsGuidebookOpen(false)}
          onProceedToRegister={() => openPortal()}
        />
        {toastNode}
      </>
    );
  }

  const filledPct = activeCategory
    ? Math.min(
        100,
        Math.round((activeCategory.registered_count / activeCategory.quota) * 100)
      )
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EFE0] text-[#161616]">
      {/* Morphing 3-Zone Top Navigation Bar: Full-width at top -> Floating Pill on scroll */}
      <header className="sticky top-0 z-40 h-16 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto bg-[#F4EFE0]/95 backdrop-blur-sm transition-all duration-300 ease-out ${
            isScrolled
              ? 'translate-y-2.5 w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] max-w-[1160px] h-14 sm:h-[58px] rounded-full border-[3px] border-[#161616] px-5 sm:px-7 shadow-[4px_4px_0_#161616]'
              : 'translate-y-0 w-full max-w-full h-16 rounded-none border-b-[3px] border-x-0 border-t-0 border-[#161616] px-4 sm:px-6 shadow-none'
          }`}
        >
          <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-6">
            {/* Zone 1: Single-line Brand Wordmark */}
            <a
              href="#tentang"
              className="font-poster text-lg sm:text-xl tracking-tight text-[#161616] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1560DB] rounded-full px-1"
            >
              CATUR UNNES
            </a>

            {/* Zone 2: 5 Clean Single-Line Navigation Links with Tactile 3D Hover */}
            <nav
              className="hidden md:flex items-center gap-1.5 lg:gap-2.5 text-sm font-extrabold text-[#161616]/85"
              aria-label="Navigasi utama"
            >
              <a
                href="#tentang"
                className="nav-link-3d nav-link-3d-gold whitespace-nowrap shrink-0"
              >
                Tentang
              </a>
              <a
                href="#biaya"
                className="nav-link-3d nav-link-3d-lime whitespace-nowrap shrink-0"
              >
                Biaya &amp; Hadiah
              </a>
              <a
                href={`/leaderboard?category=${selectedCategoryId}`}
                onClick={(e) => {
                  e.preventDefault();
                  openLeaderboard(selectedCategoryId);
                }}
                className="nav-link-3d nav-link-3d-blue whitespace-nowrap shrink-0"
              >
                Leaderboard
              </a>
              <a
                href="#timeline"
                className="nav-link-3d nav-link-3d-vermilion whitespace-nowrap shrink-0"
              >
                Timeline
              </a>
              <button
                type="button"
                onClick={() => setIsGuidebookOpen(true)}
                className="nav-link-3d nav-link-3d-gold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Guidebook
              </button>
            </nav>

            {/* Zone 3: 1 Primary CTA Button + Mobile Drawer Trigger */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openPortal()}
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

        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div
            className={`pointer-events-auto md:hidden bg-[#F4EFE0] px-4 py-3 space-y-1 transition-all duration-300 ${
              isScrolled
                ? 'mx-auto mt-4 w-[calc(100%-1.5rem)] max-w-[1160px] rounded-2xl border-[3px] border-[#161616] shadow-[4px_4px_0_#161616]'
                : 'w-full border-b-[3px] border-[#161616] shadow-[0_4px_0_#161616]'
            }`}
          >
            <a
              href="#tentang"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426]"
            >
              Tentang Kejuaraan
            </a>
            <a
              href="#biaya"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426]"
            >
              Biaya &amp; Hadiah
            </a>
            <a
              href={`/leaderboard?category=${selectedCategoryId}`}
              onClick={(e) => {
                e.preventDefault();
                openLeaderboard(selectedCategoryId);
              }}
              className="block rounded-xl px-3 py-2 text-sm font-extrabold text-[#1560DB] hover:bg-[#FFD426]"
            >
              Leaderboard Klasemen Swiss
            </a>
            <a
              href="#timeline"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426]"
            >
              Timeline &amp; Jadwal
            </a>
            <a
              href="#lokasi"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-bold text-[#161616] hover:bg-[#FFD426]"
            >
              Lokasi &amp; Kontak
            </a>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsGuidebookOpen(true);
              }}
              className="block w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-[#1560DB] hover:bg-[#FFD426] cursor-pointer"
            >
              Baca Guidebook &amp; Peraturan
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* SECTION 1: HERO POSTER BANNER (Electric Royal Blue Sunburst) */}
        <section
          id="tentang"
          className="poster-sunburst relative overflow-hidden border-b-[4px] border-[#161616]"
        >
          {/* Top Yellow Architectural Header Strip mirroring the reference poster */}
          <div className="relative z-20 border-b-[3px] border-[#161616] bg-[#FFD426] py-2 px-4">
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs font-extrabold text-[#161616]">
              <span>UKM Catur Universitas Negeri Semarang</span>
              <span aria-hidden="true">·</span>
              <span>Sistem Informasi Manajemen Pendaftaran &amp; Monitoring</span>
              <span aria-hidden="true">·</span>
              <span>Terintegrasi Swiss-Manager</span>
            </div>
          </div>

          {/* Floating Illustrated Chess King, Pawns, Knight & Rook Layer */}
          <HeroFloatingChessPieces />

          <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* Left Column: Tilted Poster Title Plaque + Countdown + Primary Actions */}
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  {/* Green Ribbon Header */}
                  <div className="inline-block -rotate-1 rounded-xl border-[3px] border-[#161616] bg-[#41CC2B] px-4 py-1.5 shadow-[4px_4px_0_#161616]">
                    <span className="font-poster text-sm sm:text-base tracking-wide text-[#161616]">
                      UKM CATUR UNNES 2026
                    </span>
                  </div>

                  {/* Bold Tilted Vermilion 3D Headline Plaques (snug fit, zero dead space) */}
                  <h1 className="flex flex-col items-start gap-2 pt-1">
                    <span className="inline-block w-fit -rotate-2 rounded-xl border-[3.5px] border-[#161616] bg-[#E84118] px-4 sm:px-5 py-2 shadow-[6px_6px_0_#161616]">
                      <span className="block font-poster poster-title-shadow text-[clamp(1.45rem,3.1vw,2.65rem)] leading-[1.04] tracking-tight text-white whitespace-nowrap">
                        KEJUARAAN CATUR
                      </span>
                    </span>
                    <span className="inline-block w-fit rotate-1 rounded-xl border-[3.5px] border-[#161616] bg-[#E84118] px-4 sm:px-5 py-2 shadow-[6px_6px_0_#161616]">
                      <span className="block font-poster poster-title-shadow text-[clamp(1.7rem,3.4vw,2.9rem)] leading-[1.04] tracking-tight text-[#FFD426] whitespace-nowrap">
                        UNNES 2026
                      </span>
                    </span>
                  </h1>

                  {/* Lime Sub-banner */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="inline-block -rotate-1 rounded-lg border-[2.5px] border-[#161616] bg-[#41CC2B] px-3.5 py-1 shadow-[3px_3px_0_#161616]">
                      <span className="font-extrabold text-xs sm:text-sm text-[#161616]">
                        Open Putra · Open Putri · U-16 · U-12
                      </span>
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-white/95">
                      Sabtu, 12 Desember 2026 · Semarang
                    </span>
                  </div>
                </div>

                <p className="max-w-xl text-sm sm:text-base font-medium leading-relaxed text-white/95">
                  Daftar lomba, unggah dokumen identitas dan bukti transfer, pantau status verifikasi Kestari &amp; Bendahara secara real-time, hingga ekspor daftar final Swiss-Manager dalam satu portal resmi UKM Catur UNNES.
                </p>

                {/* Live Countdown Plaque */}
                <CountdownTimer />

                {/* Primary & Secondary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openPortal()}
                    className="poster-btn inline-flex items-center gap-2 rounded-xl border-[3px] border-[#161616] bg-[#E84118] px-6 py-3 text-sm sm:text-base font-extrabold text-white shadow-[5px_5px_0_#161616] whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {currentUser ? 'Buka Portal Lomba' : 'Daftar / Masuk Lomba'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsGuidebookOpen(true)}
                    className="poster-btn inline-flex items-center gap-2 rounded-xl border-[3px] border-[#161616] bg-white px-5 py-3 text-sm sm:text-base font-extrabold text-[#161616] shadow-[5px_5px_0_#161616] whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Baca Guidebook</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Custom Chess Mascot + 3 Pinned Polaroid Collage */}
              <div className="lg:col-span-6 relative">
                <div className="flex items-end justify-between gap-2 mb-3">
                  <ChessMascotKnight className="w-32 sm:w-40 h-auto -mb-6 -ml-2 relative z-20 drop-shadow-[4px_4px_0_rgba(22,22,22,0.5)]" />
                  <div className="rounded-lg border-[2.5px] border-[#161616] bg-[#FFD426] px-3.5 py-1.5 shadow-[3px_3px_0_#161616] rotate-1">
                    <p className="font-mono text-xs font-extrabold text-[#161616]">
                      OPEN REGISTRATION · UNNES 2026
                    </p>
                  </div>
                </div>

                {/* 3-Photo Pinned Polaroid Grid */}
                <div className="grid grid-cols-12 gap-3 sm:gap-4 items-start">
                  <div className="col-span-7">
                    <PolaroidCard
                      photo={TOURNAMENT_IMAGES[0]}
                      onSelect={setLightboxPhoto}
                    />
                  </div>
                  <div className="col-span-5 pt-4 sm:pt-6">
                    <PolaroidCard
                      photo={TOURNAMENT_IMAGES[1]}
                      onSelect={setLightboxPhoto}
                    />
                  </div>
                  <div className="col-span-8 col-start-3 -mt-3 sm:-mt-5">
                    <PolaroidCard
                      photo={TOURNAMENT_IMAGES[2]}
                      onSelect={setLightboxPhoto}
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <div className="inline-flex items-center gap-2 border-[2.5px] border-[#161616] bg-[#FFD426] px-3.5 py-1 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616]">
                    <span>UKM CATUR UNNES 2026</span>
                    <span aria-hidden="true">·</span>
                    <span>KLIK FOTO UNTUK PERBESAR</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WARM PARCHMENT POSTER BODY */}
        <div className="poster-parchment">
          {/* SECTION 2: BIAYA PENDAFTARAN & 4 KATEGORI RESMI (Comic Poster Board + Perforated Ticket Card) */}
          <section
            id="biaya"
            className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12"
          >
            {/* Top Poster Header Strip: Split Capsule Badge + Lime Period Pill */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex overflow-hidden rounded-full border-[3.5px] border-[#161616] shadow-[5px_5px_0_#161616]">
                  <span className="bg-[#41CC2B] px-5 sm:px-6 py-2 font-poster text-base sm:text-xl text-[#161616]">
                    BIAYA
                  </span>
                  <span className="border-l-[3px] border-[#161616] poster-coral-halftone px-5 sm:px-6 py-2 font-poster poster-item-outline text-base sm:text-xl text-white">
                    PENDAFTARAN
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center gap-2.5 rounded-full border-[3px] border-[#161616] bg-[#41CC2B] px-4 sm:px-5 py-2 shadow-[4px_4px_0_#161616]">
                <Calendar className="h-4 w-4 text-[#161616] shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#161616]/80">
                  Periode:
                </span>
                <span className="font-mono text-xs sm:text-sm font-extrabold text-[#161616]">
                  22 Nov – 10 Des 2026
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Panel: Comic Category Drafting Board (2x2 Chess Category Tiles + Live Quota) */}
              <div className="lg:col-span-7 flex flex-col justify-between overflow-hidden rounded-2xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
                {/* Azure Blueprint Top Header Bar */}
                <div className="border-b-[3px] border-[#161616] poster-blueprint-blue px-5 py-4 sm:px-6 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-poster poster-item-outline text-lg sm:text-xl tracking-wide text-white">
                        Pilih Kategori Pertandingan
                      </h2>
                      <p className="mt-0.5 text-xs font-semibold text-blue-50/95">
                        4 kategori resmi Kejuaraan Catur UNNES 2026 · Kuota real-time dari server
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-1 font-mono text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                      160 KURSI TOTAL
                    </span>
                  </div>
                </div>

                {/* Inner Body */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 space-y-5">
                  {/* 2x2 Interactive Chess Category Tiles */}
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    role="tablist"
                    aria-label="Pilih kategori Kejuaraan Catur UNNES"
                  >
                    {categories.map((cat, idx) => {
                      const isSelected = cat.category_id === activeCategory?.category_id;
                      const chessIcons = ['♔', '♕', '♖', '♘'];
                      const pieceIcon = chessIcons[idx % chessIcons.length];
                      const catFilledPct = Math.min(
                        100,
                        Math.round((cat.registered_count / cat.quota) * 100)
                      );
                      return (
                        <button
                          key={cat.category_id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setSelectedCategoryId(cat.category_id)}
                          className={`poster-btn relative flex flex-col justify-between rounded-xl border-[2.5px] border-[#161616] p-3.5 text-left cursor-pointer ${
                            isSelected
                              ? 'poster-blueprint-blue text-white shadow-[4px_4px_0_#161616]'
                              : 'bg-[#F4EFE0] text-[#161616] shadow-[2px_2px_0_#161616] hover:bg-[#EAE2CC]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] text-lg font-bold shadow-[2px_2px_0_#161616] ${
                                  isSelected
                                    ? 'bg-[#FFD426] text-[#161616]'
                                    : 'bg-white text-[#1560DB]'
                                }`}
                                aria-hidden="true"
                              >
                                {pieceIcon}
                              </span>
                              <div>
                                <p
                                  className={`font-poster text-sm sm:text-base leading-tight ${
                                    isSelected ? 'poster-item-outline text-white' : 'text-[#161616]'
                                  }`}
                                >
                                  {cat.category_name}
                                </p>
                                <p
                                  className={`mt-0.5 font-mono text-[11px] font-bold ${
                                    isSelected ? 'text-blue-100' : 'text-[#161616]/65'
                                  }`}
                                >
                                  Sisa {cat.remaining_quota}/{cat.quota} kursi
                                </p>
                              </div>
                            </div>

                            {isSelected && (
                              <span className="rounded-md border-[1.5px] border-[#161616] bg-[#41CC2B] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#161616]">
                                AKTIF
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-current/15">
                            <span
                              className={`font-mono text-sm font-extrabold ${
                                isSelected ? 'text-[#FFD426]' : 'text-[#E84118]'
                              }`}
                            >
                              {formatRupiah(cat.registration_fee)}
                            </span>
                            <div className="h-2 w-16 overflow-hidden rounded-full border border-[#161616] bg-white/80">
                              <div
                                className={`h-full ${isSelected ? 'bg-[#FFD426]' : 'bg-[#41CC2B]'}`}
                                style={{ width: `${Math.max(8, catFilledPct)}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Category Details & Highlights Inset Card */}
                  {activeCategory && (
                    <div className="rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/85 p-4 space-y-4">
                      <ul className="space-y-2 text-xs sm:text-sm font-semibold text-[#161616]">
                        <li className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#161616] bg-[#41CC2B] text-[#161616]">
                            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                          </span>
                          <span>{activeCategory.eligibility_hint}</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#161616] bg-[#41CC2B] text-[#161616]">
                            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                          </span>
                          <span>
                            7 Babak Rapid 15+5 Sistem Swiss · Validasi anti-duplikasi otomatis
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#161616] bg-[#41CC2B] text-[#161616]">
                            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                          </span>
                          <span>
                            Termasuk Kit Peserta, E-Sertifikat resmi UKM Catur UNNES, &amp; konsumsi Hari-H
                          </span>
                        </li>
                      </ul>

                      {/* Live Quota Progress Bar */}
                      <div className="pt-3 border-t-2 border-dashed border-[#161616]/20">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#161616] mb-1.5">
                          <span className="inline-flex items-center gap-2">
                            <span>Kuota Real-Time ({activeCategory.category_name})</span>
                            <span className="rounded border border-[#161616] bg-[#FFD426] px-1.5 py-0.5 font-mono text-[10px]">
                              {filledPct}% terisi
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-[#1560DB]">
                            Tersisa {activeCategory.remaining_quota} dari {activeCategory.quota} kursi
                          </span>
                        </div>
                        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#161616] bg-white p-0.5">
                          <div
                            className="h-full rounded-full bg-[#41CC2B] transition-all duration-300"
                            style={{ width: `${Math.max(6, filledPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Panel: Iconic Tournament Entry Ticket Card (Gold Halftone + Coral Price Capsule) */}
              {activeCategory && (
                <div className="lg:col-span-5 flex flex-col justify-between overflow-hidden rounded-2xl border-[3.5px] border-[#161616] poster-gold-halftone shadow-[7px_7px_0_#161616]">
                  {/* Chess-Checkered Poster Top Trim */}
                  <div
                    className="h-3 w-full border-b-[3px] border-[#161616] poster-chess-stripe"
                    aria-hidden="true"
                  />

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    {/* Top Ticket Header & Coral Price Plaque */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-white px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                          <Ticket className="h-3.5 w-3.5 text-[#E84118]" aria-hidden="true" />
                          <span>TIKET PESERTA</span>
                        </span>
                        <span className="rounded-lg border-2 border-[#161616] bg-[#161616] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#FFD426]">
                          UNNES 2026
                        </span>
                      </div>

                      {/* Overlapping Tilted Yellow Ribbon Header */}
                      <div className="relative z-10 flex justify-center -mb-3.5">
                        <div className="-rotate-2 rounded-full border-[2.5px] border-[#161616] bg-[#FFD426] px-5 py-1 shadow-[3px_3px_0_#161616]">
                          <span className="font-poster text-xs sm:text-sm tracking-wide text-[#161616]">
                            ★ HARGA PENDAFTARAN ★
                          </span>
                        </div>
                      </div>

                      {/* Vibrant Coral-Red Halftone Price Capsule */}
                      <div className="relative rounded-2xl border-[3px] border-[#161616] poster-coral-halftone p-2 shadow-[5px_5px_0_#161616]">
                        <div className="relative rounded-xl border-2 border-[#161616]/45 bg-[#8E1C1C]/15 px-4 pt-6 pb-5 text-center text-white">
                          <span
                            className="absolute top-2 left-2 h-2 w-2 rounded-full border border-[#161616] bg-[#FFD426]"
                            aria-hidden="true"
                          />
                          <span
                            className="absolute top-2 right-2 h-2 w-2 rounded-full border border-[#161616] bg-[#FFD426]"
                            aria-hidden="true"
                          />
                          <span
                            className="absolute bottom-2 left-2 h-2 w-2 rounded-full border border-[#161616] bg-[#FFD426]"
                            aria-hidden="true"
                          />
                          <span
                            className="absolute bottom-2 right-2 h-2 w-2 rounded-full border border-[#161616] bg-[#FFD426]"
                            aria-hidden="true"
                          />

                          <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-yellow-200">
                            Kategori {activeCategory.category_name}
                          </p>
                          <div className="mt-2 flex items-baseline justify-center gap-1">
                            <span className="font-poster poster-title-shadow tabular-nums text-3xl sm:text-[2.55rem] leading-none tracking-tight text-white">
                              {formatRupiah(activeCategory.registration_fee)}
                            </span>
                            <span className="font-mono text-sm sm:text-base font-extrabold text-[#FFD426]">
                              /peserta
                            </span>
                          </div>
                          <div className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-[#161616] bg-white px-3 py-0.5 font-mono text-[11px] font-extrabold text-[#161616]">
                            <span>Terisi {activeCategory.registered_count}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#1560DB]">
                              Sisa {activeCategory.remaining_quota} kursi
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Perforated Ticket Divider with Side Punch Cutouts */}
                    <div className="relative my-5 flex items-center" aria-hidden="true">
                      <span className="-ml-8 h-6 w-6 rounded-full border-[3px] border-[#161616] bg-[#F4EFE0]" />
                      <div className="mx-2 flex-1 border-t-[2.5px] border-dashed border-[#161616]/50" />
                      <span className="-mr-8 h-6 w-6 rounded-full border-[3px] border-[#161616] bg-[#F4EFE0]" />
                    </div>

                    {/* Mini Receipt Specs + Bold CTA */}
                    <div className="space-y-4">
                      <div className="rounded-xl border-2 border-[#161616] bg-white/95 p-3.5 text-xs space-y-2 shadow-[3px_3px_0_#161616]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#161616]/70">Verifikasi Berkas</span>
                          <span className="font-extrabold text-[#161616]">Kestari &amp; Bendahara</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[#161616]/10 pt-2">
                          <span className="font-bold text-[#161616]/70">Pengisian Nominal</span>
                          <span className="font-extrabold text-[#1560DB]">Otomatis di Sistem</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[#161616]/10 pt-2">
                          <span className="font-bold text-[#161616]/70">Sistem Pairing</span>
                          <span className="font-extrabold text-[#161616]">Swiss-Manager (7 Babak)</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openPortal(activeCategory.category_id)}
                        className="poster-btn flex w-full items-center justify-center gap-2 rounded-xl border-[3px] border-[#161616] bg-[#E84118] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-[5px_5px_0_#161616] cursor-pointer"
                      >
                        <span>Daftar Kategori {activeCategory.category_name}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 3: BENEFIT PESERTA & TOTAL HADIAH (Split Azure Comic Blueprint Panels + Prize Stage) */}
          <section
            id="benefit"
            className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8 sm:py-12"
          >
            <div className="relative">
              {/* Overlapping Yellow Pill Ribbon Header mirroring reference poster */}
              <div className="relative z-20 flex justify-center -mb-6">
                <div className="relative inline-flex items-center gap-3 rounded-full border-[3.5px] border-[#161616] poster-gold-halftone px-6 sm:px-10 py-2.5 shadow-[5px_5px_0_#161616]">
                  <span
                    className="h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-white shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="font-poster poster-item-outline text-lg sm:text-2xl tracking-wide text-white">
                    Benefit Peserta &amp; Hadiah
                  </h2>
                  <span
                    className="h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-white shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Dual Split Azure Blueprint Comic Boards (Matching Reference 2-Panel Layout) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
                {/* LEFT BLUEPRINT PANEL: 01 - 04 */}
                <div className="rounded-2xl border-[3.5px] border-[#161616] poster-blueprint-blue p-2.5 sm:p-3 shadow-[7px_7px_0_#161616]">
                  <div className="relative h-full rounded-xl border-[2.5px] border-[#161616]/55 bg-[#0C368A]/20 px-4 pt-9 pb-5 sm:px-6 sm:pt-10 sm:pb-6">
                    {/* Corner technical bolts */}
                    <span
                      className="absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />

                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="inline-block -rotate-1 rounded-lg border-2 border-[#161616] bg-[#41CC2B] px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616] shadow-[2px_2px_0_#161616]">
                        Format &amp; Benefit Utama
                      </span>
                      <span className="font-mono text-[11px] font-bold text-white/80">
                        01 — 04
                      </span>
                    </div>

                    <div className="space-y-3">
                      {BENEFITS_LEFT.map((item, idx) => (
                        <div
                          key={item.title}
                          className="flex items-start gap-3.5 rounded-xl border-2 border-[#161616]/55 bg-[#0B2F78]/45 px-3.5 py-3 shadow-[3px_3px_0_rgba(22,22,22,0.4)] transition-transform duration-150 hover:-translate-y-0.5"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] bg-[#FFD426] font-mono text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-poster poster-item-outline text-sm sm:text-[15px] leading-snug tracking-wide text-white">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs sm:text-[13px] font-medium leading-relaxed text-blue-50/95">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT BLUEPRINT PANEL: 05 - 08 */}
                <div className="rounded-2xl border-[3.5px] border-[#161616] poster-blueprint-blue p-2.5 sm:p-3 shadow-[7px_7px_0_#161616]">
                  <div className="relative h-full rounded-xl border-[2.5px] border-[#161616]/55 bg-[#0C368A]/20 px-4 pt-9 pb-5 sm:px-6 sm:pt-10 sm:pb-6">
                    {/* Corner technical bolts */}
                    <span
                      className="absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />

                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="inline-block rotate-1 rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616] shadow-[2px_2px_0_#161616]">
                        Fasilitas &amp; Sistem Lomba
                      </span>
                      <span className="font-mono text-[11px] font-bold text-white/80">
                        05 — 08
                      </span>
                    </div>

                    <div className="space-y-3">
                      {BENEFITS_RIGHT.map((item, idx) => (
                        <div
                          key={item.title}
                          className="flex items-start gap-3.5 rounded-xl border-2 border-[#161616]/55 bg-[#0B2F78]/45 px-3.5 py-3 shadow-[3px_3px_0_rgba(22,22,22,0.4)] transition-transform duration-150 hover:-translate-y-0.5"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] bg-[#41CC2B] font-mono text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                            0{idx + 5}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-poster poster-item-outline text-sm sm:text-[15px] leading-snug tracking-wide text-white">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs sm:text-[13px] font-medium leading-relaxed text-blue-50/95">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* PRIZE POOL STAGE & CHESS CLOCK SPOTLIGHT CARD */}
              <div className="mt-7 overflow-hidden rounded-2xl border-[3.5px] border-[#161616] bg-[#EAE2CC] shadow-[7px_7px_0_#161616]">
                {/* Chess-checkered poster divider strip */}
                <div
                  className="h-3.5 w-full border-b-[3px] border-[#161616] poster-chess-stripe"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-7 items-stretch">
                  {/* Left: Prize Breakdown Table */}
                  <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-block -rotate-1 rounded-xl border-[2.5px] border-[#161616] bg-[#E84118] px-4 py-1.5 font-poster text-sm sm:text-base text-white shadow-[3px_3px_0_#161616]">
                          TOTAL HADIAH RP 15.000.000
                        </span>
                        <span className="rounded-lg border-2 border-[#161616] bg-white px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#161616]">
                          + PIALA &amp; MEDALI UNNES
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#161616]/75">
                        Open Putra · Open Putri · U-16 &amp; U-12
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border-[3px] border-[#161616] bg-white text-[#161616] shadow-[4px_4px_0_#161616]">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="border-b-[2.5px] border-[#161616] poster-gold-halftone">
                          <tr>
                            <th className="px-4 py-3 font-extrabold text-[#161616]">Peringkat</th>
                            <th className="px-4 py-3 font-extrabold text-[#161616]">Open Putra</th>
                            <th className="px-4 py-3 font-extrabold text-[#161616]">Open Putri</th>
                            <th className="px-4 py-3 font-extrabold text-[#161616]">U-16 &amp; U-12</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-[#161616]/10 font-mono tabular-nums">
                          {PRIZE_POOL.map((row, idx) => {
                            const rankBadgeColor =
                              idx === 0
                                ? 'bg-[#FFD426] text-[#161616]'
                                : idx === 1
                                ? 'bg-[#E5E7EB] text-[#161616]'
                                : idx === 2
                                ? 'bg-[#F59E0B] text-[#161616]'
                                : 'bg-[#1560DB] text-white';
                            return (
                              <tr
                                key={row.rank}
                                className="odd:bg-white even:bg-[#F4EFE0]/65 transition-colors hover:bg-[#FFD426]/20"
                              >
                                <td className="px-4 py-3 font-sans font-extrabold text-[#161616]">
                                  <span className="inline-flex items-center gap-2">
                                    <span
                                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] border-[#161616] font-mono text-[11px] font-extrabold ${rankBadgeColor}`}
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
                  </div>

                  {/* Right: Gold Halftone Chess Clock & Match Specs Spotlight Card */}
                  <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border-[3px] border-[#161616] poster-gold-halftone p-5 text-center shadow-[5px_5px_0_#161616]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border-2 border-[#161616] bg-[#161616] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                        Standar PERCASI
                      </span>
                      <span className="rounded-md border-2 border-[#161616] bg-[#41CC2B] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#161616]">
                        SWISS 7 BABAK
                      </span>
                    </div>

                    <div className="my-4 flex flex-col items-center justify-center">
                      <ChessClockProp className="w-44 sm:w-48 h-auto -rotate-2 drop-shadow-[5px_5px_0_rgba(22,22,22,0.45)]" />
                      <p className="mt-2 font-poster text-sm text-[#161616]">
                        JAM DIGITAL RAPID 15+5
                      </p>
                      <p className="text-xs font-bold text-[#161616]/80">
                        Tersedia di seluruh 160 papan pertandingan
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t-2 border-[#161616]/20">
                      <div className="rounded-lg border-2 border-[#161616] bg-white px-2 py-1.5 shadow-[2px_2px_0_#161616]">
                        <p className="font-poster text-xs text-[#1560DB]">15+5</p>
                        <p className="text-[10px] font-bold text-[#161616]/75">Menit/Detik</p>
                      </div>
                      <div className="rounded-lg border-2 border-[#161616] bg-white px-2 py-1.5 shadow-[2px_2px_0_#161616]">
                        <p className="font-poster text-xs text-[#E84118]">7 RND</p>
                        <p className="text-[10px] font-bold text-[#161616]/75">Swiss Mgr</p>
                      </div>
                      <div className="rounded-lg border-2 border-[#161616] bg-white px-2 py-1.5 shadow-[2px_2px_0_#161616]">
                        <p className="font-poster text-xs text-[#161616]">160</p>
                        <p className="text-[10px] font-bold text-[#161616]/75">Kursi Total</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3.5: LIVE SWISS LEADERBOARD PREVIEW (Top 3 Podium + Top 5 Compact Table) */}
          <LeaderboardPreviewSection
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            onOpenFullLeaderboard={(catId) => openLeaderboard(catId)}
          />

          {/* SECTION 4: TIMELINE, PUSAT PORTAL SIMPEL & LOKASI (3-Column Poster Triptych) */}
          <section
            id="timeline"
            className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-16 sm:pt-10 sm:pb-20"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* COLUMN 1: ARROW-FLOW TIMELINE & RUNDOWN */}
              <div className="lg:col-span-4">
                <TimelineSection />
              </div>

              {/* COLUMN 2: AKSES PORTAL SIMPEL & GUIDEBOOK (Vermilion Centerpiece Board) */}
              <div className="lg:col-span-4">
                <div className="relative z-10 mx-4 -mb-4 -rotate-1 rounded-xl border-[3px] border-[#161616] bg-[#FFD426] px-4 py-2 text-center shadow-[4px_4px_0_#161616]">
                  <h2 className="font-poster text-sm sm:text-base text-[#161616] leading-tight">
                    PORTAL LOMBA &amp; INFO
                  </h2>
                </div>

                <div className="rounded-2xl border-[3.5px] border-[#161616] bg-[#E84118] px-4 pt-9 pb-5 text-white shadow-[6px_6px_0_#161616]">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col items-center rounded-xl border-[2.5px] border-[#161616] bg-white p-3 text-center text-[#161616]">
                      <div className="w-full max-w-[116px] aspect-square">
                        <StylizedQrMatrix variant="register" className="w-full h-full" />
                      </div>
                      <p className="mt-2 font-poster text-xs text-[#161616]">
                        PORTAL LOMBA
                      </p>
                      <button
                        type="button"
                        onClick={() => openPortal()}
                        className="poster-btn mt-2 w-full rounded-lg border-2 border-[#161616] bg-[#41CC2B] px-2.5 py-2 text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616] whitespace-nowrap cursor-pointer"
                      >
                        Masuk / Daftar
                      </button>
                    </div>

                    <div className="flex flex-col items-center rounded-xl border-[2.5px] border-[#161616] bg-white p-3 text-center text-[#161616]">
                      <div className="w-full max-w-[116px] aspect-square">
                        <StylizedQrMatrix variant="guidebook" className="w-full h-full" />
                      </div>
                      <p className="mt-2 font-poster text-xs text-[#161616]">
                        GUIDEBOOK
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsGuidebookOpen(true)}
                        className="poster-btn mt-2 w-full rounded-lg border-2 border-[#161616] bg-[#FFD426] px-2.5 py-2 text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616] whitespace-nowrap cursor-pointer"
                      >
                        Baca Aturan
                      </button>
                    </div>
                  </div>

                  {/* Role Access Directory Summary */}
                  <div className="mt-4 rounded-xl border-2 border-[#161616] bg-white/95 p-3 text-xs text-[#161616]">
                    <p className="font-extrabold text-[#1560DB]">
                      Akses 5 Peran Sistem:
                    </p>
                    <p className="mt-1 font-medium leading-relaxed text-[#161616]/80">
                      Peserta · Kestari (Verifikasi Adm.) · Bendahara (Verifikasi Bayar) · Ketua Pelaksana (Dashboard MIS) · Tim Pertandingan (Ekspor CSV Swiss-Manager).
                    </p>
                  </div>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={handleSharePage}
                      className="poster-btn flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#161616] bg-[#161616] px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin Tautan Info Lomba</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* COLUMN 3: L O K A S I & CONTACT PERSON */}
              <div id="lokasi" className="lg:col-span-4 space-y-4">
                <div className="flex items-center justify-center lg:justify-start gap-1.5" aria-label="Lokasi">
                  {LOKASI_LETTERS.map((letter) => (
                    <span
                      key={letter}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border-[2.5px] border-[#161616] bg-[#E45858] font-poster text-lg text-white shadow-[3px_3px_0_#161616]"
                    >
                      {letter}
                    </span>
                  ))}
                </div>

                <div className="rounded-2xl border-[3px] border-[#161616] bg-[#FFD426] p-4 shadow-[5px_5px_0_#161616]">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] bg-[#161616] text-[#FFD426]">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-poster text-base leading-snug text-[#161616]">
                        AUDITORIUM PROF. WURYANTO UNNES
                      </h3>
                      <p className="mt-0.5 text-xs font-bold text-[#161616]/85">
                        Kampus Sekaran, Gunungpati, Kota Semarang, Jawa Tengah
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-[#161616]/75">
                        Ruang ber-AC · Kapasitas 160 papan resmi · Akses mudah untuk rombongan sekolah &amp; kampus
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border-[3px] border-[#161616] bg-[#41CC2B] px-4 py-3 text-center shadow-[4px_4px_0_#161616]">
                  <p className="font-extrabold text-sm text-[#161616]">
                    Open Putra · Open Putri · U-16 · U-12
                  </p>
                  <p className="text-xs font-bold text-[#161616]/85">
                    Penyelenggara: UKM Catur Universitas Negeri Semarang
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleCopyText('@ukmcatur.unnes', 'Akun Instagram')}
                    className="poster-btn flex flex-col justify-between rounded-xl border-[2.5px] border-[#161616] bg-[#41CC2B] p-3.5 text-left text-[#161616] shadow-[3px_3px_0_#161616] cursor-pointer"
                  >
                    <span className="text-[11px] font-extrabold tracking-wide opacity-80">
                      INSTAGRAM RESMI
                    </span>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-poster text-sm truncate">@ukmcatur.unnes</span>
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <span className="mt-1 text-[11px] font-semibold opacity-75">
                      Klik untuk salin handle
                    </span>
                  </button>

                  <div className="rounded-xl border-[2.5px] border-[#161616] bg-[#FFD426] p-3.5 text-[#161616] shadow-[3px_3px_0_#161616]">
                    <span className="block text-[11px] font-extrabold tracking-wide opacity-80">
                      CONTACT PERSON (CP)
                    </span>
                    <div className="mt-1.5 space-y-1.5">
                      {CONTACT_PERSONS.map((cp) => (
                        <button
                          key={cp.phone}
                          type="button"
                          onClick={() => handleCopyText(cp.phone, cp.name)}
                          className="flex w-full items-center justify-between gap-1.5 rounded-md bg-white/75 px-2 py-1 text-left text-xs font-bold text-[#161616] hover:bg-white transition-colors cursor-pointer"
                        >
                          <span className="truncate">{cp.name.split(' ')[0]}</span>
                          <span className="font-mono text-[11px] shrink-0">{cp.phone}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Elevated Neo-Brutalist Chess Poster Footer */}
      <footer className="relative bg-[#14171F] text-[#F4EFE0]">
        {/* Chess-Checkered Poster Top Divider Strip */}
        <div
          className="h-4 w-full border-t-[4px] border-b-[3px] border-[#161616] poster-chess-stripe"
          aria-hidden="true"
        />

        {/* Subtle Architectural Drafting Grid Overlay */}
        <div className="bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:40px_40px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-10 pb-8 space-y-10">
            {/* Top Footer Callout Banner */}
            <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#FFD426] poster-blueprint-blue p-6 sm:p-7 shadow-[6px_6px_0_#FFD426]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#FFD426]">
                    Sabtu, 12 Desember 2026 · Semarang
                  </p>
                  <h2 className="font-poster poster-item-outline text-xl sm:text-2xl leading-snug text-white">
                    Siap Menguji Strategi di Kejuaraan Catur UNNES 2026?
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-blue-50/90 max-w-2xl">
                    Amankan kursi pada kategori Open Putra, Open Putri, U-16, atau U-12 sebelum batas akhir pendaftaran 10 Desember 2026.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => openPortal()}
                    className="btn-3d btn-3d-vermilion inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    <span>Daftar Sekarang</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGuidebookOpen(true)}
                    className="btn-3d btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Guidebook</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Structured 3-Column Footer Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              {/* Column 1: Brand & Venue */}
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="inline-block -rotate-2 rounded-xl border-[2.5px] border-[#161616] bg-[#FFD426] px-3.5 py-1.5 font-poster text-lg tracking-tight text-[#161616] shadow-[4px_4px_0_#E84118]">
                    CATUR UNNES
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#41CC2B]">
                    EDISI 2026
                  </span>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[#F4EFE0]/75 max-w-md">
                  Turnamen Catur Rapid 7 Babak Sistem Swiss resmi diselenggarakan oleh Unit Kegiatan Mahasiswa (UKM) Catur Universitas Negeri Semarang dengan portal pendaftaran dan monitoring terpadu.
                </p>

                <div className="inline-flex items-start gap-2.5 rounded-xl border-2 border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#F4EFE0]/85">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#FFD426]" aria-hidden="true" />
                  <span>
                    <strong className="text-white">Auditorium Prof. Wuryanto UNNES</strong>
                    <br />
                    Kampus Sekaran, Gunungpati, Kota Semarang
                  </span>
                </div>
              </div>

              {/* Column 2: Quick Navigation */}
              <div className="md:col-span-3 space-y-3">
                <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#FFD426]">
                  Navigasi Lomba
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-[#F4EFE0]/80">
                  <li>
                    <a
                      href="#tentang"
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#41CC2B]" aria-hidden="true">▸</span>
                      <span>Tentang Kejuaraan</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#biaya"
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#41CC2B]" aria-hidden="true">▸</span>
                      <span>Biaya &amp; Kategori</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#benefit"
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#41CC2B]" aria-hidden="true">▸</span>
                      <span>Benefit &amp; Hadiah</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href={`/leaderboard?category=${selectedCategoryId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        openLeaderboard(selectedCategoryId);
                      }}
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#FFD426]" aria-hidden="true">▸</span>
                      <span>Klasemen / Leaderboard</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#timeline"
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#41CC2B]" aria-hidden="true">▸</span>
                      <span>Timeline &amp; Rundown</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#lokasi"
                      className="inline-flex items-center gap-2 hover:text-[#FFD426] transition-colors"
                    >
                      <span className="text-[#41CC2B]" aria-hidden="true">▸</span>
                      <span>Lokasi &amp; Kontak</span>
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setIsWelcomeModalOpen(true)}
                      className="inline-flex items-center gap-2 text-left hover:text-[#FFD426] transition-colors cursor-pointer"
                    >
                      <span className="text-[#FFD426]" aria-hidden="true">▸</span>
                      <span>Info Kelompok 7</span>
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 3: Official Contacts & Portal */}
              <div className="md:col-span-4 space-y-3">
                <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#41CC2B]">
                  Kontak Panitia &amp; Sosial
                </h3>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText('@ukmcatur.unnes', 'Instagram Resmi')}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-white/15 bg-white/5 px-3.5 py-2.5 text-left text-xs hover:border-[#41CC2B] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#41CC2B]">
                        Instagram Resmi
                      </p>
                      <p className="font-poster text-sm text-white">@ukmcatur.unnes</p>
                    </div>
                    <Copy className="h-4 w-4 text-[#F4EFE0]/70 shrink-0" aria-hidden="true" />
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CONTACT_PERSONS.map((cp) => (
                      <button
                        key={cp.phone}
                        type="button"
                        onClick={() => handleCopyText(cp.phone, cp.name)}
                        className="rounded-xl border-2 border-white/15 bg-white/5 px-3 py-2 text-left hover:border-[#FFD426] hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-extrabold text-[#FFD426] truncate">
                          {cp.name.split(' ')[0]}
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-white/90">
                          {cp.phone}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Legal & Back-to-Top Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t-2 border-white/10 pt-6">
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold text-[#F4EFE0]/75">
                  © 2026 UKM Catur Universitas Negeri Semarang.
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#F4EFE0]/45">
                  Standar Pertandingan PERCASI · Terintegrasi Swiss-Manager
                </p>
              </div>

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="btn-3d btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161616]/85 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.caption}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl border-[3px] border-[#161616] bg-white p-3 sm:p-4 shadow-[8px_8px_0_#FFD426]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3">
              <div>
                <p className="font-mono text-xs font-extrabold text-[#1560DB]">
                  {lightboxPhoto.yearTag}
                </p>
                <p className="text-sm font-extrabold text-[#161616]">
                  {lightboxPhoto.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="poster-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] bg-[#FFD426] text-[#161616] cursor-pointer"
                aria-label="Tutup pratinjau foto"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border-2 border-[#161616] bg-[#0D47B0]">
              <img
                src={lightboxPhoto.src}
                alt={lightboxPhoto.alt}
                referrerPolicy="no-referrer"
                className="w-full h-auto max-h-[70vh] object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* Interactive Guidebook Modal */}
      <GuidebookModal
        isOpen={isGuidebookOpen}
        onClose={() => setIsGuidebookOpen(false)}
        onProceedToRegister={() => openPortal()}
      />

      {welcomeModalNode}
      {toastNode}
    </div>
  );
}
