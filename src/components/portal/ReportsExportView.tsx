import { useCallback, useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import {
  CategoryWithQuota,
  PublicUser,
  RegistrationDetail,
  statusToShortIndonesian,
} from '../../types/simpel';
import { simpelApi } from '../../lib/api';
import { formatRupiah } from '../../data/tournamentData';
import { PrivateFilePreviewModal } from './PrivateFilePreviewModal';

interface ReportsExportViewProps {
  user: PublicUser;
  categories: CategoryWithQuota[];
  onNotify: (message: string) => void;
}

export function ReportsExportView({
  user,
  categories,
  onNotify,
}: ReportsExportViewProps) {
  const canSeeParticipants =
    user.role === 'ADMIN' ||
    user.role === 'KESTARI' ||
    user.role === 'KETUA_PELAKSANA' ||
    user.role === 'TIM_PERTANDINGAN';
  const canSeePayments =
    user.role === 'ADMIN' ||
    user.role === 'BENDAHARA' ||
    user.role === 'KETUA_PELAKSANA';
  const canExportCsv =
    user.role === 'ADMIN' ||
    user.role === 'KESTARI' ||
    user.role === 'KETUA_PELAKSANA' ||
    user.role === 'TIM_PERTANDINGAN';
  const canViewPaymentProof =
    user.role === 'ADMIN' || user.role === 'BENDAHARA';
  const isTimPertandingan = user.role === 'TIM_PERTANDINGAN';

  const [activeTab, setActiveTab] = useState<'participants' | 'payments'>(
    canSeeParticipants ? 'participants' : 'payments'
  );

  // Participants report state (UC-14)
  const [participants, setParticipants] = useState<RegistrationDetail[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>(
    isTimPertandingan ? 'Terverifikasi' : 'ALL'
  );
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [loadingPart, setLoadingPart] = useState(false);

  // Payments report state (UC-15)
  const [payments, setPayments] = useState<RegistrationDetail[]>([]);
  const [paySummary, setPaySummary] = useState({
    approved_count: 0,
    pending_count: 0,
    revision_count: 0,
    total_approved_amount: 0,
  });
  const [loadingPay, setLoadingPay] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [previewReq, setPreviewReq] = useState<{
    kind: 'document' | 'payment';
    id: number;
    title: string;
    fileName: string;
  } | null>(null);

  const loadParticipants = useCallback(async () => {
    if (!canSeeParticipants) return;
    setLoadingPart(true);
    try {
      const res = await simpelApi.getParticipantsReport({
        category_id: categoryFilter === 'ALL' ? undefined : Number(categoryFilter),
        status_akhir: isTimPertandingan
          ? 'Terverifikasi'
          : statusFilter === 'ALL'
          ? undefined
          : statusFilter,
        sort: sortBy,
      });
      setParticipants(res.participants);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat rekap peserta.');
    } finally {
      setLoadingPart(false);
    }
  }, [canSeeParticipants, categoryFilter, statusFilter, sortBy, isTimPertandingan, onNotify]);

  const loadPayments = useCallback(async () => {
    if (!canSeePayments) return;
    setLoadingPay(true);
    try {
      const res = await simpelApi.getPaymentsReport();
      setPayments(res.payments);
      setPaySummary(res.summary);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat rekap pembayaran.');
    } finally {
      setLoadingPay(false);
    }
  }, [canSeePayments, onNotify]);

  useEffect(() => {
    if (activeTab === 'participants') loadParticipants();
    else loadPayments();
  }, [activeTab, loadParticipants, loadPayments]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const filename = await simpelApi.downloadCsv({
        category_id: categoryFilter === 'ALL' ? undefined : Number(categoryFilter),
        status_akhir: isTimPertandingan
          ? 'Terverifikasi'
          : statusFilter === 'ALL'
          ? undefined
          : statusFilter,
      });
      onNotify(`File ${filename} siap diimpor ke Swiss-Manager.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Role-Aware Tabs */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-sunburst px-5 py-6 sm:px-7 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#FFD426]">
              {isTimPertandingan
                ? 'SWISS-MANAGER EXPORT · TIM PERTANDINGAN'
                : 'REKAPITULASI & EKSPOR DATA RESMI'}
            </p>
            <h1 className="font-poster poster-title-shadow text-2xl sm:text-3xl text-white leading-tight">
              {isTimPertandingan
                ? 'Daftar Final Peserta & Ekspor CSV Swiss-Manager'
                : 'Laporan Rekapitulasi & Ekspor CSV'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90">
              {isTimPertandingan
                ? 'Akses khusus Tim Pertandingan: hanya menampilkan dan mengekspor peserta berstatus akhir Terverifikasi.'
                : 'Seluruh tabel rekap dihitung langsung dari data transaksi terbaru tanpa entri manual.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canSeeParticipants && canSeePayments && (
              <div className="inline-flex rounded-xl border-[2.5px] border-[#161616] bg-[#EAE2CC] p-1 gap-1 shadow-[3px_3px_0_#161616]">
                <button
                  type="button"
                  onClick={() => setActiveTab('participants')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                    activeTab === 'participants'
                      ? 'bg-[#161616] text-[#FFD426]'
                      : 'text-[#161616] hover:bg-white/70'
                  }`}
                >
                  Rekap Peserta
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('payments')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                    activeTab === 'payments'
                      ? 'bg-[#161616] text-[#FFD426]'
                      : 'text-[#161616] hover:bg-white/70'
                  }`}
                >
                  Rekap Pembayaran
                </button>
              </div>
            )}

            {canExportCsv && activeTab === 'participants' && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportCsv}
                className="btn-3d btn-3d-lime inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#161616] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{exporting ? 'Menyiapkan CSV...' : 'Ekspor CSV (Swiss-Manager)'}</span>
              </button>
            )}
          </div>
        </div>
        <div className="poster-chess-stripe h-3 w-full border-t-[2.5px] border-[#161616]" />
      </div>

      {/* TAB 1: REKAP PESERTA (UC-14 & UC-16) */}
      {activeTab === 'participants' && canSeeParticipants && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#161616] bg-[#EAE2CC] px-4 py-3.5 shadow-[5px_5px_0_#161616]">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter kategori rekap"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border-2 border-[#161616] bg-white px-3 py-2 text-xs font-extrabold text-[#161616]"
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name}
                  </option>
                ))}
              </select>

              {!isTimPertandingan ? (
                <select
                  aria-label="Filter status akhir rekap"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border-2 border-[#161616] bg-white px-3 py-2 text-xs font-extrabold text-[#161616]"
                >
                  <option value="ALL">Semua Status Akhir</option>
                  <option value="Terverifikasi">Terverifikasi</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                </select>
              ) : (
                <span className="rounded-lg border-2 border-[#161616] bg-[#41CC2B] px-3 py-1.5 font-mono text-xs font-extrabold text-[#161616]">
                  Filter Terkunci: Hanya Terverifikasi
                </span>
              )}

              <select
                aria-label="Urutkan rekap"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'date' | 'name')}
                className="rounded-xl border-2 border-[#161616] bg-white px-3 py-2 text-xs font-extrabold text-[#161616]"
              >
                <option value="date">Urutkan: Waktu Daftar</option>
                <option value="name">Urutkan: Nama Peserta (A–Z)</option>
              </select>
            </div>

            <span className="rounded-lg border-2 border-[#161616] bg-white px-3 py-1.5 font-mono tabular-nums text-xs font-extrabold text-[#1560DB]">
              Menampilkan {participants.length} baris
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="poster-gold-halftone border-b-[2.5px] border-[#161616]">
                  <tr>
                    <th className="px-3.5 py-3 font-extrabold">No</th>
                    <th className="px-3.5 py-3 font-extrabold">Kode Registrasi</th>
                    <th className="px-3.5 py-3 font-extrabold">Nama Peserta</th>
                    <th className="px-3.5 py-3 font-extrabold">Asal Institusi</th>
                    <th className="px-3.5 py-3 font-extrabold">Kategori</th>
                    <th className="px-3.5 py-3 font-extrabold">Rating</th>
                    <th className="px-3.5 py-3 font-extrabold">Status Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#161616]/15">
                  {loadingPart ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center font-bold text-[#161616]/60">
                        Memuat rekap peserta...
                      </td>
                    </tr>
                  ) : participants.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center font-bold text-[#161616]/60">
                        Tidak ada data peserta yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    participants.map((p, idx) => (
                      <tr key={p.registration_id} className="hover:bg-[#F4EFE0]/50">
                        <td className="px-3.5 py-2.5 font-mono tabular-nums font-bold">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-bold whitespace-nowrap">
                          {p.registration_code}
                        </td>
                        <td className="px-3.5 py-2.5 font-extrabold text-[#161616]">
                          {p.participant_name}
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-[#161616]/85">
                          {p.institution}
                        </td>
                        <td className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                          {p.category_name}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums whitespace-nowrap">
                          {p.chess_rating !== null
                            ? `${p.chess_rating} (${p.rating_source ?? '–'})`
                            : '–'}
                        </td>
                        <td
                          className={`px-3.5 py-2.5 font-extrabold whitespace-nowrap ${
                            p.status_akhir === 'Terverifikasi'
                              ? 'text-[#16A34A]'
                              : p.status_akhir === 'Perlu Perbaikan'
                              ? 'text-[#DC2626]'
                              : 'text-[#B45309]'
                          }`}
                        >
                          {p.status_akhir}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs font-medium text-[#161616]/75">
            Kolom CSV UTF-8 (Tabel 4.6):{' '}
            <span className="font-mono">
              registration_code, participant_name, institution, category_name, chess_rating, rating_source, status_akhir
            </span>
          </p>
        </div>
      )}

      {/* TAB 2: REKAP PEMBAYARAN (UC-15) */}
      {activeTab === 'payments' && canSeePayments && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="trading-card-3d poster-lime-halftone rounded-2xl border-[3.5px] border-[#161616] p-4 shadow-[6px_6px_0_#161616]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616]">
                Disetujui
              </p>
              <p className="mt-1 font-poster tabular-nums text-3xl text-[#161616]">
                {paySummary.approved_count}
              </p>
            </div>
            <div className="trading-card-3d poster-gold-halftone rounded-2xl border-[3.5px] border-[#161616] p-4 shadow-[6px_6px_0_#161616]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#161616]">
                Menunggu Verifikasi
              </p>
              <p className="mt-1 font-poster tabular-nums text-3xl text-[#161616]">
                {paySummary.pending_count}
              </p>
            </div>
            <div className="trading-card-3d poster-coral-halftone rounded-2xl border-[3.5px] border-[#161616] p-4 text-white shadow-[6px_6px_0_#161616]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#FFE4E6]">
                Perlu Perbaikan
              </p>
              <p className="mt-1 font-poster poster-title-shadow tabular-nums text-3xl text-white">
                {paySummary.revision_count}
              </p>
            </div>
            <div className="trading-card-3d poster-blueprint-blue rounded-2xl border-[3.5px] border-[#161616] p-4 text-white shadow-[6px_6px_0_#161616]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-blue-100">
                Penerimaan Sah
              </p>
              <p className="mt-1 font-poster poster-title-shadow tabular-nums text-2xl sm:text-3xl text-[#FFD426]">
                {formatRupiah(paySummary.total_approved_amount)}
              </p>
            </div>
          </div>

          <p className="text-xs font-semibold text-[#161616]/75">
            Total penerimaan dihitung dari <span className="font-mono font-extrabold text-[#161616]">SUM(payments.amount)</span> dengan <span className="font-mono font-extrabold text-[#15803D]">payment_status = APPROVED</span> dan tidak diartikan sebagai saldo rekening bank.
          </p>

          <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="poster-gold-halftone border-b-[2.5px] border-[#161616]">
                  <tr>
                    <th className="px-3.5 py-3 font-extrabold">Kode Registrasi</th>
                    <th className="px-3.5 py-3 font-extrabold">Nama Peserta</th>
                    <th className="px-3.5 py-3 font-extrabold">Kategori</th>
                    <th className="px-3.5 py-3 font-extrabold text-right">Nominal</th>
                    <th className="px-3.5 py-3 font-extrabold">Tanggal Unggah</th>
                    <th className="px-3.5 py-3 font-extrabold">Status</th>
                    <th className="px-3.5 py-3 font-extrabold">Verifikator</th>
                    {canViewPaymentProof && (
                      <th className="px-3.5 py-3 font-extrabold text-right">Bukti</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#161616]/15">
                  {loadingPay ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center font-bold text-[#161616]/60">
                        Memuat rekap pembayaran...
                      </td>
                    </tr>
                  ) : (
                    payments.map((reg) => {
                      const pay = reg.payment!;
                      return (
                        <tr key={pay.payment_id} className="hover:bg-[#F4EFE0]/50">
                          <td className="px-3.5 py-2.5 font-mono font-bold whitespace-nowrap">
                            {reg.registration_code}
                          </td>
                          <td className="px-3.5 py-2.5 font-extrabold text-[#161616]">
                            {reg.participant_name}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                            {reg.category_name}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums font-extrabold text-right whitespace-nowrap">
                            {formatRupiah(pay.amount)}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums whitespace-nowrap">
                            {new Date(pay.uploaded_at).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 font-extrabold whitespace-nowrap ${
                              pay.payment_status === 'APPROVED'
                                ? 'text-[#16A34A]'
                                : pay.payment_status === 'NEEDS_REVISION'
                                ? 'text-[#DC2626]'
                                : 'text-[#B45309]'
                            }`}
                          >
                            {statusToShortIndonesian(pay.payment_status)}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-[#161616]/80">
                            {pay.verified_by_name ?? '–'}
                          </td>
                          {canViewPaymentProof && (
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewReq({
                                    kind: 'payment',
                                    id: pay.payment_id,
                                    title: `Bukti Pembayaran — ${reg.participant_name}`,
                                    fileName: pay.original_name,
                                  })
                                }
                                className="inline-flex items-center gap-1 font-extrabold text-[#1560DB] hover:underline cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Lihat</span>
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <PrivateFilePreviewModal
        request={previewReq}
        onClose={() => setPreviewReq(null)}
      />
    </div>
  );
}
