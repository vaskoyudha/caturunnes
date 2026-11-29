import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      {/* Top Bar: Title + Period Filter + Export CSV (WF-05) */}
      <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-5 shadow-[5px_5px_0_#161616] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-poster text-xl sm:text-2xl text-[#161616]">
            Dashboard Pendaftaran (MIS)
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#161616]/75">
            {data.competition.competition_name} · Tampilan baca-saja Ketua Pelaksana · Dihitung langsung dari transaksi basis data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter periode pendaftaran"
            value={daysFilter}
            onChange={(e) => setDaysFilter(Number(e.target.value))}
            className="rounded-lg border-2 border-[#161616] bg-[#F4EFE0] px-3 py-2 text-xs font-extrabold text-[#161616]"
          >
            <option value={0}>Semua Periode</option>
            <option value={7}>7 Hari Terakhir</option>
            <option value={3}>3 Hari Terakhir</option>
          </select>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="poster-btn inline-flex items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#161616] px-4 py-2 text-xs font-extrabold text-white shadow-[3px_3px_0_#FFD426] whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exporting ? 'Mengekspor...' : 'Ekspor CSV'}</span>
          </button>
        </div>
      </div>

      {/* 4 Core KPI Indicators (Tabel 4.2) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-4 shadow-[4px_4px_0_#161616]">
          <p className="text-xs font-bold text-[#161616]/70">Total Pendaftar</p>
          <p className="mt-1 font-mono tabular-nums text-3xl font-extrabold text-[#161616]">
            {data.summary.total_pendaftar}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#161616]/65">
            Sisa kuota total: {data.summary.sisa_kuota} / {data.summary.total_kuota}
          </p>
        </div>

        <div className="rounded-2xl border-[3px] border-[#161616] bg-[#41CC2B] p-4 shadow-[4px_4px_0_#161616]">
          <p className="text-xs font-bold text-[#161616]">Terverifikasi</p>
          <p className="mt-1 font-mono tabular-nums text-3xl font-extrabold text-[#161616]">
            {data.summary.terverifikasi}
          </p>
          <p className="mt-1 text-[11px] font-bold text-[#161616]/80">
            Administrasi + Pembayaran disetujui
          </p>
        </div>

        <div className="rounded-2xl border-[3px] border-[#161616] bg-[#FFD426] p-4 shadow-[4px_4px_0_#161616]">
          <p className="text-xs font-bold text-[#161616]">Menunggu Verifikasi</p>
          <p className="mt-1 font-mono tabular-nums text-3xl font-extrabold text-[#161616]">
            {data.summary.menunggu_verifikasi}
          </p>
          <p className="mt-1 text-[11px] font-bold text-[#161616]/80">
            Minimal satu komponen menunggu
          </p>
        </div>

        <div className="rounded-2xl border-[3px] border-[#161616] bg-[#E45858] p-4 text-white shadow-[4px_4px_0_#161616]">
          <p className="text-xs font-bold text-red-100">Perlu Perbaikan</p>
          <p className="mt-1 font-mono tabular-nums text-3xl font-extrabold text-white">
            {data.summary.perlu_perbaikan}
          </p>
          <p className="mt-1 text-[11px] font-bold text-red-100">
            Administrasi / pembayaran ditandai revisi
          </p>
        </div>
      </div>

      {/* Charts Row: Category Distribution & Daily Registration Trend (KF-17) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Horizontal Bar Chart */}
        <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-5 shadow-[5px_5px_0_#161616] space-y-4">
          <div>
            <h2 className="font-poster text-base text-[#161616]">
              Distribusi Peserta per Kategori
            </h2>
            <p className="text-xs font-medium text-[#161616]/65">
              Jumlah pendaftaran tersimpan per kategori (registrations.category_id)
            </p>
          </div>

          <div className="space-y-3.5">
            {data.categories.map((cat) => {
              const pct = Math.round((cat.terdaftar / maxCategoryCount) * 100);
              return (
                <div key={cat.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#161616]">{cat.category_name}</span>
                    <span className="font-mono tabular-nums text-[#1560DB]">
                      {cat.terdaftar} pendaftar ({cat.terverifikasi} terverifikasi)
                    </span>
                  </div>
                  <div className="h-5 w-full overflow-hidden rounded-lg border-2 border-[#161616] bg-[#F4EFE0]">
                    <div
                      className="h-full bg-[#1560DB] transition-all duration-300"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Trend SVG Line Chart */}
        <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-5 shadow-[5px_5px_0_#161616] space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-poster text-base text-[#161616]">
                Perkembangan Pendaftaran Harian
              </h2>
              <p className="text-xs font-medium text-[#161616]/65">
                Jumlah pendaftaran dikelompokkan berdasarkan tanggal registered_at
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-extrabold text-[#16A34A]">
              Penerimaan: {formatRupiah(data.summary.total_penerimaan_terverifikasi)}
            </span>
          </div>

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

      {/* Ringkasan per Kategori Table (Tabel 4.3) */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-[#161616] bg-white shadow-[5px_5px_0_#161616]">
        <div className="border-b-2 border-[#161616] bg-[#EAE2CC] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-poster text-base text-[#161616]">
            Ringkasan per Kategori
          </h2>
          <span className="text-xs font-bold text-[#161616]/70">
            Status akhir tidak tumpang tindih (Terverifikasi + Menunggu + Perlu Perbaikan = Terdaftar)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b-2 border-[#161616] bg-[#F4EFE0]">
              <tr>
                <th className="px-4 py-2.5 font-extrabold">Kategori</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Kuota</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Terdaftar</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Terverifikasi</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Menunggu</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Perlu Perbaikan</th>
                <th className="px-4 py-2.5 font-extrabold text-right">Sisa Kuota</th>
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
              <tr className="border-t-2 border-[#161616] bg-[#FFD426]/45 font-extrabold">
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
