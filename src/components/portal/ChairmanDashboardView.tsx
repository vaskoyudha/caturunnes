import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, TrendingUp } from 'lucide-react';
import { DashboardResponse } from '../../types/simpel';
import { simpelApi } from '../../lib/api';
import { formatRupiah } from '../../data/tournamentData';

interface ChairmanDashboardViewProps {
  onNotify: (message: string) => void;
}

export function ChairmanDashboardView({ onNotify }: ChairmanDashboardViewProps) {
  const [daysFilter, setDaysFilter] = useState<number>(0); // 0 = all dates
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await simpelApi.getDashboard(daysFilter > 0 ? daysFilter : undefined);
      setData(res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }, [daysFilter, onNotify]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const file = await simpelApi.downloadCsv();
      onNotify(`Berhasil mengunduh ${file}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor CSV.');
    } finally {
      setExporting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-10 text-center text-sm font-bold text-[#161616]/70">
        Memuat ringkasan dashboard Ketua Pelaksana...
      </div>
    );
  }

  if (!data) return null;

  const maxCategoryCount = Math.max(
    1,
    ...data.categories.map((c) => c.terdaftar)
  );

  // SVG line chart coordinates for Perkembangan Pendaftaran Harian
  const trendPoints = data.daily_trend;
  const maxDaily = Math.max(4, ...trendPoints.map((p) => p.count));
  const chartW = 460;
  const chartH = 160;
  const padX = 32;
  const padY = 20;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;

  const plotted = trendPoints.map((pt, idx) => {
    const x =
      trendPoints.length === 1
        ? chartW / 2
        : padX + (idx / (trendPoints.length - 1)) * usableW;
    const y = padY + usableH - (pt.count / maxDaily) * usableH;
    return { ...pt, x, y };
  });

  const polylineStr = plotted.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    plotted.length > 0
      ? `${padX},${padY + usableH} ${polylineStr} ${
          plotted[plotted.length - 1].x
        },${padY + usableH}`
      : '';

  const barColors = [
    'bg-[#1560DB]',
    'bg-[#E45858]',
    'bg-[#41CC2B]',
    'bg-[#FFD426]',
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar: Sunburst Championship Banner + Period Filter + Export CSV (WF-05) */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-sunburst px-5 py-6 sm:px-7 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#FFD426]">
              EXECUTIVE MONITORING · KETUA PELAKSANA
            </p>
            <h1 className="font-poster poster-title-shadow text-2xl sm:text-3xl text-white">
              Dashboard Pendaftaran (MIS)
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90">
              {data.competition.competition_name} · Dihitung langsung dari transaksi basis data secara real-time
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter periode pendaftaran"
              value={daysFilter}
              onChange={(e) => setDaysFilter(Number(e.target.value))}
              className="rounded-xl border-[2.5px] border-[#161616] bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616]"
            >
              <option value={0}>Semua Periode</option>
              <option value={7}>7 Hari Terakhir</option>
              <option value={3}>3 Hari Terakhir</option>
            </select>

            <button
              type="button"
              disabled={exporting}
              onClick={handleExportCsv}
              className="btn-3d btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#161616] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{exporting ? 'Mengekspor...' : 'Ekspor CSV'}</span>
            </button>
          </div>
        </div>
        <div className="poster-chess-stripe h-3 w-full border-t-[2.5px] border-[#161616]" />
      </div>

      {/* 4 Core KPI Indicators (Tabel 4.2) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="trading-card-3d poster-blueprint-blue rounded-2xl border-[3.5px] border-[#161616] p-5 text-white shadow-[6px_6px_0_#161616]">
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#FFD426]">
            Total Pendaftar
          </p>
          <p className="mt-1.5 font-poster poster-title-shadow tabular-nums text-4xl text-white">
            {data.summary.total_pendaftar}
          </p>
          <p className="mt-1.5 text-[11px] font-bold text-white/90">
            Sisa kuota: {data.summary.sisa_kuota} / {data.summary.total_kuota}
          </p>
        </div>

        <div className="trading-card-3d poster-lime-halftone rounded-2xl border-[3.5px] border-[#161616] p-5 text-[#161616] shadow-[6px_6px_0_#161616]">
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616]">
            Terverifikasi
          </p>
          <p className="mt-1.5 font-poster tabular-nums text-4xl text-[#161616]">
            {data.summary.terverifikasi}
          </p>
          <p className="mt-1.5 text-[11px] font-bold text-[#161616]/85">
            Administrasi + Pembayaran disetujui
          </p>
        </div>

        <div className="trading-card-3d poster-gold-halftone rounded-2xl border-[3.5px] border-[#161616] p-5 text-[#161616] shadow-[6px_6px_0_#161616]">
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616]">
            Menunggu Verifikasi
          </p>
          <p className="mt-1.5 font-poster tabular-nums text-4xl text-[#161616]">
            {data.summary.menunggu_verifikasi}
          </p>
          <p className="mt-1.5 text-[11px] font-bold text-[#161616]/85">
            Minimal satu komponen menunggu
          </p>
        </div>

        <div className="trading-card-3d poster-coral-halftone rounded-2xl border-[3.5px] border-[#161616] p-5 text-white shadow-[6px_6px_0_#161616]">
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#FFE4E6]">
            Perlu Perbaikan
          </p>
          <p className="mt-1.5 font-poster poster-title-shadow tabular-nums text-4xl text-white">
            {data.summary.perlu_perbaikan}
          </p>
          <p className="mt-1.5 text-[11px] font-bold text-white/90">
            Administrasi / pembayaran ditandai revisi
          </p>
        </div>
      </div>

      {/* Charts Row: Category Distribution & Daily Registration Trend (KF-17) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Horizontal Bar Chart */}
        <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[6px_6px_0_#161616]">
          <div className="poster-gold-halftone border-b-[2.5px] border-[#161616] px-5 py-3.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-poster text-base text-[#161616]">
                Distribusi Peserta per Kategori
              </h2>
              <p className="text-[11px] font-bold text-[#161616]/75">
                Jumlah pendaftaran tersimpan per kategori
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-[#161616]" aria-hidden="true" />
          </div>

          <div className="p-5 space-y-4">
            {data.categories.map((cat, idx) => {
              const pct = Math.round((cat.terdaftar / maxCategoryCount) * 100);
              const fillClass = barColors[idx % barColors.length];
              return (
                <div key={cat.category_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-[#161616]">{cat.category_name}</span>
                    <span className="font-mono tabular-nums text-[#1560DB]">
                      {cat.terdaftar} pendaftar · {cat.terverifikasi} sah
                    </span>
                  </div>
                  <div className="h-6 w-full overflow-hidden rounded-xl border-2 border-[#161616] bg-[#F4EFE0] p-0.5">
                    <div
                      className={`h-full rounded-lg border border-[#161616]/30 transition-all duration-300 ${fillClass}`}
                      style={{ width: `${Math.max(5, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Trend SVG Line Chart */}
        <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[6px_6px_0_#161616]">
          <div className="poster-blueprint-blue border-b-[2.5px] border-[#161616] px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-poster text-base text-white flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-[#FFD426]" aria-hidden="true" />
                <span>Perkembangan Pendaftaran Harian</span>
              </h2>
              <p className="text-[11px] font-medium text-white/85">
                Pendaftaran dikelompokkan berdasarkan tanggal daftar
              </p>
            </div>
            <span className="rounded-lg border-2 border-[#161616] bg-[#41CC2B] px-2.5 py-1 font-mono tabular-nums text-xs font-extrabold text-[#161616] shadow-[2px_2px_0_#161616]">
              {formatRupiah(data.summary.total_penerimaan_terverifikasi)}
            </span>
          </div>

          <div className="p-5">

          {plotted.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-[#161616]/30 text-xs font-bold text-[#161616]/60">
              Belum ada pendaftaran pada rentang periode ini.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH + 24}`}
                className="w-full h-auto"
                role="img"
                aria-label="Grafik perkembangan pendaftaran harian"
              >
                {/* Horizontal Reference Lines */}
                {[0, 0.5, 1].map((ratio, idx) => {
                  const y = padY + usableH * (1 - ratio);
                  const val = Math.round(maxDaily * ratio);
                  return (
                    <g key={idx}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke="#161616"
                        strokeOpacity="0.14"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={padX - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="#161616"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                <polygon points={areaStr} fill="#1560DB" fillOpacity="0.14" />

                {/* Connecting Line */}
                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="#1560DB"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* Data Points & Labels */}
                {plotted.map((p) => (
                  <g key={p.date}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="5"
                      fill="#FFD426"
                      stroke="#161616"
                      strokeWidth="2.2"
                    />
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      fill="#161616"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {p.count}
                    </text>
                    <text
                      x={p.x}
                      y={chartH + 10}
                      textAnchor="middle"
                      fill="#161616"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {p.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Ringkasan per Kategori Table (Tabel 4.3) */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-blueprint-blue border-b-[3px] border-[#161616] px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-poster text-lg text-white">
            Ringkasan per Kategori
          </h2>
          <span className="text-xs font-bold text-[#FFD426]">
            Terverifikasi + Menunggu + Perlu Perbaikan = Terdaftar
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="poster-gold-halftone border-b-[2.5px] border-[#161616]">
              <tr>
                <th className="px-4 py-3 font-extrabold">Kategori</th>
                <th className="px-4 py-3 font-extrabold text-right">Kuota</th>
                <th className="px-4 py-3 font-extrabold text-right">Terdaftar</th>
                <th className="px-4 py-3 font-extrabold text-right">Terverifikasi</th>
                <th className="px-4 py-3 font-extrabold text-right">Menunggu</th>
                <th className="px-4 py-3 font-extrabold text-right">Perlu Perbaikan</th>
                <th className="px-4 py-3 font-extrabold text-right">Sisa Kuota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#161616]/15 font-mono tabular-nums">
              {data.categories.map((row) => (
                <tr key={row.category_id} className="hover:bg-[#F4EFE0]/50">
                  <td className="px-4 py-2.5 font-sans font-extrabold text-[#161616]">
                    {row.category_name}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold">{row.quota}</td>
                  <td className="px-4 py-2.5 text-right font-extrabold">{row.terdaftar}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#16A34A]">
                    {row.terverifikasi}
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#B45309]">
                    {row.menunggu}
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#DC2626]">
                    {row.perlu_perbaikan}
                  </td>
                  <td className="px-4 py-2.5 text-right font-extrabold text-[#1560DB]">
                    {row.sisa_kuota}
                  </td>
                </tr>
              ))}
              <tr className="poster-gold-halftone border-t-[2.5px] border-[#161616] font-extrabold">
                <td className="px-4 py-3 font-sans text-[#161616]">Total</td>
                <td className="px-4 py-3 text-right">{data.summary.total_kuota}</td>
                <td className="px-4 py-3 text-right">{data.summary.total_pendaftar}</td>
                <td className="px-4 py-3 text-right text-[#16A34A]">
                  {data.summary.terverifikasi}
                </td>
                <td className="px-4 py-3 text-right text-[#B45309]">
                  {data.summary.menunggu_verifikasi}
                </td>
                <td className="px-4 py-3 text-right text-[#DC2626]">
                  {data.summary.perlu_perbaikan}
                </td>
                <td className="px-4 py-3 text-right text-[#1560DB]">
                  {data.summary.sisa_kuota}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
