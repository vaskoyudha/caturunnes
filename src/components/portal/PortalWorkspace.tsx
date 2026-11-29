import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  CategoryWithQuota,
  Competition,
  PublicUser,
  RegistrationDetail,
  roleToLabel,
} from '../../types/simpel';
import { setAuthToken, simpelApi } from '../../lib/api';
import { AuthView } from './AuthView';
import { RegistrationWizardView } from './RegistrationWizardView';
import { ParticipantStatusView } from './ParticipantStatusView';
import { VerificationQueueView } from './VerificationQueueView';
import { ChairmanDashboardView } from './ChairmanDashboardView';
import { ReportsExportView } from './ReportsExportView';
import { AdminWinnerManagerView } from './AdminWinnerManagerView';

interface PortalWorkspaceProps {
  user: PublicUser | null;
  competitions: Competition[];
  categories: CategoryWithQuota[];
  initialCategoryId?: number | null;
  onUserChange: (user: PublicUser | null) => void;
  onRefreshPublicData: () => Promise<void>;
  onBackToLanding: () => void;
  onNotify: (message: string) => void;
}

type PortalTab =
  | 'register-wizard'
  | 'my-status'
  | 'verification'
  | 'winners'
  | 'dashboard'
  | 'reports';

function defaultTabForRole(role: PublicUser['role']): PortalTab {
  switch (role) {
    case 'PESERTA':
      return 'register-wizard';
    case 'ADMIN':
    case 'KESTARI':
    case 'BENDAHARA':
      return 'verification';
    case 'KETUA_PELAKSANA':
      return 'dashboard';
    case 'TIM_PERTANDINGAN':
      return 'reports';
  }
}

interface StaffNavItem {
  id: PortalTab;
  label: string;
  shortDesc: string;
  icon: typeof ShieldCheck;
}

function getStaffNavItems(role: PublicUser['role']): StaffNavItem[] {
  if (role === 'ADMIN') {
    return [
      {
        id: 'verification',
        label: 'Verifikasi KTP & Bayar',
        shortDesc: 'Antrean split-screen peserta',
        icon: ShieldCheck,
      },
      {
        id: 'winners',
        label: 'Kelola Pemenang',
        shortDesc: 'Podium & klasemen Swiss',
        icon: Trophy,
      },
      {
        id: 'dashboard',
        label: 'Ringkasan MIS',
        shortDesc: 'KPI & grafik pendaftaran',
        icon: LayoutDashboard,
      },
      {
        id: 'reports',
        label: 'Laporan & CSV',
        shortDesc: 'Rekap peserta & pembayaran',
        icon: FileSpreadsheet,
      },
    ];
  }
  if (role === 'KESTARI') {
    return [
      {
        id: 'verification',
        label: 'Antrean Verifikasi',
        shortDesc: 'Periksa berkas KTP / KTM',
        icon: ShieldCheck,
      },
      {
        id: 'reports',
        label: 'Rekap Peserta & CSV',
        shortDesc: 'Ekspor daftar peserta',
        icon: FileSpreadsheet,
      },
    ];
  }
  if (role === 'BENDAHARA') {
    return [
      {
        id: 'verification',
        label: 'Verifikasi Pembayaran',
        shortDesc: 'Cek bukti QRIS & transfer',
        icon: ShieldCheck,
      },
      {
        id: 'reports',
        label: 'Rekap Pembayaran',
        shortDesc: 'Ringkasan penerimaan sah',
        icon: FileSpreadsheet,
      },
    ];
  }
  if (role === 'KETUA_PELAKSANA') {
    return [
      {
        id: 'dashboard',
        label: 'Dashboard MIS',
        shortDesc: 'Monitoring real-time',
        icon: LayoutDashboard,
      },
      {
        id: 'reports',
        label: 'Laporan & CSV',
        shortDesc: 'Rekap peserta & kas',
        icon: FileSpreadsheet,
      },
    ];
  }
  return [
    {
      id: 'reports',
      label: 'Ekspor Swiss-Manager',
      shortDesc: 'Daftar final terverifikasi',
      icon: FileSpreadsheet,
    },
  ];
}

