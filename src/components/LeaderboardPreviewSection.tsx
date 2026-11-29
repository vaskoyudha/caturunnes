import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { LeaderboardResponse } from '../types/simpel';
import { simpelApi } from '../lib/api';
import { ChampionshipPodiumStage } from './ChampionshipPodiumStage';

interface LeaderboardPreviewSectionProps {
  selectedCategoryId: number;
  onSelectCategory?: (categoryId: number) => void;
  onOpenFullLeaderboard: (categoryId: number) => void;
}

function formatScore(val: number): string {
  return val.toFixed(1);
}

function formatSb(val: number): string {
  return Number.isInteger(val) ? val.toFixed(1) : val.toFixed(2).replace(/0$/, '');
}

export function LeaderboardPreviewSection({
  selectedCategoryId,
  onSelectCategory,
  onOpenFullLeaderboard,
}: LeaderboardPreviewSectionProps) {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [activeCatId, setActiveCatId] = useState<number>(selectedCategoryId || 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCategoryId && selectedCategoryId !== activeCatId) {
      setActiveCatId(selectedCategoryId);
    }
  }, [selectedCategoryId]);

  const fetchStandings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await simpelApi.getLeaderboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat klasemen sementara.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStandings();
  }, []);

  const activeCategorySummary = useMemo(
    () =>
      data?.categories.find((c) => c.category_id === activeCatId) ??
      data?.categories[0] ??
      null,
    [data, activeCatId]
  );

  const categoryEntries = useMemo(() => {
    if (!data) return [];
    return data.standings[activeCatId] ?? [];
  }, [data, activeCatId]);

  const topThree = categoryEntries.slice(0, 3);
  const topFive = categoryEntries.slice(0, 5);

  const handleCategorySwitch = (catId: number) => {
    setActiveCatId(catId);
    onSelectCategory?.(catId);
  };

  return (
    <section
      id="leaderboard"
      className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-14"
      aria-labelledby="leaderboard-preview-heading"
    >
      {/* Top Poster Header Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div className="space-y-2">
          <div className="inline-flex overflow-hidden rounded-full border-[3.5px] border-[#161616] shadow-[5px_5px_0_#161616]">
            <span className="bg-[#FFD426] px-5 sm:px-6 py-2 font-poster text-base sm:text-xl text-[#161616]">
              KLASEMEN
            </span>
            <span className="border-l-[3px] border-[#161616] poster-blueprint-blue px-5 sm:px-6 py-2 font-poster poster-item-outline text-base sm:text-xl text-white">
              TURNAMEN
            </span>
          </div>
          <h2
            id="leaderboard-preview-heading"
            className="sr-only"
          >
            Klasemen Resmi Kejuaraan Catur UNNES 2026
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#161616]/80">
            {data
              ? `Babak ${data.current_round} dari ${data.total_rounds} · ${data.time_control} · Tie-break Buchholz & Sonneborn-Berger`
              : 'Klasemen Sistem Swiss 7 Babak · Rapid 15+5 · Standar PERCASI'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenFullLeaderboard(activeCatId)}
          className="btn-3d btn-3d-blue inline-flex items-center justify-center gap-2 self-start md:self-auto rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer"
        >
          <Trophy className="h-4 w-4 text-[#FFD426]" aria-hidden="true" />
          <span>Buka Halaman Klasemen</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Category Switcher Tabs */}
      {data && data.categories.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2.5 mb-7"
          role="tablist"
          aria-label="Pilih kategori klasemen"
        >
          {data.categories.map((cat) => {
            const isSelected = cat.category_id === activeCatId;
            return (
              <button
                key={cat.category_id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleCategorySwitch(cat.category_id)}
                className={`poster-btn inline-flex items-center gap-2 rounded-xl border-[2.5px] border-[#161616] px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                  isSelected
                    ? 'poster-blueprint-blue text-white shadow-[4px_4px_0_#161616]'
                    : 'bg-white text-[#161616] shadow-[2px_2px_0_#161616] hover:bg-[#FFD426]/40'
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
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-6" aria-busy="true">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-2xl border-[3px] border-[#161616] bg-white/80 shadow-[5px_5px_0_#161616]"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border-[3px] border-[#161616] bg-white/80 shadow-[6px_6px_0_#161616]" />
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-6 text-center shadow-[6px_6px_0_#161616]">
          <p className="text-sm font-extrabold text-[#E84118]">{error}</p>
          <button
            type="button"
            onClick={fetchStandings}
            className="btn-3d btn-3d-gold mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang Klasemen</span>
          </button>
        </div>
      )}

      {/* Loaded Content: Animated Stepped 3D Block Podium + Compact Top 5 Table */}
      {!loading && !error && data && (
        <div className="space-y-8">
          {/* Animated Stepped 3D Block Podium with Custom Chess Trophies & Crown */}
          {topThree.length === 3 && (
            <ChampionshipPodiumStage
              entries={topThree}
              categoryKey={activeCatId}
              variant="preview"
            />
          )}

          {/* Compact Top 5 Swiss Standings Table */}
          <div className="overflow-hidden rounded-2xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
            {/* Chess-Checkered Poster Top Trim */}
            <div
              className="h-3 w-full border-b-[3px] border-[#161616] poster-chess-stripe"
              aria-hidden="true"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#161616] bg-[#14171F] px-5 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="font-poster text-sm sm:text-base tracking-wide text-[#FFD426]">
                  TOP 5 KLASEMEN · {activeCategorySummary?.category_name.toUpperCase()}
                </span>
              </div>
              <span className="font-mono text-[11px] font-bold text-[#F4EFE0]/75">
                Urutan Tie-Break: Poin → BH → SB
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
                <thead className="border-b-[2.5px] border-[#161616] bg-[#F4EFE0] font-mono text-[11px] uppercase text-[#161616]">
                  <tr>
                    <th className="px-4 py-3 font-extrabold w-16 text-center">Pos</th>
                    <th className="px-4 py-3 font-extrabold">Peserta &amp; Instansi</th>
                    <th className="px-4 py-3 font-extrabold text-right">Rating</th>
                    <th className="px-4 py-3 font-extrabold text-center">M-S-K</th>
                    <th className="px-4 py-3 font-extrabold text-right bg-[#FFD426]/30">Poin</th>
                    <th className="px-4 py-3 font-extrabold text-right">BH</th>
                    <th className="px-4 py-3 font-extrabold text-right">SB</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#161616]/10">
                  {topFive.map((row) => {
                    const rankAccent =
                      row.rank === 1
                        ? 'border-l-[5px] border-l-[#FFD426]'
                        : row.rank === 2
                        ? 'border-l-[5px] border-l-[#1560DB]'
                        : row.rank === 3
                        ? 'border-l-[5px] border-l-[#D97706]'
                        : 'border-l-[5px] border-l-transparent';

                    const badgeStyle =
                      row.rank === 1
                        ? 'bg-[#FFD426] text-[#161616]'
                        : row.rank === 2
                        ? 'bg-[#E5E7EB] text-[#161616]'
                        : row.rank === 3
                        ? 'bg-[#F59E0B] text-[#161616]'
                        : 'bg-[#F4EFE0] text-[#161616]';

                    return (
                      <tr
                        key={row.registration_code}
                        className={`odd:bg-white even:bg-[#F4EFE0]/45 hover:bg-[#FFD426]/15 transition-colors ${rankAccent}`}
                      >
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#161616] font-mono text-xs font-extrabold tabular-nums ${badgeStyle}`}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {row.chess_title && (
                              <span className="rounded border border-[#161616] bg-[#1560DB] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                                {row.chess_title}
                              </span>
                            )}
                            <span className="font-extrabold text-[#161616]">
                              {row.participant_name}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-[#161616]/65">
                            {row.institution} ·{' '}
                            <span className="font-mono">{row.registration_code}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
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
                        <td className="px-4 py-3 text-center font-mono text-xs font-bold tabular-nums text-[#161616]/80">
                          {row.wins}-{row.draws}-{row.losses}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-sm sm:text-base font-extrabold tabular-nums text-[#1560DB] bg-[#FFD426]/15">
                          {formatScore(row.points)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#161616]">
                          {formatScore(row.buchholz)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#161616]/85">
                          {formatSb(row.sonneborn_berger)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Action Strip Directing to Dedicated /leaderboard Route */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t-[2.5px] border-[#161616] bg-[#EAE2CC] px-5 py-3.5">
              <p className="text-xs font-bold text-[#161616]/80">
                Menampilkan <span className="font-extrabold text-[#161616]">5 teratas</span> dari{' '}
                <span className="font-mono font-extrabold text-[#1560DB]">
                  {categoryEntries.length} peserta
                </span>{' '}
                kategori {activeCategorySummary?.category_name}.
              </p>

              <button
                type="button"
                onClick={() => onOpenFullLeaderboard(activeCatId)}
                className="btn-3d btn-3d-vermilion inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer"
              >
                <span>Lihat Klasemen Lengkap &amp; Cari Peserta</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
