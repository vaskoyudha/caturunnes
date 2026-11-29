import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { AuthSetupStatus, PublicUser } from '../../types/simpel';
import {
  getSessionPreviewCreds,
  setAuthToken,
  setSessionPreviewCreds,
  simpelApi,
} from '../../lib/api';
import { TOURNAMENT_IMAGES } from '../../data/tournamentData';
import { ChessMascotKnight } from '../ChessIllustrations';

interface AuthViewProps {
  onAuthenticated: (user: PublicUser) => void;
  onNotify: (message: string) => void;
}

interface ShowcaseSlide {
  id: string;
  image: string;
  imageAlt: string;
  headline: string;
  description: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: 'arena',
    image: TOURNAMENT_IMAGES[0].src,
    imageAlt: TOURNAMENT_IMAGES[0].alt,
    headline: '160 Papan Catur, 7 Babak Penuh Strategi',
    description:
      'Kompetisi catur cepat tingkat pelajar & mahasiswa standar PERCASI di Auditorium Prof. Wuryanto UNNES Semarang.',
  },
  {
    id: 'rapid',
    image: TOURNAMENT_IMAGES[1].src,
    imageAlt: TOURNAMENT_IMAGES[1].alt,
    headline: 'Pairing Terintegrasi Swiss-Manager',
    description:
      'Peserta yang lolos verifikasi Kestari & Bendahara langsung masuk daftar resmi 4 kategori dengan jam digital Rapid 15+5.',
  },
  {
    id: 'trophy',
    image: TOURNAMENT_IMAGES[2].src,
    imageAlt: TOURNAMENT_IMAGES[2].alt,
    headline: 'Daftar, Unggah Berkas, & Cek Status Satu Pintu',
    description:
      'Pantau progres verifikasi administrasi, bukti transfer, perbaikan berkas mandiri, hingga cetak bukti pendaftaran.',
  },
];

const ROLE_SHORT_LABELS: Record<string, string> = {
  ADMIN: 'Admin Utama',
  PESERTA: 'Peserta Uji Coba',
  KESTARI: 'Kestari',
  BENDAHARA: 'Bendahara',
  KETUA_PELAKSANA: 'Ketua Pelaksana',
  TIM_PERTANDINGAN: 'Tim Pertandingan',
};