export function PortalWorkspace({
  user,
  competitions,
  categories,
  initialCategoryId,
  onUserChange,
  onRefreshPublicData,
  onBackToLanding,
  onNotify,
}: PortalWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<PortalTab>(
    user ? defaultTabForRole(user.role) : 'register-wizard'
  );
  const [myRegistrations, setMyRegistrations] = useState<RegistrationDetail[]>([]);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isStaffRole = Boolean(user && user.role !== 'PESERTA');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const loadMyRegistrations = useCallback(async () => {
    if (!user || user.role !== 'PESERTA') return;
    try {
      const res = await simpelApi.getMyRegistrations();
      setMyRegistrations(res.registrations);
    } catch {
      // Ignore transient error
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setActiveTab(defaultTabForRole(user.role));
    setMobileSidebarOpen(false);
    if (user.role === 'PESERTA') {
      loadMyRegistrations();
    }
  }, [user, loadMyRegistrations]);

  const handleLogout = async () => {
    try {
      await simpelApi.logout();
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    onUserChange(null);
    setMyRegistrations([]);
    setMobileSidebarOpen(false);
    onNotify('Anda telah keluar dari portal UKM Catur UNNES.');
  };

  // =========================================================================
  // ADMIN & COMMITTEE SHELL: Full-Width Left Sidebar + Top Breadcrumb Bar
  // =========================================================================
  if (isStaffRole && user) {
    const staffNavItems = getStaffNavItems(user.role);
    const activeNavObj =
      staffNavItems.find((item) => item.id === activeTab) ?? staffNavItems[0];
    const initials = user.full_name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    const sidebarContent = (
      <div className="flex h-full flex-col justify-between poster-blueprint-blue text-white">
        {/* Top Brand + Nav */}
        <div className="flex flex-col min-h-0">
          <div className="px-5 py-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToLanding}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#FFD426] text-lg font-extrabold text-[#161616] shadow-[2px_2px_0_#161616] group-hover:-translate-y-0.5 transition-transform">
                ♔
              </span>
              <div className="min-w-0">
                <p className="font-poster text-base leading-none text-white tracking-tight">
                  CATUR UNNES
                </p>
                <p className="mt-1 font-mono text-[10px] font-bold text-[#FFD426] truncate">
                  Panel Panitia · 2026
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden rounded-lg border-2 border-[#161616] bg-white p-1.5 text-[#161616] cursor-pointer"
              aria-label="Tutup navigasi"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className="h-2.5 w-full border-y-2 border-[#161616] poster-chess-stripe shrink-0"
            aria-hidden="true"
          />

          <div className="px-3.5 pt-4 pb-2">
            <p className="px-2 font-mono text-[10px] font-extrabold uppercase tracking-wider text-blue-200/90">
              Menu Operasional
            </p>
          </div>

          <nav
            className="flex-1 overflow-y-auto px-3.5 space-y-2 pb-4"
            aria-label="Navigasi dashboard panitia"
          >
            {staffNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'poster-gold-halftone border-2 border-[#161616] text-[#161616] shadow-[3px_3px_0_#161616]'
                      : 'border-2 border-transparent text-white/90 hover:bg-white/12 hover:border-white/25'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${
                      isActive
                        ? 'border-[#161616] bg-white text-[#1560DB]'
                        : 'border-white/25 bg-black/15 text-[#FFD426]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold leading-tight truncate">
                      {item.label}
                    </p>
                    <p
                      className={`mt-0.5 text-[10px] font-semibold truncate ${
                        isActive ? 'text-[#161616]/75' : 'text-blue-100/80'
                      }`}
                    >
                      {item.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Actions */}
        <div className="border-t-2 border-[#161616] bg-[#0F48B0]/85 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#161616] bg-[#F4EFE0] px-3 py-2 text-[#161616] shadow-[2px_2px_0_#161616]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] bg-[#FFD426] font-mono text-xs font-extrabold text-[#161616]">
              {initials || 'AD'}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-tight truncate">
                {user.full_name}
              </p>
              <p className="font-mono text-[10px] font-bold text-[#1560DB] truncate">
                {roleToLabel(user.role)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onBackToLanding}
              className="btn-3d btn-3d-gold inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-extrabold text-[#161616] whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-3d btn-3d-vermilion inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    );

    return (
      <div className="min-h-screen flex poster-parchment text-[#161616] relative">
        {/* Desktop Persistent Left Sidebar (260px) */}
        <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen border-r-[3px] border-[#161616] z-30 print:hidden">
          {sidebarContent}
        </aside>

        {/* Mobile / Tablet Slide-Over Sidebar Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
            <div
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-[272px] max-w-[85vw] h-full border-r-[3px] border-[#161616] shadow-[8px_0_0_rgba(22,22,22,0.35)]">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Right Full-Width Content Column */}
        <div className="flex-1 min-w-0 flex flex-col min-h-screen">
          {/* Compact Single-Row Top Context Header */}
          <header className="sticky top-0 z-20 h-14 border-b-[2.5px] border-[#161616] bg-[#F4EFE0]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] bg-[#FFD426] text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer"
                aria-label="Buka menu panitia"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                <span className="hidden sm:inline font-bold text-[#161616]/55 whitespace-nowrap">
                  Portal Panitia
                </span>
                <span className="hidden sm:inline text-[#161616]/35" aria-hidden="true">
                  /
                </span>
                <span className="font-poster text-sm sm:text-base text-[#161616] truncate">
                  {activeNavObj?.label ?? 'Dashboard'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-[#161616]/75 shrink-0">
              <span className="hidden md:inline whitespace-nowrap">
                Kejuaraan Catur UNNES 2026
              </span>
              <span className="hidden md:inline text-[#161616]/35" aria-hidden="true">
                ·
              </span>
              <span className="font-extrabold text-[#1560DB] whitespace-nowrap">
                {roleToLabel(user.role)}
              </span>
            </div>
          </header>

          {/* Spacious Full-Width Workspace Viewport */}
          <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
            {user.role === 'ADMIN' ? (
              activeTab === 'verification' ? (
                <VerificationQueueView
                  user={user}
                  categories={categories}
                  onNotify={onNotify}
                />
              ) : activeTab === 'winners' ? (
                <AdminWinnerManagerView
                  categories={categories}
                  onNotify={onNotify}
                />
              ) : activeTab === 'dashboard' ? (
                <ChairmanDashboardView onNotify={onNotify} />
              ) : (
                <ReportsExportView
                  user={user}
                  categories={categories}
                  onNotify={onNotify}
                />
              )
            ) : user.role === 'KESTARI' || user.role === 'BENDAHARA' ? (
              activeTab === 'verification' ? (
                <VerificationQueueView
                  user={user}
                  categories={categories}
                  onNotify={onNotify}
                />
              ) : (
                <ReportsExportView
                  user={user}
                  categories={categories}
                  onNotify={onNotify}
                />
              )
            ) : user.role === 'KETUA_PELAKSANA' ? (
              activeTab === 'dashboard' ? (
                <ChairmanDashboardView onNotify={onNotify} />
              ) : (
                <ReportsExportView
                  user={user}
                  categories={categories}
                  onNotify={onNotify}
                />
              )
            ) : (
              <ReportsExportView
                user={user}
                categories={categories}
                onNotify={onNotify}
              />
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTH & PARTICIPANT PORTAL SHELL (UNCHANGED)
  // =========================================================================
  const participantNavItems: { id: PortalTab; label: string }[] = user
    ? [
        { id: 'register-wizard', label: 'Formulir Pendaftaran' },
        { id: 'my-status', label: `Status Pendaftaran (${myRegistrations.length})` },
      ]
    : [];

  return (
    <div className="min-h-screen flex flex-col poster-parchment text-[#161616] relative">
      {/* Subtle atmospheric radial color glow behind parchment drafting grid */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 14%, rgba(21, 96, 219, 0.11) 0%, transparent 42%), radial-gradient(circle at 88% 18%, rgba(255, 212, 38, 0.16) 0%, transparent 38%), radial-gradient(circle at 50% 92%, rgba(65, 204, 43, 0.08) 0%, transparent 45%)',
        }}
        aria-hidden="true"
      />

      {/* Morphing Portal Top Bar: Full-width at top -> Floating Pill on scroll */}
      <header className="sticky top-0 z-40 pointer-events-none print:hidden">
        <div
          className={`pointer-events-auto mx-auto bg-[#F4EFE0]/95 backdrop-blur-md transition-all duration-300 ease-out ${
            isScrolled
              ? 'translate-y-2.5 w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] max-w-[1160px] h-14 sm:h-[60px] rounded-full border-[3px] border-[#161616] px-5 sm:px-7 shadow-[5px_5px_0_#161616]'
              : 'translate-y-0 w-full max-w-full h-16 rounded-none border-b-[3px] border-x-0 border-t-0 border-[#161616] px-4 sm:px-6 shadow-none'
          }`}
        >
          <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-6">
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onBackToLanding}
                aria-label="Kembali ke Beranda"
                className={`btn-3d btn-3d-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-[border-radius] duration-300 ${
                  isScrolled ? 'rounded-full' : 'rounded-xl'
                }`}
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span className="hidden sm:inline">Back</span>
              </button>

              <button
                type="button"
                onClick={onBackToLanding}
                className="font-poster text-base sm:text-lg tracking-tight text-[#161616] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1560DB] transition-colors"
              >
                CATUR UNNES
              </button>
            </div>

            {user && (
              <nav
                className="hidden md:flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#161616]/85"
                aria-label="Navigasi modul portal"
              >
                {participantNavItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`nav-link-3d nav-link-3d-blue whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive ? 'nav-link-3d-active' : ''
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            )}

            <div className="flex items-center gap-3 shrink-0">
              {user ? (
                <>
                  <span className="hidden sm:inline text-xs font-extrabold text-[#161616]/80 whitespace-nowrap">
                    {user.full_name.split(' ')[0]} · {roleToLabel(user.role)}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={`btn-3d btn-3d-vermilion inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-[border-radius] duration-300 ${
                      isScrolled ? 'rounded-full' : 'rounded-xl'
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className={`btn-3d btn-3d-vermilion inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-[border-radius] duration-300 ${
                    isScrolled ? 'rounded-full' : 'rounded-xl'
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                  <span>Kembali ke Beranda</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Crisp Checkered Chess Trim visible when docked at top */}
        {!isScrolled && (
          <div
            className="h-2.5 w-full border-b-[2.5px] border-[#161616] poster-chess-stripe-blue"
            aria-hidden="true"
          />
        )}

        {/* Mobile Role Nav Strip */}
        {user && participantNavItems.length > 1 && (
          <div
            className={`pointer-events-auto md:hidden bg-[#EAE2CC] px-3 py-2 flex items-center gap-2 overflow-x-auto transition-all duration-300 ${
              isScrolled
                ? 'mx-auto mt-4 w-[calc(100%-1.5rem)] max-w-[1160px] rounded-2xl border-2 border-[#161616] shadow-[3px_3px_0_#161616]'
                : 'w-full border-b-2 border-[#161616]/25'
            }`}
          >
            {participantNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`rounded-full border-2 border-[#161616] px-3 py-1 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id ? 'bg-[#FFD426] text-[#161616]' : 'bg-white text-[#161616]/75'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 py-8">
        {!user ? (
          <AuthView
            onAuthenticated={(loggedInUser) => onUserChange(loggedInUser)}
            onNotify={onNotify}
          />
        ) : activeTab === 'register-wizard' ? (
          <RegistrationWizardView
            user={user}
            competitions={competitions}
            categories={categories}
            initialCategoryId={initialCategoryId}
            onSuccess={async () => {
              await Promise.all([loadMyRegistrations(), onRefreshPublicData()]);
              setActiveTab('my-status');
            }}
            onNotify={onNotify}
          />
        ) : (
          <ParticipantStatusView
            registrations={myRegistrations}
            onRefresh={loadMyRegistrations}
            onGoToRegister={() => setActiveTab('register-wizard')}
            onNotify={onNotify}
          />
        )}
      </main>
    </div>
  );
}
