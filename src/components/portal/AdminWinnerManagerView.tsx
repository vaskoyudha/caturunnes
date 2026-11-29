import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Medal,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import {
  AdminLeaderboardPlayerInput,
  CategoryWithQuota,
  LeaderboardResponse,
  RegistrationDetail,
  RoundOutcome,
} from '../../types/simpel';
import { simpelApi } from '../../lib/api';

interface AdminWinnerManagerViewProps {
  categories: CategoryWithQuota[];
  onNotify: (message: string) => void;
}

interface EditablePlayer extends AdminLeaderboardPlayerInput {
  fromVerifiedRegistration?: boolean;
}

const NEXT_OUTCOME: Record<RoundOutcome, RoundOutcome> = {
  W: 'D',
  D: 'L',
  L: 'W',
};

function computeStats(rounds: RoundOutcome[]) {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const r of rounds) {
    if (r === 'W') wins++;
    else if (r === 'D') draws++;
    else losses++;
  }
  const points = wins + draws * 0.5;
  return { wins, draws, losses, points };
}

function outcomeButtonStyle(r: RoundOutcome): string {
  if (r === 'W') return 'bg-[#41CC2B] text-[#161616]';
  if (r === 'D') return 'bg-[#FFD426] text-[#161616]';
  return 'bg-[#E45858] text-white';
}

function outcomeShortLabel(r: RoundOutcome): string {
  if (r === 'W') return 'M';
  if (r === 'D') return 'S';
  return 'K';
}

const CATEGORY_PIECE_GLYPHS = ['♔', '♕', '♖', '♘'];

