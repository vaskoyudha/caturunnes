import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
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
    onNotify('Anda telah keluar dari portal UKM Catur UNNES.');
  };

  // Build strict role-based navigation links
  const roleNavItems: { id: PortalTab; label: string }[] = user
    ? user.role === 'PESERTA'
      ? [
          { id: 'register-wizard', label: 'Formulir Pendaftaran' },
          { id: 'my-status', label: `Status Pendaftaran (${myRegistrations.length})` },
        ]
      : user.role === 'ADMIN'
      ? [
          { id: 'verification', label: 'Verifikasi KTP & Bayar' },
          { id: 'winners', label: 'Kelola Pemenang' },
          { id: 'dashboard', label: 'Ringkasan' },
          { id: 'reports', label: 'Laporan & CSV' },
        ]
      : user.role === 'KESTARI'
      ? [
          { id: 'verification', label: 'Antrean Verifikasi' },
          { id: 'reports', label: 'Rekap Peserta & CSV' },
        ]
      : user.role === 'BENDAHARA'
      ? [
          { id: 'verification', label: 'Verifikasi Pembayaran' },
          { id: 'reports', label: 'Rekap Pembayaran' },
        ]
      : user.role === 'KETUA_PELAKSANA'
      ? [
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'reports', label: 'Laporan & CSV' },
        ]
      : [{ id: 'reports', label: 'Ekspor CSV Terverifikasi' }]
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
                {roleNavItems.map((item) => {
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
        {user && roleNavItems.length > 1 && (
          <div
            className={`pointer-events-auto md:hidden bg-[#EAE2CC] px-3 py-2 flex items-center gap-2 overflow-x-auto transition-all duration-300 ${
              isScrolled
                ? 'mx-auto mt-4 w-[calc(100%-1.5rem)] max-w-[1160px] rounded-2xl border-2 border-[#161616] shadow-[3px_3px_0_#161616]'
                : 'w-full border-b-2 border-[#161616]/25'
            }`}
          >
            {roleNavItems.map((item) => (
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
        ) : user.role === 'PESERTA' ? (
          activeTab === 'register-wizard' ? (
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
          )
        ) : user.role === 'ADMIN' ? (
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
  );
}
