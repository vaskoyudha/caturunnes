import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  FileBadge2,
  FileText,
  Maximize2,
  RefreshCw,
  Search,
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

interface InlinePreviewState {
  loading: boolean;
  docUrl: string | null;
  docMime: string;
  docError: boolean;
  payUrl: string | null;
  payMime: string;
  payError: boolean;
}

function statusTextClass(status: VerificationStatus): string {
  if (status === 'APPROVED') return 'text-[#15803D]';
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

function getRelevantStatusForRole(
  reg: RegistrationDetail,
  role: PublicUser['role']
): VerificationStatus {
  if (role === 'KESTARI') return reg.admin_status;
  if (role === 'BENDAHARA') return reg.payment?.payment_status ?? 'PENDING';
  if (reg.status_akhir === 'Terverifikasi') return 'APPROVED';
  if (reg.status_akhir === 'Perlu Perbaikan') return 'NEEDS_REVISION';
  return 'PENDING';
}

export function VerificationQueueView({
  user,
  categories,
  onNotify,
}: VerificationQueueViewProps) {
  const isAdmin = user.role === 'ADMIN';
  const isKestari = user.role === 'KESTARI';

  const [allQueue, setAllQueue] = useState<RegistrationDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adminInspectorTab, setAdminInspectorTab] = useState<'ktp' | 'payment'>('ktp');

  // Separate decision states so Admin can verify KTP/Identitas and Payment independently or together
  const [adminCheckConfirmed, setAdminCheckConfirmed] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [payCheckConfirmed, setPayCheckConfirmed] = useState(false);
  const [payNote, setPayNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Live embedded preview thumbnails for selected participant's KTP & Payment screenshot
  const [inlinePreviews, setInlinePreviews] = useState<InlinePreviewState>({
    loading: false,
    docUrl: null,
    docMime: '',
    docError: false,
    payUrl: null,
    payMime: '',
    payError: false,
  });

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
        q: searchTerm.trim() || undefined,
      });
      setAllQueue(res.registrations);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat antrean verifikasi.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, searchTerm, onNotify]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  // Real-time KPI counts computed from allQueue so switching status filter keeps every counter accurate
  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let revision = 0;
    for (const reg of allQueue) {
      const st = getRelevantStatusForRole(reg, user.role);
      if (st === 'APPROVED') approved++;
      else if (st === 'NEEDS_REVISION') revision++;
      else pending++;
    }
    return { total: allQueue.length, pending, approved, revision };
  }, [allQueue, user.role]);

  // Client-side instant status filter
  const filteredQueue = useMemo(() => {
    if (statusFilter === 'ALL') return allQueue;
    return allQueue.filter((reg) => getRelevantStatusForRole(reg, user.role) === statusFilter);
  }, [allQueue, statusFilter, user.role]);

  // Keep selectedId synced to filteredQueue
  useEffect(() => {
    setSelectedId((prev) => {
      if (prev && filteredQueue.some((r) => r.registration_id === prev)) {
        return prev;
      }
      return filteredQueue[0]?.registration_id ?? null;
    });
  }, [filteredQueue]);

  const selectedIndex = filteredQueue.findIndex((r) => r.registration_id === selectedId);
  const selectedReg =
    (selectedIndex >= 0 ? filteredQueue[selectedIndex] : filteredQueue[0]) ?? null;

  // Reset notes/checkboxes when active participant changes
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
    // Smart default tab for Admin: jump directly to whichever component still needs attention
    if (isAdmin) {
      if (selectedReg.admin_status !== 'APPROVED') {
        setAdminInspectorTab('ktp');
      } else if ((selectedReg.payment?.payment_status ?? 'PENDING') !== 'APPROVED') {
        setAdminInspectorTab('payment');
      }
    }
  }, [selectedReg?.registration_id, isAdmin]);

  // Fetch inline live KTP & payment thumbnails whenever selected participant changes
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const docId = selectedReg?.documents[0]?.document_id ?? null;
    const payId = selectedReg?.payment?.payment_id ?? null;

    if (!selectedReg || (!docId && !payId)) {
      setInlinePreviews({
        loading: false,
        docUrl: null,
        docMime: '',
        docError: false,
        payUrl: null,
        payMime: '',
        payError: false,
      });
      return;
    }

    setInlinePreviews({
      loading: true,
      docUrl: null,
      docMime: '',
      docError: false,
      payUrl: null,
      payMime: '',
      payError: false,
    });

    Promise.all([
      docId
        ? simpelApi
            .fetchPrivateFileBlobUrl('document', docId)
            .catch(() => null)
        : Promise.resolve(null),
      payId
        ? simpelApi
            .fetchPrivateFileBlobUrl('payment', payId)
            .catch(() => null)
        : Promise.resolve(null),
    ]).then(([docRes, payRes]) => {
      if (docRes?.blobUrl) createdUrls.push(docRes.blobUrl);
      if (payRes?.blobUrl) createdUrls.push(payRes.blobUrl);
      if (cancelled) {
        createdUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      setInlinePreviews({
        loading: false,
        docUrl: docRes?.blobUrl ?? null,
        docMime: docRes?.contentType ?? '',
        docError: Boolean(docId && !docRes),
        payUrl: payRes?.blobUrl ?? null,
        payMime: payRes?.contentType ?? '',
        payError: Boolean(payId && !payRes),
      });
    });

    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedReg?.registration_id, selectedReg?.documents[0]?.document_id, selectedReg?.payment?.payment_id]);

  const handleStepSelection = (delta: -1 | 1) => {
    if (filteredQueue.length === 0) return;
    const currentIdx = selectedIndex >= 0 ? selectedIndex : 0;
    const nextIdx = Math.max(0, Math.min(filteredQueue.length - 1, currentIdx + delta));
    setSelectedId(filteredQueue[nextIdx].registration_id);
  };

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
      setDecisionError(
        err instanceof Error ? err.message : 'Gagal menyimpan keputusan identitas.'
      );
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
      setDecisionError(
        err instanceof Error ? err.message : 'Gagal menyimpan keputusan pembayaran.'
      );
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

  const kpiFilters: {
    id: 'ALL' | VerificationStatus;
    label: string;
    count: number;
    surfaceClass: string;
  }[] = [
    {
      id: 'ALL',
      label: 'Semua Antrean',
      count: counts.total,
      surfaceClass: 'bg-white text-[#161616]',
    },
    {
      id: 'PENDING',
      label: 'Menunggu',
      count: counts.pending,
      surfaceClass: 'poster-gold-halftone text-[#161616]',
    },
    {
      id: 'APPROVED',
      label: isAdmin ? 'Terverifikasi' : 'Disetujui',
      count: counts.approved,
      surfaceClass: 'poster-lime-halftone text-[#161616]',
    },
    {
      id: 'NEEDS_REVISION',
      label: 'Perlu Perbaikan',
      count: counts.revision,
      surfaceClass: 'poster-coral-halftone text-white',
    },
  ];

  const showKtpDecision = isAdmin ? adminInspectorTab === 'ktp' : isKestari;
  const showPayDecision = isAdmin ? adminInspectorTab === 'payment' : !isKestari;

  return (
    <div className="space-y-4">
      {/* Compact Top Command Strip: Title + 4 Clickable KPI Filter Tiles */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-poster text-xl sm:text-2xl text-[#161616] leading-tight">
            {isAdmin
              ? 'Konsol Verifikasi KTP & Pembayaran'
              : isKestari
              ? 'Verifikasi Administrasi (Kestari)'
              : 'Verifikasi Pembayaran (Bendahara)'}
          </h1>
          <p className="mt-0.5 text-xs font-semibold text-[#161616]/70">
            Pilih peserta pada antrean kiri untuk memeriksa berkas identitas &amp; bukti transfer secara langsung di panel kanan.
          </p>
        </div>

        {/* 4 Clickable Status KPI Filter Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
          {kpiFilters.map((tile) => {
            const active = statusFilter === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setStatusFilter(tile.id)}
                className={`rounded-xl border-2 border-[#161616] px-3.5 py-2 text-left transition-all cursor-pointer ${
                  tile.surfaceClass
                } ${
                  active
                    ? 'shadow-[4px_4px_0_#161616] -translate-y-0.5 ring-2 ring-[#1560DB] ring-offset-1'
                    : 'shadow-[2px_2px_0_#161616] opacity-90 hover:opacity-100'
                }`}
              >
                <p className="text-[10px] font-extrabold leading-tight opacity-90 whitespace-nowrap">
                  {tile.label}
                </p>
                <p className="mt-0.5 font-poster tabular-nums text-xl leading-none">
                  {tile.count}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* SPLIT-SCREEN MASTER-DETAIL WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch xl:h-[calc(100vh-12.75rem)] xl:min-h-[600px]">
        {/* LEFT PANE (50%): SEARCH + CATEGORY FILTER + SCROLLABLE PARTICIPANT QUEUE */}
        <section
          aria-label="Daftar antrean peserta"
          className="xl:col-span-6 flex flex-col overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-white shadow-[5px_5px_0_#161616] min-h-[380px] xl:min-h-0"
        >
          {/* Compact Inline Filter Toolbar */}
          <div className="border-b-2 border-[#161616] bg-[#EAE2CC] p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#161616]/55"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari kode registrasi, nama peserta, atau institusi"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari kode, nama, atau institusi..."
                className="w-full rounded-xl border-2 border-[#161616] bg-white py-1.5 pl-8 pr-3 text-xs font-semibold text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1560DB]"
              />
            </div>

            <select
              aria-label="Filter kategori lomba"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border-2 border-[#161616] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#161616] shrink-0"
            >
              <option value="ALL">Semua kategori</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.category_name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => loadQueue()}
              title="Muat ulang antrean"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#161616] bg-white text-[#161616] hover:bg-[#FFD426] cursor-pointer"
              aria-label="Segarkan antrean"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Independently Scrollable High-Density Table */}
          <div className="flex-1 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 border-b-2 border-[#161616] poster-gold-halftone text-[#161616]">
                <tr>
                  <th className="px-3.5 py-2.5 font-extrabold">Peserta</th>
                  <th className="px-2.5 py-2.5 font-extrabold whitespace-nowrap">Kategori</th>
                  <th className="px-2.5 py-2.5 font-extrabold whitespace-nowrap">KTP</th>
                  <th className="px-2.5 py-2.5 font-extrabold whitespace-nowrap">Bayar</th>
                  <th className="px-2.5 py-2.5 font-extrabold text-right whitespace-nowrap">
                    Pilih
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#161616]/12">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-12 text-center font-bold text-[#161616]/60"
                    >
                      Memuat antrean verifikasi...
                    </td>
                  </tr>
                ) : filteredQueue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center space-y-2">
                      <p className="font-extrabold text-[#161616]">
                        Tidak ada peserta yang sesuai filter.
                      </p>
                      {statusFilter !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => setStatusFilter('ALL')}
                          className="rounded-lg border-2 border-[#161616] bg-[#FFD426] px-3 py-1 text-xs font-extrabold text-[#161616] cursor-pointer"
                        >
                          Tampilkan Semua Antrean
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredQueue.map((reg) => {
                    const isRowSelected =
                      selectedReg?.registration_id === reg.registration_id;
                    const paySt = reg.payment?.payment_status ?? 'PENDING';
                    return (
                      <tr
                        key={reg.registration_id}
                        tabIndex={0}
                        onClick={() => setSelectedId(reg.registration_id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(reg.registration_id);
                          } else if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            handleStepSelection(1);
                          } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            handleStepSelection(-1);
                          }
                        }}
                        className={`cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1560DB] ${
                          isRowSelected
                            ? 'bg-[#FFD426]/40'
                            : 'hover:bg-[#F4EFE0]/75'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 max-w-[230px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-extrabold text-[#1560DB] shrink-0">
                              {reg.registration_code}
                            </span>
                          </div>
                          <p className="font-extrabold text-[#161616] truncate leading-snug">
                            {reg.participant_name}
                          </p>
                          <p className="text-[10px] font-medium text-[#161616]/65 truncate">
                            {reg.institution}
                          </p>
                        </td>
                        <td className="px-2.5 py-2.5 font-bold text-[#161616]/85 whitespace-nowrap">
                          {reg.category_name}
                        </td>
                        <td
                          className={`px-2.5 py-2.5 font-extrabold whitespace-nowrap ${statusTextClass(
                            reg.admin_status
                          )}`}
                        >
                          {statusToShortIndonesian(reg.admin_status)}
                        </td>
                        <td
                          className={`px-2.5 py-2.5 font-extrabold whitespace-nowrap ${statusTextClass(
                            paySt
                          )}`}
                        >
                          {statusToShortIndonesian(paySt)}
                        </td>
                        <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 ${
                              isRowSelected
                                ? 'border-[#161616] bg-[#1560DB] text-white shadow-[2px_2px_0_#161616]'
                                : 'border-transparent text-[#161616]/45'
                            }`}
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Compact Footer Status Line */}
          <div className="border-t-2 border-[#161616]/15 bg-[#F4EFE0]/70 px-3.5 py-2 flex items-center justify-between text-[11px] font-bold text-[#161616]/70 shrink-0">
            <span className="font-mono tabular-nums">
              Menampilkan {filteredQueue.length} dari {counts.total} pendaftaran
            </span>
            <span className="hidden sm:inline">Gunakan klik atau tombol ↑ ↓</span>
          </div>
        </section>

        {/* RIGHT PANE (50%): STICKY LIVE KTP & PAYMENT INSPECTOR */}
        <section
          aria-label="Panel pemeriksaan peserta terpilih"
          className="xl:col-span-6 flex flex-col overflow-hidden rounded-2xl border-[2.5px] border-[#161616] bg-white shadow-[5px_5px_0_#161616]"
        >
          {!selectedReg ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2">
              <p className="font-poster text-lg text-[#161616]">
                Belum Ada Peserta Terpilih
              </p>
              <p className="text-xs font-medium text-[#161616]/65 max-w-sm">
                Pilih salah satu peserta di daftar antrean sebelah kiri untuk menampilkan KTP, bukti pembayaran, dan tombol keputusan.
              </p>
            </div>
          ) : (
            <>
              {/* Pinned Inspector Header with Prev/Next Queue Stepper */}
              <div className="poster-blueprint-blue border-b-2 border-[#161616] px-4 sm:px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-extrabold text-[#FFD426]">
                    <span>{selectedReg.registration_code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedReg.category_name}</span>
                  </div>
                  <h2 className="font-poster text-lg sm:text-xl text-white leading-tight truncate">
                    {selectedReg.participant_name}
                  </h2>
                  <p className="text-[11px] font-medium text-blue-100 truncate">
                    {selectedReg.institution}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-lg border-2 border-[#161616] px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap shadow-[2px_2px_0_#161616] ${
                      selectedReg.status_akhir === 'Terverifikasi'
                        ? 'bg-[#41CC2B] text-[#161616]'
                        : selectedReg.status_akhir === 'Perlu Perbaikan'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : 'bg-[#FFD426] text-[#161616]'
                    }`}
                  >
                    {selectedReg.status_akhir}
                  </span>

                  <div className="inline-flex items-center rounded-lg border-2 border-[#161616] bg-white overflow-hidden shadow-[2px_2px_0_#161616]">
                    <button
                      type="button"
                      disabled={selectedIndex <= 0}
                      onClick={() => handleStepSelection(-1)}
                      className="p-1.5 text-[#161616] hover:bg-[#FFD426] disabled:opacity-35 cursor-pointer"
                      aria-label="Peserta sebelumnya"
                      title="Peserta sebelumnya"
                    >
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedIndex < 0 || selectedIndex >= filteredQueue.length - 1}
                      onClick={() => handleStepSelection(1)}
                      className="border-l border-[#161616]/25 p-1.5 text-[#161616] hover:bg-[#FFD426] disabled:opacity-35 cursor-pointer"
                      aria-label="Peserta berikutnya"
                      title="Peserta berikutnya"
                    >
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Inspector Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Identity Summary Facts */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border-2 border-[#161616]/15 bg-[#F4EFE0]/60 p-3 text-xs">
                  <div>
                    <dt className="text-[10px] font-bold text-[#161616]/60">NIK / NIM</dt>
                    <dd className="font-mono font-extrabold text-[#161616] truncate">
                      {selectedReg.identity_number}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold text-[#161616]/60">Identitas</dt>
                    <dd className="font-extrabold text-[#1560DB]">
                      {selectedReg.documents[0]?.document_type ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold text-[#161616]/60">Rating</dt>
                    <dd className="font-mono tabular-nums font-bold text-[#161616]">
                      {selectedReg.chess_rating !== null
                        ? `${selectedReg.chess_rating} (${selectedReg.rating_source})`
                        : 'Non-rating'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold text-[#161616]/60">Nominal</dt>
                    <dd className="font-mono tabular-nums font-extrabold text-[#E84118]">
                      {formatRupiah(selectedReg.payment?.amount ?? selectedReg.category_fee)}
                    </dd>
                  </div>
                </dl>

                {/* LIVE INLINE KTP & PAYMENT THUMBNAIL PREVIEWS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Inline Preview 1: KTP / KTM */}
                  <div className="overflow-hidden rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/45 flex flex-col">
                    <div className="border-b border-[#161616]/15 bg-white px-3 py-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#161616] truncate">
                        <FileBadge2 className="h-3.5 w-3.5 text-[#1560DB] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {selectedReg.documents[0]?.document_type ?? 'Identitas'}
                        </span>
                      </span>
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
                          className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#1560DB] hover:underline shrink-0 cursor-pointer"
                        >
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>Perbesar</span>
                        </button>
                      )}
                    </div>

                    <div className="h-36 flex items-center justify-center p-2 bg-[#F4EFE0]/70">
                      {!selectedReg.documents[0] ? (
                        <p className="text-[11px] font-bold text-[#161616]/50">
                          Belum ada berkas identitas
                        </p>
                      ) : inlinePreviews.loading ? (
                        <div className="h-full w-full rounded-lg bg-[#161616]/10 animate-pulse" />
                      ) : inlinePreviews.docUrl &&
                        inlinePreviews.docMime.startsWith('image/') ? (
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
                          className="h-full w-full cursor-zoom-in"
                          aria-label="Perbesar berkas identitas"
                        >
                          <img
                            src={inlinePreviews.docUrl}
                            alt={`Pratinjau ${selectedReg.documents[0].document_type} ${selectedReg.participant_name}`}
                            className="h-full w-full object-contain rounded-md"
                          />
                        </button>
                      ) : inlinePreviews.docUrl &&
                        inlinePreviews.docMime === 'application/pdf' ? (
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
                          className="flex flex-col items-center gap-1.5 text-[#1560DB] hover:underline cursor-pointer"
                        >
                          <FileText className="h-8 w-8" aria-hidden="true" />
                          <span className="text-[11px] font-extrabold">
                            Buka Dokumen PDF
                          </span>
                        </button>
                      ) : (
                        <p className="text-[11px] font-bold text-[#161616]/55">
                          Klik Perbesar untuk melihat berkas
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Inline Preview 2: Payment Proof */}
                  <div className="overflow-hidden rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/45 flex flex-col">
                    <div className="border-b border-[#161616]/15 bg-white px-3 py-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#161616] truncate">
                        <CreditCard className="h-3.5 w-3.5 text-[#E84118] shrink-0" aria-hidden="true" />
                        <span className="truncate">Bukti Pembayaran</span>
                      </span>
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
                          className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#1560DB] hover:underline shrink-0 cursor-pointer"
                        >
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>Perbesar</span>
                        </button>
                      )}
                    </div>

                    <div className="h-36 flex items-center justify-center p-2 bg-[#F4EFE0]/70">
                      {!selectedReg.payment ? (
                        <p className="text-[11px] font-bold text-[#161616]/50">
                          Belum ada bukti pembayaran
                        </p>
                      ) : inlinePreviews.loading ? (
                        <div className="h-full w-full rounded-lg bg-[#161616]/10 animate-pulse" />
                      ) : inlinePreviews.payUrl &&
                        inlinePreviews.payMime.startsWith('image/') ? (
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
                          className="h-full w-full cursor-zoom-in"
                          aria-label="Perbesar bukti pembayaran"
                        >
                          <img
                            src={inlinePreviews.payUrl}
                            alt={`Pratinjau bukti pembayaran ${selectedReg.participant_name}`}
                            className="h-full w-full object-contain rounded-md"
                          />
                        </button>
                      ) : inlinePreviews.payUrl &&
                        inlinePreviews.payMime === 'application/pdf' ? (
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
                          className="flex flex-col items-center gap-1.5 text-[#E84118] hover:underline cursor-pointer"
                        >
                          <FileText className="h-8 w-8" aria-hidden="true" />
                          <span className="text-[11px] font-extrabold">
                            Buka Bukti PDF
                          </span>
                        </button>
                      ) : (
                        <p className="text-[11px] font-bold text-[#161616]/55">
                          Klik Perbesar untuk melihat bukti
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {decisionError && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-extrabold text-[#991B1B]"
                  >
                    {decisionError}
                  </div>
                )}

                {/* ADMIN ONE-CLICK APPROVE BOTH STRIP */}
                {isAdmin && (
                  <div className="rounded-xl border-2 border-[#161616] bg-[#161616] px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#FFD426]">
                        Aksi Cepat Admin Utama
                      </p>
                      <p className="text-[11px] font-medium text-white/80">
                        Setujui KTP &amp; bukti bayar sekaligus dalam satu klik.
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
                      className="btn-3d btn-3d-lime inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-[#161616] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {busyAction === 'both'
                          ? 'Memproses...'
                          : selectedReg.status_akhir === 'Terverifikasi'
                          ? 'Sudah Terverifikasi'
                          : 'Setujui KTP & Bayar'}
                      </span>
                    </button>
                  </div>
                )}

                {/* ADMIN TAB SWITCHER FOR FOCUSED INDIVIDUAL VERIFICATION */}
                {isAdmin && (
                  <div
                    role="tablist"
                    aria-label="Pilih komponen verifikasi"
                    className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#161616] bg-[#EAE2CC] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={adminInspectorTab === 'ktp'}
                      onClick={() => setAdminInspectorTab('ktp')}
                      className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-extrabold cursor-pointer transition-colors ${
                        adminInspectorTab === 'ktp'
                          ? 'bg-white text-[#161616] border-2 border-[#161616] shadow-[2px_2px_0_#161616]'
                          : 'border-2 border-transparent text-[#161616]/70 hover:text-[#161616]'
                      }`}
                    >
                      <span className="truncate">1. Identitas &amp; KTP</span>
                      <span
                        className={`text-[10px] font-extrabold ${statusTextClass(
                          selectedReg.admin_status
                        )}`}
                      >
                        {statusToShortIndonesian(selectedReg.admin_status)}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={adminInspectorTab === 'payment'}
                      onClick={() => setAdminInspectorTab('payment')}
                      className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-extrabold cursor-pointer transition-colors ${
                        adminInspectorTab === 'payment'
                          ? 'bg-white text-[#161616] border-2 border-[#161616] shadow-[2px_2px_0_#161616]'
                          : 'border-2 border-transparent text-[#161616]/70 hover:text-[#161616]'
                      }`}
                    >
                      <span className="truncate">2. Bukti Bayar</span>
                      <span
                        className={`text-[10px] font-extrabold ${statusTextClass(
                          selectedReg.payment?.payment_status ?? 'PENDING'
                        )}`}
                      >
                        {statusToShortIndonesian(
                          selectedReg.payment?.payment_status ?? 'PENDING'
                        )}
                      </span>
                    </button>
                  </div>
                )}

                {/* DECISION PANEL A: KTP / IDENTITAS */}
                {showKtpDecision && (
                  <div className="rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/75 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-poster text-sm text-[#161616]">
                        Keputusan Identitas &amp; KTP
                      </h3>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${statusBadgeClass(
                          selectedReg.admin_status
                        )}`}
                      >
                        {statusToShortIndonesian(selectedReg.admin_status)}
                      </span>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border-2 border-[#161616]/30 bg-white p-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adminCheckConfirmed}
                        onChange={(e) => setAdminCheckConfirmed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#1560DB]"
                      />
                      <span className="text-xs font-bold leading-snug text-[#161616]">
                        Data NIK/NIM dan berkas KTP/KTM/Kartu Pelajar sesuai.
                      </span>
                    </label>

                    <div>
                      <label
                        htmlFor="vf-admin-note"
                        className="block text-[11px] font-extrabold text-[#161616] mb-1"
                      >
                        Catatan KTP / Identitas (wajib jika Perlu Perbaikan)
                      </label>
                      <textarea
                        id="vf-admin-note"
                        rows={2}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Tulis catatan persetujuan atau alasan perbaikan..."
                        className="w-full rounded-xl border-2 border-[#161616] bg-white p-2.5 text-xs font-medium text-[#161616]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAdminDecision('NEEDS_REVISION')}
                        className="btn-3d btn-3d-vermilion rounded-xl py-2.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        Perlu Perbaikan
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAdminDecision('APPROVED')}
                        className="btn-3d btn-3d-lime rounded-xl py-2.5 text-xs font-extrabold text-[#161616] cursor-pointer disabled:opacity-50"
                      >
                        {busyAction === 'admin' ? 'Menyimpan...' : 'Setujui KTP'}
                      </button>
                    </div>
                  </div>
                )}

                {/* DECISION PANEL B: PEMBAYARAN */}
                {showPayDecision && (
                  <div className="rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/75 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-poster text-sm text-[#161616]">
                        Keputusan Bukti Pembayaran
                      </h3>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${statusBadgeClass(
                          selectedReg.payment?.payment_status ?? 'PENDING'
                        )}`}
                      >
                        {statusToShortIndonesian(
                          selectedReg.payment?.payment_status ?? 'PENDING'
                        )}
                      </span>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border-2 border-[#161616]/30 bg-white p-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={payCheckConfirmed}
                        onChange={(e) => setPayCheckConfirmed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#1560DB]"
                      />
                      <span className="text-xs font-bold leading-snug text-[#161616]">
                        Bukti QRIS/Transfer valid &amp; sesuai tarif (
                        {formatRupiah(selectedReg.payment?.amount ?? selectedReg.category_fee)}).
                      </span>
                    </label>

                    <div>
                      <label
                        htmlFor="vf-pay-note"
                        className="block text-[11px] font-extrabold text-[#161616] mb-1"
                      >
                        Catatan Pembayaran (wajib jika Perlu Perbaikan)
                      </label>
                      <textarea
                        id="vf-pay-note"
                        rows={2}
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                        placeholder="Tulis referensi mutasi/QRIS atau alasan perbaikan..."
                        className="w-full rounded-xl border-2 border-[#161616] bg-white p-2.5 text-xs font-medium text-[#161616]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handlePaymentDecision('NEEDS_REVISION')}
                        className="btn-3d btn-3d-vermilion rounded-xl py-2.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        Perlu Perbaikan
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handlePaymentDecision('APPROVED')}
                        className="btn-3d btn-3d-lime rounded-xl py-2.5 text-xs font-extrabold text-[#161616] cursor-pointer disabled:opacity-50"
                      >
                        {busyAction === 'payment' ? 'Menyimpan...' : 'Setujui Pembayaran'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <PrivateFilePreviewModal
        request={previewReq}
        onClose={() => setPreviewReq(null)}
      />
    </div>
  );
}
