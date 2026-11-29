import { useCallback, useEffect, useState } from 'react';
import {
  CheckCheck,
  CreditCard,
  Eye,
  FileBadge2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  CategoryWithQuota,
  PublicUser,
  RegistrationDetail,
  VerificationStatus,
  statusToShortIndonesian,
} from '../../types/simpel';
import { simpelApi } from '../../lib/api';
import { formatRupiah } from '../../data/tournamentData';
import { PrivateFilePreviewModal } from './PrivateFilePreviewModal';

interface VerificationQueueViewProps {
  user: PublicUser;
  categories: CategoryWithQuota[];
  onNotify: (message: string) => void;
}

function statusTextClass(status: VerificationStatus): string {
  if (status === 'APPROVED') return 'text-[#16A34A]';
  if (status === 'NEEDS_REVISION') return 'text-[#DC2626]';
  return 'text-[#B45309]';
}

function statusBadgeClass(status: VerificationStatus): string {
  if (status === 'APPROVED') {
    return 'bg-[#DCFCE7] text-[#14532D] border-[#161616]';
  }
  if (status === 'NEEDS_REVISION') {
    return 'bg-[#FEE2E2] text-[#991B1B] border-[#161616]';
  }
  return 'bg-[#FEF3C7] text-[#92400E] border-[#161616]';
}