export function AdminWinnerManagerView({
  categories,
  onNotify,
}: AdminWinnerManagerViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    categories[0]?.category_id ?? 1
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [verifiedRegs, setVerifiedRegs] = useState<RegistrationDetail[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable draft for the active category
  const [draftPlayers, setDraftPlayers] = useState<EditablePlayer[]>([]);
  const [podiumFirst, setPodiumFirst] = useState<string>('');
  const [podiumSecond, setPodiumSecond] = useState<string>('');
  const [podiumThird, setPodiumThird] = useState<string>('');
  const [enrollRegCode, setEnrollRegCode] = useState<string>('');

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const hydrateCategoryDraft = useCallback(
    (lb: LeaderboardResponse, catId: number) => {
      const entries = lb.standings[catId] ?? [];
      const editable: EditablePlayer[] = entries.map((e) => ({
        registration_code: e.registration_code,
        participant_name: e.participant_name,
        institution: e.institution,
        chess_title: e.chess_title,
        chess_rating: e.chess_rating,
        rating_source: e.rating_source,
        round_results: [...e.round_results],
        buchholz: e.buchholz,
        sonneborn_berger: e.sonneborn_berger,
        manual_podium_rank:
          e.rank === 1 ? 1 : e.rank === 2 ? 2 : e.rank === 3 ? 3 : null,
      }));
      setDraftPlayers(editable);
      setPodiumFirst(entries[0]?.registration_code ?? '');
      setPodiumSecond(entries[1]?.registration_code ?? '');
      setPodiumThird(entries[2]?.registration_code ?? '');
      setEnrollRegCode('');
      setDirty(false);
      setFormError(null);
      setConfirmReset(false);
    },
    []
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [lbRes, partRes] = await Promise.all([
        simpelApi.getLeaderboard(),
        simpelApi.getParticipantsReport({ status_akhir: 'Terverifikasi', sort: 'name' }),
      ]);
      setLeaderboard(lbRes);
      setVerifiedRegs(partRes.participants);
      hydrateCategoryDraft(lbRes, selectedCategoryId);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memuat data klasemen dan peserta terverifikasi.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryId, hydrateCategoryDraft, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCategorySwitch = (catId: number) => {
    setSelectedCategoryId(catId);
    if (leaderboard) {
      hydrateCategoryDraft(leaderboard, catId);
    }
  };

  // Verified participants in this category
  const verifiedInCategory = useMemo(
    () => verifiedRegs.filter((r) => r.category_id === selectedCategoryId),
    [verifiedRegs, selectedCategoryId]
  );

  // Verified participants not yet in the current Swiss table
  const unEnrolledVerified = useMemo(() => {
    const existingCodes = new Set(draftPlayers.map((p) => p.registration_code));
    return verifiedInCategory.filter((r) => !existingCodes.has(r.registration_code));
  }, [verifiedInCategory, draftPlayers]);

  // Combined selectable pool for Quick Juara 1 / 2 / 3 dropdowns
  const quickPickOptions = useMemo(() => {
    const existing = draftPlayers.map((p) => ({
      code: p.registration_code,
      label: `${p.participant_name} (${p.institution}) · ${p.registration_code}`,
      source: 'klasemen' as const,
    }));
    const newVerified = unEnrolledVerified.map((r) => ({
      code: r.registration_code,
      label: `${r.participant_name} (${r.institution}) · ${r.registration_code} [Peserta Terverifikasi Baru]`,
      source: 'verified' as const,
    }));
    return [...existing, ...newVerified];
  }, [draftPlayers, unEnrolledVerified]);

  const ensurePlayerInDraft = (
    regCode: string,
    defaultForRank?: 1 | 2 | 3
  ): EditablePlayer[] => {
    if (!regCode) return draftPlayers;
    if (draftPlayers.some((p) => p.registration_code === regCode)) {
      return draftPlayers;
    }
    const foundReg = verifiedInCategory.find((r) => r.registration_code === regCode);
    if (!foundReg) return draftPlayers;

    const starterRounds: RoundOutcome[] =
      defaultForRank === 1
        ? ['W', 'W', 'W', 'W', 'W', 'D', 'W']
        : defaultForRank === 2
        ? ['W', 'W', 'W', 'D', 'W', 'W', 'D']
        : defaultForRank === 3
        ? ['W', 'W', 'D', 'W', 'W', 'D', 'W']
        : ['W', 'D', 'W', 'L', 'W', 'D', 'W'];

    const added: EditablePlayer = {
      registration_code: foundReg.registration_code,
      participant_name: foundReg.participant_name,
      institution: foundReg.institution,
      chess_title: foundReg.chess_title,
      chess_rating: foundReg.chess_rating,
      rating_source: foundReg.rating_source,
      round_results: starterRounds,
      buchholz: defaultForRank === 1 ? 33.5 : defaultForRank === 2 ? 31.5 : 30.0,
      sonneborn_berger: defaultForRank === 1 ? 30.25 : defaultForRank === 2 ? 26.5 : 24.0,
      manual_podium_rank: defaultForRank ?? null,
      fromVerifiedRegistration: true,
    };
    return [added, ...draftPlayers];
  };

  const handlePodiumSelect = (slot: 1 | 2 | 3, code: string) => {
    setFormError(null);
    if (code) {
      const updatedList = ensurePlayerInDraft(code, slot);
      if (updatedList !== draftPlayers) {
        setDraftPlayers(updatedList);
      }
      // Prevent selecting the same player in two podium slots
      if (slot !== 1 && podiumFirst === code) setPodiumFirst('');
      if (slot !== 2 && podiumSecond === code) setPodiumSecond('');
      if (slot !== 3 && podiumThird === code) setPodiumThird('');
    }
    if (slot === 1) setPodiumFirst(code);
    if (slot === 2) setPodiumSecond(code);
    if (slot === 3) setPodiumThird(code);
    setDirty(true);
  };

  const handleClearManualPodium = () => {
    setPodiumFirst('');
    setPodiumSecond('');
    setPodiumThird('');
    setDirty(true);
    onNotify('Pin podium dikosongkan. Klasemen akan diurutkan murni berdasarkan Poin & Tie-Break Swiss.');
  };

  const handleEnrollVerifiedParticipant = () => {
    if (!enrollRegCode) return;
    const nextList = ensurePlayerInDraft(enrollRegCode);
    setDraftPlayers(nextList);
    setEnrollRegCode('');
    setDirty(true);
    const added = verifiedInCategory.find((r) => r.registration_code === enrollRegCode);
    if (added) {
      onNotify(`${added.participant_name} ditambahkan ke daftar klasemen kategori ini.`);
    }
  };

  const handleCycleRound = (regCode: string, roundIndex: number) => {
    setDraftPlayers((prev) =>
      prev.map((player) => {
        if (player.registration_code !== regCode) return player;
        const nextRounds = [...player.round_results];
        nextRounds[roundIndex] = NEXT_OUTCOME[nextRounds[roundIndex]];
        return { ...player, round_results: nextRounds };
      })
    );
    setDirty(true);
  };

  const handleTieBreakChange = (
    regCode: string,
    field: 'buchholz' | 'sonneborn_berger',
    rawValue: string
  ) => {
    const parsed = rawValue === '' ? 0 : Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return;
    setDraftPlayers((prev) =>
      prev.map((player) =>
        player.registration_code === regCode ? { ...player, [field]: parsed } : player
      )
    );
    setDirty(true);
  };

  const handleRemovePlayer = (regCode: string) => {
    if (draftPlayers.length <= 1) {
      setFormError('Minimal harus ada 1 peserta pada klasemen kategori.');
      return;
    }
    setDraftPlayers((prev) => prev.filter((p) => p.registration_code !== regCode));
    if (podiumFirst === regCode) setPodiumFirst('');
    if (podiumSecond === regCode) setPodiumSecond('');
    if (podiumThird === regCode) setPodiumThird('');
    setDirty(true);
  };

  // Real-time sorted preview matching backend sorting exactly
  const sortedPreview = useMemo(() => {
    const pinMap = new Map<string, 1 | 2 | 3>();
    if (podiumFirst) pinMap.set(podiumFirst, 1);
    if (podiumSecond) pinMap.set(podiumSecond, 2);
    if (podiumThird) pinMap.set(podiumThird, 3);

    return draftPlayers
      .map((player) => {
        const stats = computeStats(player.round_results);
        return {
          player,
          stats,
          pinRank: pinMap.get(player.registration_code) ?? null,
        };
      })
      .sort((a, b) => {
        const aPin = a.pinRank ?? 99;
        const bPin = b.pinRank ?? 99;
        if (aPin !== bPin) return aPin - bPin;
        if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
        if (b.player.buchholz !== a.player.buchholz) {
          return b.player.buchholz - a.player.buchholz;
        }
        if (b.player.sonneborn_berger !== a.player.sonneborn_berger) {
          return b.player.sonneborn_berger - a.player.sonneborn_berger;
        }
        return a.player.participant_name.localeCompare(b.player.participant_name, 'id');
      });
  }, [draftPlayers, podiumFirst, podiumSecond, podiumThird]);

  const handleSavePublish = async () => {
    setFormError(null);
    const chosenPodium = [podiumFirst, podiumSecond, podiumThird].filter(Boolean);
    if (new Set(chosenPodium).size !== chosenPodium.length) {
      setFormError('Satu peserta tidak boleh dipilih pada lebih dari satu posisi juara.');
      return;
    }

    setSaving(true);
    try {
      const payloadPlayers: AdminLeaderboardPlayerInput[] = draftPlayers.map((p) => ({
        registration_code: p.registration_code,
        participant_name: p.participant_name,
        institution: p.institution,
        chess_title: p.chess_title,
        chess_rating: p.chess_rating,
        rating_source: p.rating_source,
        round_results: p.round_results,
        buchholz: Number(p.buchholz) || 0,
        sonneborn_berger: Number(p.sonneborn_berger) || 0,
      }));

      const res = await simpelApi.updateAdminLeaderboard(selectedCategoryId, {
        players: payloadPlayers,
        podium: {
          first: podiumFirst || null,
          second: podiumSecond || null,
          third: podiumThird || null,
        },
      });
      setLeaderboard(res.leaderboard);
      hydrateCategoryDraft(res.leaderboard, selectedCategoryId);
      onNotify(
        `${res.message} Podium & klasemen publik di beranda dan halaman Leaderboard langsung diperbarui.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pembaruan klasemen.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetCategory = async () => {
    setResetting(true);
    setFormError(null);
    try {
      const res = await simpelApi.resetAdminLeaderboard(selectedCategoryId);
      setLeaderboard(res.leaderboard);
      hydrateCategoryDraft(res.leaderboard, selectedCategoryId);
      onNotify(res.message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mereset data klasemen.');
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  };

  const activeCategoryName =
    categories.find((c) => c.category_id === selectedCategoryId)?.category_name ??
    'Kategori';

  const top3Preview = sortedPreview.slice(0, 3);

  const podiumOrder = [
    top3Preview[1] ? { rank: 2 as const, item: top3Preview[1] } : null,
    top3Preview[0] ? { rank: 1 as const, item: top3Preview[0] } : null,
    top3Preview[2] ? { rank: 3 as const, item: top3Preview[2] } : null,
  ].filter(Boolean) as Array<{ rank: 1 | 2 | 3; item: (typeof top3Preview)[number] }>;

  return (
    <div className="space-y-6">
      {/* Header + Category Selector */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-sunburst px-5 py-6 sm:px-7 sm:py-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#FFD426]">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>MANAJEMEN PEMENANG &amp; KLASEMEN RESMI · SWISS 7 BABAK</span>
              </div>
              <h1 className="font-poster poster-title-shadow text-2xl sm:text-3xl text-white leading-tight">
                Kelola Juara &amp; Klasemen Sistem Swiss
              </h1>
              <p className="text-xs sm:text-sm font-medium text-white/90">
                Pilih cepat Juara 1, 2, 3 dari peserta terverifikasi atau ubah poin 7 babak, Buchholz (BH), dan Sonneborn-Berger (SB). Perubahan langsung tayang di Leaderboard publik.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!confirmReset ? (
                <button
                  type="button"
                  disabled={resetting || loading}
                  onClick={() => setConfirmReset(true)}
                  className="btn-3d inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#161616] bg-[#F4EFE0] px-3.5 py-2.5 text-xs font-extrabold text-[#161616] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Awal</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#161616] bg-[#FEE2E2] px-3 py-2 shadow-[3px_3px_0_#161616]">
                  <span className="text-[11px] font-extrabold text-[#991B1B]">
                    Reset {activeCategoryName}?
                  </span>
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleResetCategory}
                    className="rounded-lg border-2 border-[#161616] bg-[#E45858] px-2.5 py-0.5 text-[11px] font-extrabold text-white cursor-pointer"
                  >
                    {resetting ? '...' : 'Ya'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border-2 border-[#161616] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#161616] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={saving || loading}
                onClick={handleSavePublish}
                className="btn-3d btn-3d-lime inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#161616] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saving
                    ? 'Menyimpan...'
                    : dirty
                    ? 'Simpan & Publikasikan Klasemen*'
                    : 'Simpan & Publikasikan Klasemen'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="poster-chess-stripe h-3 w-full border-y-[2.5px] border-[#161616]" />

        {/* Category Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4EFE0] px-5 py-3.5">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat, idx) => {
              const active = cat.category_id === selectedCategoryId;
              const piece = CATEGORY_PIECE_GLYPHS[idx % CATEGORY_PIECE_GLYPHS.length];
              return (
                <button
                  key={cat.category_id}
                  type="button"
                  onClick={() => handleCategorySwitch(cat.category_id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#161616] px-4 py-2 text-xs font-extrabold transition-transform cursor-pointer whitespace-nowrap ${
                    active
                      ? 'poster-gold-halftone text-[#161616] shadow-[3px_3px_0_#161616] -translate-y-0.5'
                      : 'bg-white text-[#161616]/85 hover:bg-[#FFF9E6]'
                  }`}
                >
                  <span className="text-sm leading-none" aria-hidden="true">
                    {piece}
                  </span>
                  <span>{cat.category_name}</span>
                </button>
              );
            })}
          </div>

          {leaderboard && (
            <span className="font-mono text-[11px] font-extrabold text-[#1560DB]">
              {leaderboard.last_updated_label}
            </span>
          )}
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl border-[2.5px] border-[#161616] bg-[#FEE2E2] px-4 py-3 text-xs font-extrabold text-[#991B1B] shadow-[4px_4px_0_#161616]"
        >
          {formError}
        </div>
      )}

      {/* QUICK PODIUM PICKER (JUARA 1, 2, 3) + LIVE 3D PODIUM STAGE PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Quick Dropdowns */}
        <div className="lg:col-span-6 overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-[#EAE2CC] shadow-[6px_6px_0_#161616] flex flex-col">
          <div className="poster-blueprint-blue border-b-[3px] border-[#161616] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                PENETAPAN CEPAT JUARA PODIUM
              </p>
              <h2 className="font-poster text-lg text-white">
                Podium Resmi — {activeCategoryName}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClearManualPodium}
              className="rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-1.5 text-[11px] font-extrabold text-[#161616] shadow-[2px_2px_0_#161616] cursor-pointer whitespace-nowrap"
            >
              Urut Poin Murni
            </button>
          </div>

          <div className="p-5 space-y-3.5 flex-1">
            {/* Juara 1 */}
            <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-white shadow-[3px_3px_0_#161616]">
              <div className="poster-gold-halftone border-b-2 border-[#161616] px-3.5 py-2 flex items-center justify-between">
                <label
                  htmlFor="pick-juara-1"
                  className="flex items-center gap-1.5 text-xs font-extrabold text-[#161616]"
                >
                  <Crown className="h-4 w-4 text-[#161616]" aria-hidden="true" />
                  <span>Juara 1 · Medali Emas</span>
                </label>
                <span className="font-mono text-[10px] font-extrabold text-[#161616]">RANK #1</span>
              </div>
              <div className="p-3">
                <select
                  id="pick-juara-1"
                  value={podiumFirst}
                  onChange={(e) => handlePodiumSelect(1, e.target.value)}
                  className="w-full rounded-xl border-2 border-[#161616] bg-[#FFFBEB] px-3 py-2.5 text-xs font-bold text-[#161616]"
                >
                  <option value="">— Otomatis dari Poin Tertinggi —</option>
                  {quickPickOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Juara 2 */}
            <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-white shadow-[3px_3px_0_#161616]">
              <div className="poster-silver-bevel border-b-2 border-[#161616] px-3.5 py-2 flex items-center justify-between">
                <label
                  htmlFor="pick-juara-2"
                  className="flex items-center gap-1.5 text-xs font-extrabold text-[#161616]"
                >
                  <Medal className="h-4 w-4 text-[#334155]" aria-hidden="true" />
                  <span>Juara 2 · Medali Perak</span>
                </label>
                <span className="font-mono text-[10px] font-extrabold text-[#334155]">RANK #2</span>
              </div>
              <div className="p-3">
                <select
                  id="pick-juara-2"
                  value={podiumSecond}
                  onChange={(e) => handlePodiumSelect(2, e.target.value)}
                  className="w-full rounded-xl border-2 border-[#161616] bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#161616]"
                >
                  <option value="">— Otomatis dari Peringkat #2 —</option>
                  {quickPickOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Juara 3 */}
            <div className="overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-white shadow-[3px_3px_0_#161616]">
              <div className="poster-bronze-halftone border-b-2 border-[#161616] px-3.5 py-2 flex items-center justify-between text-white">
                <label
                  htmlFor="pick-juara-3"
                  className="flex items-center gap-1.5 text-xs font-extrabold text-white"
                >
                  <Award className="h-4 w-4 text-[#FFD426]" aria-hidden="true" />
                  <span>Juara 3 · Medali Perunggu</span>
                </label>
                <span className="font-mono text-[10px] font-extrabold text-[#FFF7ED]">RANK #3</span>
              </div>
              <div className="p-3">
                <select
                  id="pick-juara-3"
                  value={podiumThird}
                  onChange={(e) => handlePodiumSelect(3, e.target.value)}
                  className="w-full rounded-xl border-2 border-[#161616] bg-[#FFF7ED] px-3 py-2.5 text-xs font-bold text-[#161616]"
                >
                  <option value="">— Otomatis dari Peringkat #3 —</option>
                  {quickPickOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live 3-Column Championship Podium Stage Preview + Enroll Verified Participant */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4">
          <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[6px_6px_0_#161616]">
            <div className="poster-sunburst p-5 text-white space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                    PRATINJAU LANGSUNG LEADERBOARD PUBLIK
                  </p>
                  <h3 className="font-poster poster-title-shadow text-xl text-white">
                    Podium Juara {activeCategoryName}
                  </h3>
                </div>
                <span className="rounded-lg border-2 border-[#161616] bg-[#FFD426] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
                  TOP 3
                </span>
              </div>

              {/* 3-Column Championship Podium Stage */}
              <div className="grid grid-cols-3 gap-2.5 items-end pt-2">
                {podiumOrder.map(({ rank, item }) => {
                  const stageStyle =
                    rank === 1
                      ? 'poster-gold-halftone min-h-[178px] text-[#161616]'
                      : rank === 2
                      ? 'poster-silver-bevel min-h-[148px] text-[#161616]'
                      : 'poster-bronze-halftone min-h-[132px] text-white';
                  const numeralStyle =
                    rank === 1
                      ? 'podium-numeral-gold'
                      : rank === 2
                      ? 'podium-numeral-silver'
                      : 'podium-numeral-bronze';
                  return (
                    <div
                      key={item.player.registration_code}
                      className={`trading-card-3d rounded-2xl border-[3px] border-[#161616] p-3 shadow-[4px_4px_0_#161616] flex flex-col justify-between text-center ${stageStyle}`}
                    >
                      <div className="flex flex-col items-center">
                        <span
                          className={`podium-numeral-3d font-poster text-3xl leading-none ${numeralStyle}`}
                        >
                          {rank}
                        </span>
                        <p className="mt-2 text-xs font-extrabold leading-tight line-clamp-2">
                          {item.player.participant_name}
                        </p>
                        <p
                          className={`mt-0.5 text-[10px] font-semibold line-clamp-1 ${
                            rank === 3 ? 'text-white/85' : 'text-[#161616]/75'
                          }`}
                        >
                          {item.player.institution}
                        </p>
                      </div>

                      <div className="mt-2.5 rounded-xl border-2 border-[#161616] bg-white px-2 py-1 text-[#161616]">
                        <p className="font-mono tabular-nums text-xs font-extrabold text-[#1560DB]">
                          {item.stats.points.toFixed(1)} pt
                        </p>
                        <p className="font-mono tabular-nums text-[9px] font-bold text-[#161616]/65">
                          BH {item.player.buchholz.toFixed(1)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Add Verified Registrant into Standings */}
          <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[6px_6px_0_#161616]">
            <div className="poster-lime-halftone border-b-[2.5px] border-[#161616] px-5 py-3 flex items-center gap-2 text-xs font-extrabold text-[#161616]">
              <UserPlus className="h-4 w-4 text-[#161616]" aria-hidden="true" />
              <span>Masukkan Peserta Terverifikasi ke Klasemen</span>
            </div>
            <div className="p-4">
              {unEnrolledVerified.length === 0 ? (
                <p className="text-xs font-semibold text-[#161616]/75">
                  Semua peserta berstatus <span className="font-extrabold text-[#15803D]">Terverifikasi</span> pada kategori {activeCategoryName} sudah berada dalam tabel klasemen.
                </p>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <select
                    aria-label="Pilih peserta terverifikasi"
                    value={enrollRegCode}
                    onChange={(e) => setEnrollRegCode(e.target.value)}
                    className="flex-1 rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/70 px-3 py-2 text-xs font-bold text-[#161616]"
                  >
                    <option value="">Pilih peserta terverifikasi...</option>
                    {unEnrolledVerified.map((r) => (
                      <option key={r.registration_code} value={r.registration_code}>
                        {r.participant_name} · {r.registration_code}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!enrollRegCode}
                    onClick={handleEnrollVerifiedParticipant}
                    className="btn-3d btn-3d-gold rounded-xl px-4 py-2 text-xs font-extrabold text-[#161616] cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    + Tambahkan
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FULL SWISS STANDINGS & TIE-BREAK EDITOR TABLE */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-blueprint-blue flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#161616] px-5 py-4 text-white">
          <div>
            <h2 className="font-poster text-lg text-white">
              Editor Lengkap Klasemen 7 Babak &amp; Tie-Break ({sortedPreview.length} Peserta)
            </h2>
            <p className="text-xs font-medium text-white/85">
              Klik kotak babak <span className="font-mono font-extrabold text-[#86EFAC]">M</span> (Menang 1) →{' '}
              <span className="font-mono font-extrabold text-[#FFD426]">S</span> (Seri 0.5) →{' '}
              <span className="font-mono font-extrabold text-[#FCA5A5]">K</span> (Kalah 0) untuk menghitung poin otomatis.
            </p>
          </div>
          {dirty && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#161616] bg-[#FFD426] px-3 py-1.5 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Perubahan belum dipublikasikan
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="poster-gold-halftone border-b-[2.5px] border-[#161616]">
              <tr>
                <th className="px-3 py-3 font-extrabold text-center">Rank</th>
                <th className="px-3 py-3 font-extrabold">Peserta &amp; Institusi</th>
                <th className="px-3 py-3 font-extrabold text-center">7 Babak (Klik Ubah)</th>
                <th className="px-3 py-3 font-extrabold text-center">Poin</th>
                <th className="px-3 py-3 font-extrabold text-center">M-S-K</th>
                <th className="px-3 py-3 font-extrabold text-center">Buchholz</th>
                <th className="px-3 py-3 font-extrabold text-center">SB</th>
                <th className="px-3 py-3 font-extrabold text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#161616]/15">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center font-bold text-[#161616]/60">
                    Memuat data klasemen...
                  </td>
                </tr>
              ) : (
                sortedPreview.map(({ player, stats, pinRank }, idx) => {
                  const rank = idx + 1;
                  const rankBadge =
                    rank === 1
                      ? 'bg-[#FFD426] text-[#161616]'
                      : rank === 2
                      ? 'bg-[#E2E8F0] text-[#161616]'
                      : rank === 3
                      ? 'bg-[#FDBA74] text-[#161616]'
                      : 'bg-white text-[#161616]';
                  return (
                    <tr
                      key={player.registration_code}
                      className={rank <= 3 ? 'bg-[#FFD426]/12' : 'hover:bg-[#F4EFE0]/50'}
                    >
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#161616] font-mono tabular-nums font-extrabold ${rankBadge}`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 min-w-[200px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#161616]">
                            {player.participant_name}
                          </span>
                          {pinRank && (
                            <span className="rounded border border-[#161616] bg-[#FFD426] px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#161616]">
                              PIN JUARA {pinRank}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#161616]/65">
                          <span className="font-mono text-[#1560DB] font-bold">
                            {player.registration_code}
                          </span>{' '}
                          · {player.institution}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {player.round_results.map((r, rIdx) => (
                            <button
                              key={rIdx}
                              type="button"
                              onClick={() => handleCycleRound(player.registration_code, rIdx)}
                              title={`Babak ${rIdx + 1}: klik untuk ganti M/S/K`}
                              className={`h-7 w-7 rounded-md border-2 border-[#161616] font-mono text-[11px] font-extrabold transition-transform active:scale-95 cursor-pointer ${outcomeButtonStyle(
                                r
                              )}`}
                            >
                              {outcomeShortLabel(r)}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-sm font-extrabold text-[#1560DB] whitespace-nowrap">
                        {stats.points.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-[11px] font-bold text-[#161616]/80 whitespace-nowrap">
                        {stats.wins}-{stats.draws}-{stats.losses}
                      </td>
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          aria-label={`Buchholz ${player.participant_name}`}
                          value={player.buchholz}
                          onChange={(e) =>
                            handleTieBreakChange(
                              player.registration_code,
                              'buchholz',
                              e.target.value
                            )
                          }
                          className="w-20 rounded-lg border-2 border-[#161616] bg-white px-2 py-1 text-center font-mono tabular-nums text-xs font-bold text-[#161616]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="100"
                          aria-label={`Sonneborn-Berger ${player.participant_name}`}
                          value={player.sonneborn_berger}
                          onChange={(e) =>
                            handleTieBreakChange(
                              player.registration_code,
                              'sonneborn_berger',
                              e.target.value
                            )
                          }
                          className="w-20 rounded-lg border-2 border-[#161616] bg-white px-2 py-1 text-center font-mono tabular-nums text-xs font-bold text-[#161616]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(player.registration_code)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#161616]/25 text-[#DC2626] hover:border-[#161616] hover:bg-[#FEE2E2] cursor-pointer"
                          aria-label={`Hapus ${player.participant_name} dari klasemen`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