function generateRandomReadablePass(prefix: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${suffix}`;
}

export function AuthView({ onAuthenticated, onNotify }: AuthViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [setupStatus, setSetupStatus] = useState<AuthSetupStatus | null>(null);
  const [showCommitteeList, setShowCommitteeList] = useState(false);
  const [justRegisteredBanner, setJustRegisteredBanner] = useState<string | null>(null);

  // Rotating visual showcase state (Right panel)
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Register account form state (always PESERTA)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regBusy, setRegBusy] = useState(false);

  // One-time Admin & Demo Peserta password activation (shown when unconfigured in preview)
  const [bootstrapAdminPass, setBootstrapAdminPass] = useState('');
  const [bootstrapPartPass, setBootstrapPartPass] = useState('');
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  // Ephemeral in-memory credentials preserved across login/logout within the same SPA tab
  const [activatedPreviewCreds, setActivatedPreviewCreds] = useState<{
    adminPassword: string;
    participantPassword: string;
  } | null>(() => getSessionPreviewCreds());

  useEffect(() => {
    simpelApi
      .getAuthSetupStatus()
      .then((status) => {
        setSetupStatus(status);
        if (status.needsCommitteeSetup || status.needsDemoParticipantSetup) {
          setShowCommitteeList(true);
          if (status.needsCommitteeSetup) {
            setBootstrapAdminPass((prev) => prev || generateRandomReadablePass('Admin'));
          }
          if (status.needsDemoParticipantSetup) {
            setBootstrapPartPass((prev) => prev || generateRandomReadablePass('Peserta'));
          }
        }
      })
      .catch(() => {
        // Ignore transient status fetch failure
      });
  }, []);

  // Auto-advance visual carousel every 4.5 seconds unless user hovers/focuses
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setAuthMode(nextMode);
    setLoginError(null);
    setRegError(null);
    if (nextMode === 'register') {
      setJustRegisteredBanner(null);
    }
  };

  const completeQuickLogin = async (email: string, password: string) => {
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await simpelApi.login(email, password);
      setAuthToken(res.token);
      onNotify(`Selamat datang, ${res.user.full_name}.`);
      onAuthenticated(res.user);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk otomatis. Klik "Masuk ke Portal".'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    await completeQuickLogin(loginEmail, loginPassword);
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (regName.trim().length < 3) {
      setRegError('Nama lengkap wajib diisi minimal 3 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegError('Format email tidak valid.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setRegBusy(true);
    try {
      const registeredEmail = regEmail.trim().toLowerCase();
      const res = await simpelApi.registerAccount({
        full_name: regName.trim(),
        email: registeredEmail,
        phone_number: regPhone.trim(),
        password: regPassword,
        confirm_password: regConfirm,
      });
      onNotify(res.message);
      setLoginEmail(registeredEmail);
      setLoginPassword('');
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegPassword('');
      setRegConfirm('');
      setJustRegisteredBanner(
        `Akun ${registeredEmail} berhasil dibuat! Masukkan kata sandi Anda di bawah untuk langsung masuk.`
      );
      setAuthMode('login');
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Registrasi akun gagal.');
    } finally {
      setRegBusy(false);
    }
  };

  const handleGenerateDummyPasswords = () => {
    setBootstrapError(null);
    if (setupStatus?.needsCommitteeSetup) {
      setBootstrapAdminPass(generateRandomReadablePass('Admin'));
    }
    if (setupStatus?.needsDemoParticipantSetup) {
      setBootstrapPartPass(generateRandomReadablePass('Peserta'));
    }
  };

  const activatePreviewPasswords = async (options?: {
    targetEmail?: string;
    targetKind?: 'participant' | 'admin';
    autoGenerateIfEmpty?: boolean;
  }) => {
    setBootstrapError(null);
    setLoginError(null);
    const needAdmin = Boolean(setupStatus?.needsCommitteeSetup);
    const needPart = Boolean(setupStatus?.needsDemoParticipantSetup);

    const typedAdmin = bootstrapAdminPass.trim();
    const typedPart = bootstrapPartPass.trim();

    const adminPass =
      typedAdmin.length >= 8
        ? typedAdmin
        : options?.autoGenerateIfEmpty
        ? generateRandomReadablePass('Admin')
        : typedAdmin;

    const partPass =
      typedPart.length >= 8
        ? typedPart
        : options?.autoGenerateIfEmpty
        ? generateRandomReadablePass('Peserta')
        : typedPart;

    if (needAdmin && adminPass.length < 8) {
      setBootstrapError('Kata sandi Admin minimal 8 karakter.');
      return;
    }
    if (needPart && partPass.length < 8) {
      setBootstrapError('Kata sandi Peserta minimal 8 karakter.');
      return;
    }

    setBootstrapBusy(true);
    try {
      const res = await simpelApi.bootstrapCommittee({
        adminPassword: adminPass,
        participantPassword: partPass,
      });
      const updated = await simpelApi.getAuthSetupStatus();
      setSetupStatus(updated);

      const prevCreds = getSessionPreviewCreds();
      const nextCreds = {
        adminPassword: needAdmin ? adminPass : prevCreds?.adminPassword ?? '',
        participantPassword: needPart ? partPass : prevCreds?.participantPassword ?? '',
      };
      setSessionPreviewCreds(nextCreds);
      setActivatedPreviewCreds(nextCreds);

      if (options?.targetEmail && options?.targetKind) {
        setLoginEmail(options.targetEmail);
        const matchedPass =
          options.targetKind === 'participant'
            ? nextCreds.participantPassword
            : nextCreds.adminPassword;
        setLoginPassword(matchedPass);
        setShowLoginPass(true);
        setJustRegisteredBanner(
          `Email & sandi tepat untuk ${options.targetEmail} sudah aktif dan terisi otomatis. Klik "Masuk ke Portal"!`
        );
      } else if (needPart) {
        setLoginEmail('peserta@catur.unnes.ac.id');
        setLoginPassword(partPass);
        setShowLoginPass(true);
        setJustRegisteredBanner(
          'Sandi uji coba Admin & Peserta aktif dan langsung terisi! Klik Masuk ke Portal atau pilih akun lain di bawah.'
        );
      } else if (needAdmin) {
        setLoginEmail('admin@catur.unnes.ac.id');
        setLoginPassword(adminPass);
        setShowLoginPass(true);
        setJustRegisteredBanner(
          'Sandi uji coba Admin aktif dan langsung terisi! Klik Masuk ke Portal.'
        );
      }

      setBootstrapAdminPass('');
      setBootstrapPartPass('');
      onNotify(res.message);
    } catch (err) {
      setBootstrapError(
        err instanceof Error ? err.message : 'Gagal mengaktifkan sandi uji coba.'
      );
    } finally {
      setBootstrapBusy(false);
    }
  };

  const handleBootstrapCommittee = async (e: FormEvent) => {
    e.preventDefault();
    await activatePreviewPasswords({ autoGenerateIfEmpty: false });
  };

  const handleSelectDemoAccount = async (
    email: string,
    kind: 'participant' | 'admin'
  ) => {
    setLoginError(null);
    setBootstrapError(null);

    if (setupStatus?.needsCommitteeSetup || setupStatus?.needsDemoParticipantSetup) {
      await activatePreviewPasswords({
        targetEmail: email,
        targetKind: kind,
        autoGenerateIfEmpty: true,
      });
      const activated = getSessionPreviewCreds();
      const activatedPass =
        kind === 'participant'
          ? activated?.participantPassword
          : activated?.adminPassword;
      if (activatedPass) {
        await completeQuickLogin(email, activatedPass);
      }
      return;
    }

    setLoginEmail(email);
    const saved = activatedPreviewCreds ?? getSessionPreviewCreds();
    const demoPass = setupStatus?.demoParticipantPassword ?? '';
    const matchedPass =
      kind === 'participant'
        ? demoPass || saved?.participantPassword
        : setupStatus?.committeePassword || saved?.adminPassword;

    if (matchedPass) {
      setLoginPassword(matchedPass);
      setShowLoginPass(true);
      setJustRegisteredBanner(`Masuk otomatis sebagai ${email}...`);
      await completeQuickLogin(email, matchedPass);
      return;
    }

    // Never leave a mismatched password from another role in the password field
    setLoginPassword('');
    if (kind === 'admin') {
      setJustRegisteredBanner(
        `Email ${email} sudah terisi. Masukkan sandi panitia untuk melanjutkan.`
      );
      return;
    }
    setJustRegisteredBanner(null);
    setLoginError(
      `Sandi akun demo belum tersedia. Atur DEMO_PARTICIPANT_PASSCODE di server atau aktifkan lewat formulir setup.`
    );
  };

  const handleFillDemoFromRegister = () => {
    const email =
      setupStatus?.demoParticipantEmails?.[0]?.email ?? 'peserta@catur.unnes.ac.id';
    switchMode('login');
    void handleSelectDemoAccount(email, 'participant');
  };

  const currentSlide = SHOWCASE_SLIDES[activeSlide];
  const passLengthOk = regPassword.length >= 8;
  const passMatchOk = regConfirm.length > 0 && regPassword === regConfirm;

  return (
    <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[8px_8px_0_#161616]">
      {/* Top Chess-Checkered Poster Ribbon */}
      <div
        className="h-3 w-full border-b-[3px] border-[#161616] poster-chess-stripe"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* LEFT COLUMN: INTERACTIVE MODE SWITCHER + FOCUSED FORM */}
        <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-8 lg:p-10 bg-white">
          <div className="space-y-6">
            {/* Tactile 2-Option Segmented Switcher (Masuk / Daftar) */}
            <div
              role="tablist"
              aria-label="Pilih mode autentikasi"
              className="grid grid-cols-2 gap-2 rounded-2xl border-[2.5px] border-[#161616] bg-[#F4EFE0] p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => switchMode('login')}
                className={`poster-btn flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer ${
                  authMode === 'login'
                    ? 'border-2 border-[#161616] bg-[#1560DB] text-white shadow-[3px_3px_0_#161616]'
                    : 'border-2 border-transparent text-[#161616]/75 hover:text-[#161616]'
                }`}
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Masuk Akun</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => switchMode('register')}
                className={`poster-btn flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer ${
                  authMode === 'register'
                    ? 'border-2 border-[#161616] bg-[#41CC2B] text-[#161616] shadow-[3px_3px_0_#161616]'
                    : 'border-2 border-transparent text-[#161616]/75 hover:text-[#161616]'
                }`}
              >
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Daftar Peserta</span>
              </button>
            </div>

            {/* Animated Form Container */}
            <AnimatePresence mode="wait">
              {authMode === 'login' ? (
                <motion.div
                  key="login-panel"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="space-y-5"
                >
                  <div>
                    <h1 className="font-poster text-2xl sm:text-[1.75rem] leading-tight text-[#161616]">
                      Selamat Datang Kembali
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm font-medium text-[#161616]/70">
                      Masuk menggunakan akun Peserta atau akun Panitia UKM Catur UNNES.
                    </p>
                  </div>

                  {justRegisteredBanner && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border-2 border-[#161616] bg-[#DCFCE7] px-3.5 py-2.5 text-xs font-bold text-[#14532D]"
                    >
                      <Check className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{justRegisteredBanner}</span>
                    </div>
                  )}

                  <form onSubmit={handleLogin} noValidate className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-extrabold text-[#161616] mb-1.5"
                      >
                        Alamat Email *
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="nama@contoh.com"
                        autoComplete="email"
                        required
                        className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-4 py-3 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-extrabold text-[#161616] mb-1.5"
                      >
                        Kata Sandi *
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showLoginPass ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Masukkan kata sandi Anda"
                          autoComplete="current-password"
                          required
                          className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-4 py-3 pr-11 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPass((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#161616]/65 hover:bg-black/5 hover:text-[#161616] cursor-pointer"
                          aria-label={showLoginPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        >
                          {showLoginPass ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {loginError && (
                      <div
                        role="alert"
                        className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
                      >
                        {loginError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loginBusy}
                      className="poster-btn flex w-full items-center justify-center gap-2 rounded-xl border-[3px] border-[#161616] bg-[#1560DB] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-[5px_5px_0_#161616] cursor-pointer disabled:opacity-50"
                    >
                      <span>{loginBusy ? 'Memverifikasi...' : 'Masuk ke Portal'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>

                  {/* Compact Peserta & Admin Quick-Fill + One-Time Dummy Password Setup Drawer */}
                  {setupStatus && (
                    <div className="rounded-2xl border-2 border-[#161616]/25 bg-[#F4EFE0]/80 p-3.5">
                      <button
                        type="button"
                        onClick={() => setShowCommitteeList((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-2 text-left text-xs font-extrabold text-[#161616] cursor-pointer"
                        aria-expanded={showCommitteeList}
                      >
                        <span className="inline-flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[#1560DB]" aria-hidden="true" />
                          <span>Akun Uji Coba Peserta &amp; Admin</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#1560DB]">
                          {showCommitteeList ? 'Tutup' : 'Buka'}
                        </span>
                      </button>

                      {showCommitteeList && (
                        <div className="mt-3 space-y-3">
                          {/* One-time Dummy Password Generator & Activator */}
                          {(setupStatus.needsCommitteeSetup ||
                            setupStatus.needsDemoParticipantSetup) && (
                            <form
                              onSubmit={handleBootstrapCommittee}
                              className="rounded-xl border-2 border-[#161616] bg-white p-3.5 space-y-2.5 shadow-[3px_3px_0_#161616]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#161616]">
                                  <KeyRound className="h-3.5 w-3.5 text-[#1560DB]" aria-hidden="true" />
                                  <span>Buat Sandi Uji Coba (Peserta &amp; Admin)</span>
                                </p>
                                <button
                                  type="button"
                                  onClick={handleGenerateDummyPasswords}
                                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#161616] bg-[#DBEAFE] px-2.5 py-1 text-[11px] font-extrabold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
                                >
                                  <Wand2 className="h-3 w-3" aria-hidden="true" />
                                  <span>Generate Acak</span>
                                </button>
                              </div>

                              <p className="text-[11px] font-medium text-[#161616]/70">
                                Klik <span className="font-extrabold text-[#161616]">Generate Acak</span> atau ketik sandi pilihan Anda (min. 8 karakter), lalu aktifkan sekali untuk menguji portal Peserta dan Dashboard Admin.
                              </p>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {setupStatus.needsDemoParticipantSetup && (
                                  <div>
                                    <label
                                      htmlFor="boot-part-pass"
                                      className="block text-[10px] font-extrabold text-[#15803D] mb-1"
                                    >
                                      Sandi Peserta Uji Coba
                                    </label>
                                    <input
                                      id="boot-part-pass"
                                      type="text"
                                      value={bootstrapPartPass}
                                      onChange={(e) => setBootstrapPartPass(e.target.value)}
                                      placeholder="Min. 8 karakter"
                                      className="w-full rounded-lg border-2 border-[#161616] bg-[#F4EFE0]/50 px-2.5 py-1.5 font-mono text-xs font-bold text-[#161616]"
                                    />
                                  </div>
                                )}

                                {setupStatus.needsCommitteeSetup && (
                                  <div>
                                    <label
                                      htmlFor="boot-admin-pass"
                                      className="block text-[10px] font-extrabold text-[#1560DB] mb-1"
                                    >
                                      Sandi Admin &amp; Panitia
                                    </label>
                                    <input
                                      id="boot-admin-pass"
                                      type="text"
                                      value={bootstrapAdminPass}
                                      onChange={(e) => setBootstrapAdminPass(e.target.value)}
                                      placeholder="Min. 8 karakter"
                                      className="w-full rounded-lg border-2 border-[#161616] bg-[#F4EFE0]/50 px-2.5 py-1.5 font-mono text-xs font-bold text-[#161616]"
                                    />
                                  </div>
                                )}
                              </div>

                              {bootstrapError && (
                                <p className="text-[11px] font-bold text-[#991B1B]">
                                  {bootstrapError}
                                </p>
                              )}

                              <button
                                type="submit"
                                disabled={bootstrapBusy}
                                className="poster-btn w-full rounded-lg border-2 border-[#161616] bg-[#41CC2B] py-2 text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer disabled:opacity-50"
                              >
                                {bootstrapBusy
                                  ? 'Mengaktifkan...'
                                  : 'Aktifkan Sandi Peserta & Admin'}
                              </button>
                            </form>
                          )}

                          {/* Active Session Credentials Quick-Fill Card (ephemeral state only) */}
                          {activatedPreviewCreds && (
                            <div className="rounded-xl border-2 border-[#161616] bg-[#DCFCE7] p-3 space-y-2 text-xs">
                              <p className="font-extrabold text-[#14532D]">
                                Sandi Uji Coba Aktif (Catat untuk sesi pengujian Anda):
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {activatedPreviewCreds.participantPassword && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLoginEmail('peserta@catur.unnes.ac.id');
                                      setLoginPassword(
                                        activatedPreviewCreds.participantPassword
                                      );
                                    }}
                                    className="rounded-lg border-2 border-[#161616] bg-white p-2 text-left hover:bg-[#FFD426] cursor-pointer"
                                  >
                                    <p className="text-[10px] font-extrabold text-[#15803D]">
                                      KLIK ISI LOGIN PESERTA
                                    </p>
                                    <p className="font-mono text-[10px] font-bold text-[#161616] truncate">
                                      peserta@catur.unnes.ac.id
                                    </p>
                                    <p className="font-mono text-[11px] font-extrabold text-[#1560DB]">
                                      Sandi: {activatedPreviewCreds.participantPassword}
                                    </p>
                                  </button>
                                )}

                                {activatedPreviewCreds.adminPassword && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLoginEmail('admin@catur.unnes.ac.id');
                                      setLoginPassword(activatedPreviewCreds.adminPassword);
                                    }}
                                    className="rounded-lg border-2 border-[#161616] bg-white p-2 text-left hover:bg-[#FFD426] cursor-pointer"
                                  >
                                    <p className="text-[10px] font-extrabold text-[#1560DB]">
                                      KLIK ISI LOGIN ADMIN
                                    </p>
                                    <p className="font-mono text-[10px] font-bold text-[#161616] truncate">
                                      admin@catur.unnes.ac.id
                                    </p>
                                    <p className="font-mono text-[11px] font-extrabold text-[#E84118]">
                                      Sandi: {activatedPreviewCreds.adminPassword}
                                    </p>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Quick-Fill Demo Participant Emails */}
                          {setupStatus.demoParticipantEmails &&
                            setupStatus.demoParticipantEmails.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
                                  Akun Peserta Uji Coba (Klik = Langsung Masuk)
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {setupStatus.demoParticipantEmails.map((acc) => {
                                    const isPicked = loginEmail === acc.email;
                                    return (
                                      <button
                                        key={acc.email}
                                        type="button"
                                        disabled={bootstrapBusy || loginBusy}
                                        onClick={() =>
                                          handleSelectDemoAccount(acc.email, 'participant')
                                        }
                                        className={`rounded-xl border-2 border-[#161616] px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                                          isPicked
                                            ? 'bg-[#FFD426] shadow-[2px_2px_0_#161616]'
                                            : 'bg-[#ECFDF5] hover:bg-[#FFD426]/50'
                                        }`}
                                      >
                                        <p className="text-[11px] font-extrabold text-[#161616] truncate">
                                          {acc.label}
                                        </p>
                                        <p className="font-mono text-[10px] text-[#15803D] truncate">
                                          {acc.email}
                                        </p>
                                        {setupStatus.demoParticipantPassword && (
                                          <p className="font-mono text-[10px] font-bold text-[#1560DB] truncate">
                                            Sandi: {setupStatus.demoParticipantPassword}
                                          </p>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {/* Quick-Fill Admin & Committee Emails */}
                          {setupStatus.committeeEmails.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1560DB]">
                                Akun Admin &amp; Panitia (Klik = Langsung Masuk)
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {setupStatus.committeeEmails.map((acc) => {
                                  const isPicked = loginEmail === acc.email;
                                  const isMainAdmin = acc.role === 'ADMIN';
                                  return (
                                    <button
                                      key={acc.email}
                                      type="button"
                                      disabled={bootstrapBusy || loginBusy}
                                      onClick={() =>
                                        handleSelectDemoAccount(acc.email, 'admin')
                                      }
                                      className={`rounded-xl border-2 border-[#161616] px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                                        isMainAdmin ? 'sm:col-span-2' : ''
                                      } ${
                                        isPicked
                                          ? 'bg-[#FFD426] shadow-[2px_2px_0_#161616]'
                                          : isMainAdmin
                                          ? 'bg-[#DBEAFE] hover:bg-[#FFD426]/60'
                                          : 'bg-white hover:bg-[#FFD426]/40'
                                      }`}
                                    >
                                      <p className="text-[11px] font-extrabold text-[#161616]">
                                        {ROLE_SHORT_LABELS[acc.role] ?? acc.role}
                                        {isMainAdmin && ' · Verifikasi KTP, Bayar & Pemenang'}
                                      </p>
                                      <p className="font-mono text-[10px] text-[#1560DB] truncate">
                                        {acc.email}
                                      </p>
                                      {setupStatus.committeePassword && (
                                        <p className="font-mono text-[10px] font-bold text-[#E84118] truncate">
                                          Sandi: {setupStatus.committeePassword}
                                        </p>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="register-panel"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="space-y-4"
                >
                  <div>
                    <h1 className="font-poster text-2xl sm:text-[1.75rem] leading-tight text-[#161616]">
                      Buat Akun Peserta
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm font-medium text-[#161616]/70">
                      Satu akun untuk mendaftar kategori lomba, unggah KTM/bukti transfer, dan memantau status.
                    </p>
                  </div>

                  <form onSubmit={handleRegister} noValidate className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="reg-acc-name"
                        className="block text-xs font-extrabold text-[#161616] mb-1"
                      >
                        Nama Lengkap *
                      </label>
                      <input
                        id="reg-acc-name"
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Sesuai KTM / Kartu Pelajar / KTP"
                        autoComplete="name"
                        required
                        className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-3.5 py-2.5 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="reg-acc-email"
                          className="block text-xs font-extrabold text-[#161616] mb-1"
                        >
                          Email (Unik) *
                        </label>
                        <input
                          id="reg-acc-email"
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="nama@contoh.com"
                          autoComplete="email"
                          required
                          className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-3.5 py-2.5 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-acc-phone"
                          className="block text-xs font-extrabold text-[#161616] mb-1"
                        >
                          Nomor WhatsApp *
                        </label>
                        <input
                          id="reg-acc-phone"
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="08xx-xxxx-xxxx"
                          autoComplete="tel"
                          required
                          className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-3.5 py-2.5 font-mono text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="reg-acc-pass"
                          className="block text-xs font-extrabold text-[#161616] mb-1"
                        >
                          Kata Sandi *
                        </label>
                        <div className="relative">
                          <input
                            id="reg-acc-pass"
                            type={showRegPass ? 'text' : 'password'}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Min. 8 karakter"
                            autoComplete="new-password"
                            required
                            className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-3.5 py-2.5 pr-10 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPass((prev) => !prev)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#161616]/65 hover:bg-black/5 hover:text-[#161616] cursor-pointer"
                            aria-label={showRegPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                          >
                            {showRegPass ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="reg-acc-confirm"
                          className="block text-xs font-extrabold text-[#161616] mb-1"
                        >
                          Konfirmasi Sandi *
                        </label>
                        <input
                          id="reg-acc-confirm"
                          type={showRegPass ? 'text' : 'password'}
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          placeholder="Ulangi sandi"
                          autoComplete="new-password"
                          required
                          className="w-full rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0]/55 px-3.5 py-2.5 text-sm font-semibold text-[#161616] placeholder:text-[#161616]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
                        />
                      </div>
                    </div>

                    {/* Live Password Validation Checkmarks */}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passLengthOk ? 'text-[#15803D]' : 'text-[#161616]/55'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Minimal 8 karakter</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passMatchOk ? 'text-[#15803D]' : 'text-[#161616]/55'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Konfirmasi sandi cocok</span>
                      </span>
                    </div>

                    {regError && (
                      <div
                        role="alert"
                        className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
                      >
                        {regError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={regBusy}
                      className="poster-btn flex w-full items-center justify-center gap-2 rounded-xl border-[3px] border-[#161616] bg-[#41CC2B] px-5 py-3.5 text-sm sm:text-base font-extrabold text-[#161616] shadow-[5px_5px_0_#161616] cursor-pointer disabled:opacity-50"
                    >
                      <span>{regBusy ? 'Mendaftarkan Akun...' : 'Daftar Akun Peserta'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleFillDemoFromRegister}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#161616]/45 bg-[#F4EFE0]/60 px-4 py-2.5 text-xs font-extrabold text-[#1560DB] hover:border-[#161616] hover:bg-[#FFD426]/40 cursor-pointer"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Coba akun demo tanpa mendaftar</span>
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Mode Switch Footer Prompt */}
          <div className="mt-6 pt-4 border-t-2 border-dashed border-[#161616]/15 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#161616]/75">
            <span>
              {authMode === 'login' ? 'Belum punya akun peserta?' : 'Sudah punya akun?'}
            </span>
            <button
              type="button"
              onClick={() => switchMode(authMode === 'login' ? 'register' : 'login')}
              className="font-extrabold text-[#1560DB] underline underline-offset-4 decoration-2 hover:text-[#E84118] cursor-pointer"
            >
              {authMode === 'login' ? 'Daftar Akun Baru →' : '← Masuk ke Akun'}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: AUTO-ROTATING CHESS VISUAL SHOWCASE CAROUSEL */}
        <div
          className="lg:col-span-6 relative flex flex-col justify-between overflow-hidden border-t-[3.5px] lg:border-t-0 lg:border-l-[3.5px] border-[#161616] poster-sunburst p-6 sm:p-8 lg:p-9 text-white"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        >
          {/* Top Navigation Controls */}
          <div className="relative z-10 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={handlePrevSlide}
              className="poster-btn flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#161616] bg-white text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer"
              aria-label="Visual sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              className="poster-btn flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#161616] bg-white text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer"
              aria-label="Visual berikutnya"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Center Rotating Visual Polaroid Frame */}
          <div className="relative z-10 my-5 flex-1 flex flex-col justify-center">
            <div className="relative">
              {/* Decorative Mascot Knight peeking on top-right of the photo frame */}
              <ChessMascotKnight className="hidden sm:block absolute -top-10 -right-3 z-20 w-24 h-auto rotate-6 drop-shadow-[4px_4px_0_rgba(22,22,22,0.5)] pointer-events-none" />

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="space-y-5"
                >
                  {/* Pinned Comic Polaroid Visual Card */}
                  <div className="relative rounded-2xl border-[3.5px] border-[#161616] bg-white p-2.5 sm:p-3 shadow-[7px_7px_0_#161616] -rotate-1">
                    {/* Corner yellow comic pins */}
                    <span
                      className="absolute -top-2 -left-2 z-20 h-4 w-4 rounded-sm border-2 border-[#161616] bg-[#FFD426]"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute -bottom-2 -right-2 z-20 h-4 w-4 rounded-sm border-2 border-[#161616] bg-[#41CC2B]"
                      aria-hidden="true"
                    />

                    <div className="relative overflow-hidden rounded-xl border-2 border-[#161616] aspect-[16/10] bg-[#161616]">
                      <img
                        src={currentSlide.image}
                        alt={currentSlide.imageAlt}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Slide Narrative Card */}
                  <div className="rounded-2xl border-[3px] border-[#161616] bg-[#0B2D73]/75 backdrop-blur-sm p-4 sm:p-5 shadow-[5px_5px_0_#161616]">
                    <h2 className="font-poster poster-item-outline text-lg sm:text-xl leading-snug text-white">
                      {currentSlide.headline}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm font-medium leading-relaxed text-blue-50/95">
                      {currentSlide.description}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Carousel Slide Dots */}
          <div className="relative z-10 flex items-center justify-center gap-2 pt-2" role="tablist" aria-label="Pilih sorotan visual">
            {SHOWCASE_SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Tampilkan visual ${idx + 1}: ${slide.headline}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-3 rounded-full border-2 border-[#161616] transition-all duration-300 cursor-pointer ${
                    isActive ? 'w-10 bg-[#FFD426]' : 'w-3 bg-white/75 hover:bg-white'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