export function VerificationQueueView({
  user,
  categories,
  onNotify,
}: VerificationQueueViewProps) {
  const isAdmin = user.role === 'ADMIN';
  const isKestari = user.role === 'KESTARI';

  const [queue, setQueue] = useState<RegistrationDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Separate decision states so Admin can verify KTP/Identitas and Payment independently or together
  const [adminCheckConfirmed, setAdminCheckConfirmed] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [payCheckConfirmed, setPayCheckConfirmed] = useState(false);
  const [payNote, setPayNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [previewReq, setPreviewReq] = useState<{
    kind: 'document' | 'payment';
    id: number;
    title: string;
    fileName: string;
  } | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await simpelApi.getVerificationQueue({
        category_id: categoryFilter === 'ALL' ? undefined : Number(categoryFilter),
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        q: searchTerm.trim() || undefined,
      });
      setQueue(res.registrations);
      setSelectedId((prev) => {
        if (prev && res.registrations.some((r) => r.registration_id === prev)) {
          return prev;
        }
        return res.registrations[0]?.registration_id ?? null;
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat antrean verifikasi.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, searchTerm, onNotify]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const selectedReg =
    queue.find((r) => r.registration_id === selectedId) ?? queue[0] ?? null;

  useEffect(() => {
    setAdminCheckConfirmed(false);
    setPayCheckConfirmed(false);
    setDecisionError(null);
    if (!selectedReg) {
      setAdminNote('');
      setPayNote('');
      return;
    }
    setAdminNote(selectedReg.admin_note ?? '');
    setPayNote(selectedReg.payment?.payment_note ?? '');
  }, [selectedReg?.registration_id]);

  const handleAdminDecision = async (decision: 'APPROVED' | 'NEEDS_REVISION') => {
    if (!selectedReg) return;
    setDecisionError(null);

    if (decision === 'APPROVED' && !adminCheckConfirmed) {
      setDecisionError(
        'Centang konfirmasi pemeriksaan data identitas & berkas KTP/KTM sebelum menyetujui.'
      );
      return;
    }
    if (decision === 'NEEDS_REVISION' && adminNote.trim().length < 5) {
      setDecisionError(
        'Catatan alasan perbaikan KTP/Identitas wajib diisi minimal 5 karakter.'
      );
      return;
    }

    setBusyAction('admin');
    try {
      const res = await simpelApi.verifyAdmin(
        selectedReg.registration_id,
        decision,
        adminNote.trim()
      );
      onNotify(
        `Identitas/KTP ${res.registration.registration_code} ditetapkan: ${
          decision === 'APPROVED' ? 'Disetujui' : 'Perlu Perbaikan'
        }. Status akhir: ${res.registration.status_akhir}.`
      );
      await loadQueue();
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan identitas.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePaymentDecision = async (decision: 'APPROVED' | 'NEEDS_REVISION') => {
    if (!selectedReg) return;
    setDecisionError(null);

    if (decision === 'APPROVED' && !payCheckConfirmed) {
      setDecisionError(
        'Centang konfirmasi kecocokan screenshot bukti pembayaran sebelum menyetujui pembayaran.'
      );
      return;
    }
    if (decision === 'NEEDS_REVISION' && payNote.trim().length < 5) {
      setDecisionError(
        'Catatan alasan perbaikan bukti pembayaran wajib diisi minimal 5 karakter.'
      );
      return;
    }

    setBusyAction('payment');
    try {
      const res = await simpelApi.verifyPayment(
        selectedReg.registration_id,
        decision,
        payNote.trim(),
        payCheckConfirmed
      );
      onNotify(
        `Pembayaran ${res.registration.registration_code} ditetapkan: ${
          decision === 'APPROVED' ? 'Disetujui' : 'Perlu Perbaikan'
        }. Status akhir: ${res.registration.status_akhir}.`
      );
      await loadQueue();
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan pembayaran.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApproveBoth = async () => {
    if (!selectedReg) return;
    setDecisionError(null);
    setBusyAction('both');
    try {
      await simpelApi.verifyAdmin(
        selectedReg.registration_id,
        'APPROVED',
        adminNote.trim() || 'Identitas & KTP terverifikasi oleh Admin Utama.'
      );
      const payRes = await simpelApi.verifyPayment(
        selectedReg.registration_id,
        'APPROVED',
        payNote.trim() || 'Bukti pembayaran QRIS/Transfer terverifikasi oleh Admin Utama.',
        true
      );
      onNotify(
        `Pendaftaran ${payRes.registration.registration_code} (${payRes.registration.participant_name}) kini berstatus TERVERIFIKASI.`
      );
      await loadQueue();
    } catch (err) {
      setDecisionError(
        err instanceof Error ? err.message : 'Gagal menyetujui KTP dan pembayaran sekaligus.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const verifiedCount = queue.filter((q) => q.status_akhir === 'Terverifikasi').length;
  const pendingCount = queue.filter((q) => q.status_akhir === 'Menunggu Verifikasi').length;
  const revisionCount = queue.filter((q) => q.status_akhir === 'Perlu Perbaikan').length;

  return (
    <div className="space-y-6">
      {/* Championship Header & Filter Command Center */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="poster-sunburst px-5 sm:px-7 py-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFD426]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAdmin
                    ? 'Panel Admin Utama · Verifikasi Identitas & Pembayaran'
                    : isKestari
                    ? 'Panel Kestari · Verifikasi Administrasi'
                    : 'Panel Bendahara · Verifikasi Pembayaran'}
                </span>
              </p>
              <h1 className="mt-1 font-poster poster-title-shadow text-2xl sm:text-3xl text-white">
                Verifikasi Pendaftaran Peserta
              </h1>
              <p className="mt-1 text-xs sm:text-sm font-medium text-blue-100">
                Masuk sebagai <span className="font-extrabold text-[#FFD426]">{user.full_name}</span> · Kejuaraan Catur UNNES 2026
              </p>
            </div>

            {isAdmin ? (
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border-2 border-[#161616] poster-gold-halftone px-3.5 py-2 text-[#161616] shadow-[3px_3px_0_#161616]">
                  <p className="text-[10px] font-extrabold">Menunggu</p>
                  <p className="font-mono tabular-nums text-lg font-extrabold">{pendingCount}</p>
                </div>
                <div className="rounded-xl border-2 border-[#161616] poster-lime-halftone px-3.5 py-2 text-[#161616] shadow-[3px_3px_0_#161616]">
                  <p className="text-[10px] font-extrabold">Terverifikasi</p>
                  <p className="font-mono tabular-nums text-lg font-extrabold">{verifiedCount}</p>
                </div>
                <div className="rounded-xl border-2 border-[#161616] poster-coral-halftone px-3.5 py-2 text-white shadow-[3px_3px_0_#161616]">
                  <p className="text-[10px] font-extrabold">Perbaikan</p>
                  <p className="font-mono tabular-nums text-lg font-extrabold">{revisionCount}</p>
                </div>
              </div>
            ) : (
              <div className="inline-flex rounded-xl border-2 border-[#161616] bg-[#EAE2CC] p-1 gap-1 shadow-[3px_3px_0_#161616]">
                <span
                  className={`rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                    isKestari ? 'bg-[#161616] text-[#FFD426]' : 'text-[#161616]/45'
                  }`}
                >
                  Administrasi (Kestari)
                </span>
                <span
                  className={`rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                    !isKestari ? 'bg-[#161616] text-[#FFD426]' : 'text-[#161616]/45'
                  }`}
                >
                  Pembayaran (Bendahara)
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="h-3 w-full border-y-[3px] border-[#161616] poster-chess-stripe" aria-hidden="true" />

        {/* Filter Bar */}
        <div className="bg-[#F4EFE0]/70 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3">
            <label htmlFor="vf-cat" className="block text-[11px] font-extrabold mb-1 text-[#161616]">
              Kategori
            </label>
            <select
              id="vf-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border-2 border-[#161616] bg-white px-3 py-2 text-xs font-bold shadow-[2px_2px_0_#161616]"
            >
              <option value="ALL">Semua kategori</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.category_name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="vf-status" className="block text-[11px] font-extrabold mb-1 text-[#161616]">
              {isAdmin
                ? 'Status Verifikasi'
                : `Status ${isKestari ? 'Administrasi' : 'Pembayaran'}`}
            </label>
            <select
              id="vf-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border-2 border-[#161616] bg-white px-3 py-2 text-xs font-bold shadow-[2px_2px_0_#161616]"
            >
              <option value="ALL">Semua status</option>
              <option value="PENDING">Menunggu Verifikasi</option>
              <option value="APPROVED">
                {isAdmin ? 'Terverifikasi Lengkap' : 'Disetujui'}
              </option>
              <option value="NEEDS_REVISION">Perlu Perbaikan</option>
            </select>
          </div>

          <div className="sm:col-span-6">
            <label htmlFor="vf-search" className="block text-[11px] font-extrabold mb-1 text-[#161616]">
              Cari Kode Registrasi / Nama Peserta / Institusi
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161616]/55"
                aria-hidden="true"
              />
              <input
                id="vf-search"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="REG-2026-0001 atau nama peserta..."
                className="w-full rounded-xl border-2 border-[#161616] bg-white py-2 pl-9 pr-3 text-xs font-semibold shadow-[2px_2px_0_#161616] focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Queue Table */}
      <div className="overflow-hidden rounded-3xl border-[3.5px] border-[#161616] bg-white shadow-[7px_7px_0_#161616]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b-[3px] border-[#161616] poster-gold-halftone text-[#161616]">
              <tr>
                <th className="px-4 py-3 font-extrabold">Kode</th>
                <th className="px-4 py-3 font-extrabold">Nama Peserta</th>
                <th className="px-4 py-3 font-extrabold">Kategori</th>
                <th className="px-4 py-3 font-extrabold">KTP / Identitas</th>
                <th className="px-4 py-3 font-extrabold">Pembayaran</th>
                <th className="px-4 py-3 font-extrabold">Status Akhir</th>
                <th className="px-4 py-3 font-extrabold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#161616]/15">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center font-bold text-[#161616]/60">
                    Memuat antrean verifikasi...
                  </td>
                </tr>
              ) : queue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center font-bold text-[#161616]/60">
                    Tidak ada pendaftaran yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                queue.map((reg) => {
                  const isRowSelected = selectedReg?.registration_id === reg.registration_id;
                  const paySt = reg.payment?.payment_status ?? 'PENDING';
                  return (
                    <tr
                      key={reg.registration_id}
                      onClick={() => setSelectedId(reg.registration_id)}
                      className={`cursor-pointer ${
                        isRowSelected
                          ? 'bg-[#FFD426]/35'
                          : 'hover:bg-[#F4EFE0]/60 transition-colors'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-[#161616] whitespace-nowrap">
                        {reg.registration_code}
                      </td>
                      <td className="px-4 py-2.5 font-extrabold text-[#161616]">
                        {reg.participant_name}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[#161616]/85 whitespace-nowrap">
                        {reg.category_name}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-extrabold whitespace-nowrap ${statusTextClass(
                          reg.admin_status
                        )}`}
                      >
                        {statusToShortIndonesian(reg.admin_status)}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-extrabold whitespace-nowrap ${statusTextClass(
                          paySt
                        )}`}
                      >
                        {statusToShortIndonesian(paySt)}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[#161616] whitespace-nowrap">
                        {reg.status_akhir}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(reg.registration_id);
                          }}
                          className="font-extrabold text-[#1560DB] underline underline-offset-2 cursor-pointer"
                        >
                          Periksa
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

      {/* Selected Participant Detail Inspector & Decision Panel */}
      {selectedReg && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Identity & Private Files */}
          <div className="lg:col-span-6 rounded-2xl border-[3px] border-[#161616] bg-white p-5 shadow-[5px_5px_0_#161616] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#161616]/10">
              <div>
                <span className="font-mono text-xs font-extrabold text-[#1560DB]">
                  {selectedReg.registration_code} · Dipilih
                </span>
                <h2 className="font-poster text-lg text-[#161616]">
                  {selectedReg.participant_name}
                </h2>
              </div>
              <span
                className={`rounded-lg border-2 border-[#161616] px-2.5 py-1 text-xs font-extrabold ${
                  selectedReg.status_akhir === 'Terverifikasi'
                    ? 'bg-[#41CC2B] text-[#161616]'
                    : selectedReg.status_akhir === 'Perlu Perbaikan'
                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                    : 'bg-[#FFD426] text-[#161616]'
                }`}
              >
                {selectedReg.status_akhir}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="font-bold text-[#161616]/60">Institusi</dt>
                <dd className="font-extrabold text-[#161616]">{selectedReg.institution}</dd>
              </div>
              <div>
                <dt className="font-bold text-[#161616]/60">Kategori</dt>
                <dd className="font-extrabold text-[#161616]">{selectedReg.category_name}</dd>
              </div>
              <div>
                <dt className="font-bold text-[#161616]/60">NIK / NIM / NISN</dt>
                <dd className="font-mono font-bold text-[#161616]">
                  {selectedReg.identity_number}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#161616]/60">Jenis Identitas</dt>
                <dd className="font-extrabold text-[#1560DB]">
                  {selectedReg.documents[0]?.document_type ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#161616]/60">Gelar / Rating</dt>
                <dd className="font-mono font-bold text-[#161616]">
                  {selectedReg.chess_title ? `${selectedReg.chess_title} · ` : ''}
                  {selectedReg.chess_rating !== null
                    ? `${selectedReg.chess_rating} (${selectedReg.rating_source})`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#161616]/60">Nominal Pembayaran</dt>
                <dd className="font-mono tabular-nums font-extrabold text-[#E84118]">
                  {formatRupiah(selectedReg.payment?.amount ?? selectedReg.category_fee)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-bold text-[#161616]/60">Waktu Pendaftaran</dt>
                <dd className="font-mono tabular-nums font-bold text-[#161616]">
                  {new Date(selectedReg.registered_at).toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  WIB
                </dd>
              </div>
            </dl>

            {/* Private File Preview Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {selectedReg.documents[0] && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewReq({
                      kind: 'document',
                      id: selectedReg.documents[0].document_id,
                      title: `${selectedReg.documents[0].document_type} — ${selectedReg.participant_name}`,
                      fileName: selectedReg.documents[0].original_name,
                    })
                  }
                  className="poster-btn flex items-center justify-center gap-2 rounded-xl border-2 border-[#161616] bg-[#F4EFE0] px-4 py-3 text-xs font-extrabold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
                >
                  <Eye className="h-4 w-4 text-[#1560DB]" />
                  <span>Lihat {selectedReg.documents[0].document_type} / Identitas</span>
                </button>
              )}

              {selectedReg.payment && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewReq({
                      kind: 'payment',
                      id: selectedReg.payment!.payment_id,
                      title: `Bukti Pembayaran — ${selectedReg.participant_name}`,
                      fileName: selectedReg.payment!.original_name,
                    })
                  }
                  className="poster-btn flex items-center justify-center gap-2 rounded-xl border-2 border-[#161616] bg-[#F4EFE0] px-4 py-3 text-xs font-extrabold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
                >
                  <Eye className="h-4 w-4 text-[#E84118]" />
                  <span>Lihat Bukti Pembayaran</span>
                </button>
              )}
            </div>

            <p className="text-[11px] font-medium text-[#161616]/65">
              Berkas KTP/Identitas dan screenshot bukti pembayaran disimpan pada penyimpanan privat server dan hanya dapat dibuka oleh panitia berwenang serta pemilik akun.
            </p>
          </div>

          {/* Right: Decision Controls */}
          <div className="lg:col-span-6 space-y-4">
            {decisionError && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] p-3 text-xs font-extrabold text-[#991B1B]"
              >
                {decisionError}
              </div>
            )}

            {/* ADMIN UNIFIED ONE-CLICK APPROVE BAR */}
            {isAdmin && (
              <div className="rounded-3xl border-[3.5px] border-[#161616] poster-blueprint-blue p-5 text-white shadow-[6px_6px_0_#161616] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-poster text-base text-white poster-item-outline">
                    Verifikasi Cepat Admin Utama
                  </p>
                  <p className="text-[11px] font-medium text-blue-100">
                    Setujui dokumen KTP/Identitas &amp; screenshot pembayaran sekaligus agar peserta langsung Terverifikasi.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    busyAction !== null ||
                    (selectedReg.admin_status === 'APPROVED' &&
                      selectedReg.payment?.payment_status === 'APPROVED')
                  }
                  onClick={handleApproveBoth}
                  className="btn-3d btn-3d-lime inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {busyAction === 'both'
                      ? 'Memproses...'
                      : selectedReg.status_akhir === 'Terverifikasi'
                      ? 'Sudah Terverifikasi'
                      : 'Setujui KTP & Bayar Sekaligus'}
                  </span>
                </button>
              </div>
            )}

            {/* CARD 1: KTP / IDENTITAS (Visible to ADMIN & KESTARI) */}
            {(isAdmin || isKestari) && (
              <div className="rounded-2xl border-[3px] border-[#161616] bg-[#EAE2CC] p-5 shadow-[5px_5px_0_#161616] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 font-poster text-base text-[#161616]">
                    <FileBadge2 className="h-4 w-4 text-[#1560DB]" aria-hidden="true" />
                    <span>Verifikasi Identitas &amp; KTP</span>
                  </h3>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${statusBadgeClass(
                      selectedReg.admin_status
                    )}`}
                  >
                    {statusToShortIndonesian(selectedReg.admin_status)}
                  </span>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border-2 border-[#161616] bg-white p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adminCheckConfirmed}
                    onChange={(e) => setAdminCheckConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1560DB]"
                  />
                  <span className="text-xs font-bold leading-snug text-[#161616]">
                    Data NIK/NIM dan berkas KTP/KTM/Kartu Pelajar peserta telah diperiksa dan sesuai.
                  </span>
                </label>

                <div>
                  <label
                    htmlFor="vf-admin-note"
                    className="block text-xs font-extrabold text-[#161616] mb-1"
                  >
                    Catatan Pemeriksaan KTP / Identitas
                  </label>
                  <textarea
                    id="vf-admin-note"
                    rows={2}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Tulis catatan persetujuan atau alasan perbaikan dokumen identitas..."
                    className="w-full rounded-xl border-2 border-[#161616] bg-white p-2.5 text-xs font-medium text-[#161616]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleAdminDecision('NEEDS_REVISION')}
                    className="poster-btn rounded-xl border-[2.5px] border-[#161616] bg-[#E45858] py-2.5 text-xs font-extrabold text-white shadow-[3px_3px_0_#161616] cursor-pointer disabled:opacity-50"
                  >
                    Perlu Perbaikan
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleAdminDecision('APPROVED')}
                    className="poster-btn rounded-xl border-[2.5px] border-[#161616] bg-[#41CC2B] py-2.5 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616] cursor-pointer disabled:opacity-50"
                  >
                    {busyAction === 'admin' ? 'Menyimpan...' : 'Setujui KTP'}
                  </button>
                </div>
              </div>
            )}

            {/* CARD 2: PEMBAYARAN (Visible to ADMIN & BENDAHARA) */}
            {(isAdmin || !isKestari) && (
              <div className="rounded-2xl border-[3px] border-[#161616] bg-[#EAE2CC] p-5 shadow-[5px_5px_0_#161616] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 font-poster text-base text-[#161616]">
                    <CreditCard className="h-4 w-4 text-[#E84118]" aria-hidden="true" />
                    <span>Verifikasi Bukti Pembayaran</span>
                  </h3>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${statusBadgeClass(
                      selectedReg.payment?.payment_status ?? 'PENDING'
                    )}`}
                  >
                    {statusToShortIndonesian(selectedReg.payment?.payment_status ?? 'PENDING')}
                  </span>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border-2 border-[#161616] bg-white p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payCheckConfirmed}
                    onChange={(e) => setPayCheckConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1560DB]"
                  />
                  <span className="text-xs font-bold leading-snug text-[#161616]">
                    Screenshot bukti pembayaran QRIS/Transfer telah dicocokkan dan nominal sesuai tarif kategori ({formatRupiah(selectedReg.payment?.amount ?? selectedReg.category_fee)}).
                  </span>
                </label>

                <div>
                  <label
                    htmlFor="vf-pay-note"
                    className="block text-xs font-extrabold text-[#161616] mb-1"
                  >
                    Catatan Pemeriksaan Pembayaran
                  </label>
                  <textarea
                    id="vf-pay-note"
                    rows={2}
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Tulis nomor referensi QRIS/mutasi atau alasan perbaikan bukti bayar..."
                    className="w-full rounded-xl border-2 border-[#161616] bg-white p-2.5 text-xs font-medium text-[#161616]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handlePaymentDecision('NEEDS_REVISION')}
                    className="poster-btn rounded-xl border-[2.5px] border-[#161616] bg-[#E45858] py-2.5 text-xs font-extrabold text-white shadow-[3px_3px_0_#161616] cursor-pointer disabled:opacity-50"
                  >
                    Perlu Perbaikan
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handlePaymentDecision('APPROVED')}
                    className="poster-btn rounded-xl border-[2.5px] border-[#161616] bg-[#41CC2B] py-2.5 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616] cursor-pointer disabled:opacity-50"
                  >
                    {busyAction === 'payment' ? 'Menyimpan...' : 'Setujui Pembayaran'}
                  </button>
                </div>
              </div>
            )}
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
