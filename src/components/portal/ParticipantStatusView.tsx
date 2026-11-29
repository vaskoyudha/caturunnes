import { ChangeEvent, FormEvent, useState } from 'react';
import { Eye, Printer, RefreshCw, Upload } from 'lucide-react';
import {
  DocumentType,
  RegistrationDetail,
  statusToLongIndonesian,
} from '../../types/simpel';
import { readFileAsDataUrl, simpelApi } from '../../lib/api';
import { formatRupiah } from '../../data/tournamentData';
import { StylizedQrMatrix } from '../ChessIllustrations';
import { PrivateFilePreviewModal } from './PrivateFilePreviewModal';

interface ParticipantStatusViewProps {
  registrations: RegistrationDetail[];
  onRefresh: () => Promise<void>;
  onGoToRegister: () => void;
  onNotify: (message: string) => void;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ParticipantStatusView({
  registrations,
  onRefresh,
  onGoToRegister,
  onNotify,
}: ParticipantStatusViewProps) {
  const [selectedId, setSelectedId] = useState<number>(
    registrations[0]?.registration_id ?? 0
  );
  const [previewReq, setPreviewReq] = useState<{
    kind: 'document' | 'payment';
    id: number;
    title: string;
    fileName: string;
  } | null>(null);

  // Revision Drawer State (UC-09 / KF-14 & KF-15)
  const [reviseTarget, setReviseTarget] = useState<'admin' | 'payment' | null>(null);
  const [revName, setRevName] = useState('');
  const [revIdentity, setRevIdentity] = useState('');
  const [revInstitution, setRevInstitution] = useState('');
  const [revDocType, setRevDocType] = useState<DocumentType>('KTM');
  const [revFileData, setRevFileData] = useState('');
  const [revFileName, setRevFileName] = useState('');
  const [revAmount, setRevAmount] = useState('');
  const [revError, setRevError] = useState<string | null>(null);
  const [revBusy, setRevBusy] = useState(false);

  const activeReg =
    registrations.find((r) => r.registration_id === selectedId) ??
    registrations[0] ??
    null;

  const openRevisionForm = (target: 'admin' | 'payment', reg: RegistrationDetail) => {
    setReviseTarget(target);
    setRevError(null);
    setRevFileData('');
    setRevFileName('');
    setRevName(reg.participant_name);
    setRevIdentity(reg.identity_number);
    setRevInstitution(reg.institution);
    setRevDocType(reg.documents[0]?.document_type ?? 'KTM');
    setRevAmount(String(reg.payment?.amount ?? reg.category_fee));
  };

  const handleRevFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setRevError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setRevError('Ukuran file maksimal 2 MB.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRevFileData(dataUrl);
      setRevFileName(file.name);
    } catch {
      setRevError('Gagal membaca file.');
    }
  };

  const handleSubmitRevision = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeReg || !reviseTarget) return;
    setRevError(null);
    setRevBusy(true);
    try {
      if (reviseTarget === 'admin') {
        await simpelApi.reviseRegistration(activeReg.registration_id, {
          target: 'admin',
          participant_name: revName.trim(),
          identity_number: revIdentity.trim(),
          institution: revInstitution.trim(),
          document_type: revDocType,
          document_file_data: revFileData || undefined,
          document_file_name: revFileName || undefined,
        });
        onNotify(
          'Perbaikan administrasi terkirim! Status administrasi kembali Menunggu Verifikasi Kestari.'
        );
      } else {
        if (!revFileData) {
          setRevError('Unggah berkas bukti transfer terbaru.');
          setRevBusy(false);
          return;
        }
        await simpelApi.reviseRegistration(activeReg.registration_id, {
          target: 'payment',
          payment_amount: Number(revAmount),
          payment_proof_data: revFileData,
          payment_proof_name: revFileName,
        });
        onNotify(
          'Bukti transfer terbaru terkirim! Status pembayaran kembali Menunggu Verifikasi Bendahara.'
        );
      }
      setReviseTarget(null);
      await onRefresh();
    } catch (err) {
      setRevError(err instanceof Error ? err.message : 'Gagal mengirim perbaikan.');
    } finally {
      setRevBusy(false);
    }
  };

  if (!activeReg) {
    return (
      <div className="rounded-2xl border-[3px] border-[#161616] bg-white p-8 text-center shadow-[5px_5px_0_#161616]">
        <h2 className="font-poster text-xl text-[#161616]">
          Belum Ada Pendaftaran Lomba
        </h2>
        <p className="mt-1.5 text-sm text-[#161616]/75">
          Akun Anda belum terdaftar pada kategori mana pun. Pilih kategori dan kirim formulir untuk memantau status verifikasi secara langsung.
        </p>
        <button
          type="button"
          onClick={onGoToRegister}
          className="poster-btn mt-5 rounded-xl border-[2.5px] border-[#161616] bg-[#41CC2B] px-5 py-2.5 text-sm font-extrabold text-[#161616] shadow-[4px_4px_0_#161616] cursor-pointer"
        >
          Daftar Lomba Sekarang
        </button>
      </div>
    );
  }

  const payStatus = activeReg.payment?.payment_status ?? 'PENDING';
  const bannerStyle =
    activeReg.status_akhir === 'Terverifikasi'
      ? 'bg-[#41CC2B] text-[#161616]'
      : activeReg.status_akhir === 'Perlu Perbaikan'
      ? 'bg-[#E45858] text-white'
      : 'bg-[#FFD426] text-[#161616]';

  const bannerExplanation =
    activeReg.status_akhir === 'Terverifikasi'
      ? 'Administrasi telah disetujui Kestari dan pembayaran telah disetujui Bendahara. Anda resmi terdaftar sebagai peserta pertandingan.'
      : activeReg.status_akhir === 'Perlu Perbaikan'
      ? 'Salah satu atau kedua komponen memerlukan perbaikan. Periksa catatan panitia di bawah, lalu perbaiki bagian yang diminta.'
      : 'Pendaftaran Anda sedang dalam antrean pemeriksaan Kestari dan/atau Bendahara. Status akhir diperbarui otomatis setelah kedua komponen disetujui.';

  return (
    <div className="space-y-5">
      {/* Switcher if participant registered in multiple categories */}
      {registrations.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-[#161616]/75">
            Pendaftaran Anda:
          </span>
          {registrations.map((reg) => (
            <button
              key={reg.registration_id}
              type="button"
              onClick={() => {
                setSelectedId(reg.registration_id);
                setReviseTarget(null);
              }}
              className={`rounded-lg border-2 border-[#161616] px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                reg.registration_id === activeReg.registration_id
                  ? 'bg-[#1560DB] text-white shadow-[2px_2px_0_#161616]'
                  : 'bg-white text-[#161616]'
              }`}
            >
              {reg.registration_code} · {reg.category_name}
            </button>
          ))}
        </div>
      )}

      {/* Printable Status & E-Ticket Container (WF-03) */}
      <div
        id="printable-eticket"
        className="rounded-2xl border-[3px] border-[#161616] bg-white p-5 sm:p-6 shadow-[5px_5px_0_#161616] space-y-5"
      >
        {/* Top Summary Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-poster text-xl sm:text-2xl text-[#161616]">
              Status Pendaftaran
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#161616]/80">
              {activeReg.participant_name} ·{' '}
              <span className="font-mono font-extrabold text-[#1560DB]">
                {activeReg.registration_code}
              </span>{' '}
              · {activeReg.category_name} · dikirim {formatDateTime(activeReg.registered_at)}
            </p>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => onRefresh()}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#F4EFE0] px-3 py-2 text-xs font-extrabold text-[#161616] hover:bg-[#FFD426] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="poster-btn inline-flex items-center gap-1.5 rounded-lg border-2 border-[#161616] bg-[#1560DB] px-3.5 py-2 text-xs font-extrabold text-white shadow-[3px_3px_0_#161616] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh / Cetak Bukti</span>
            </button>
          </div>
        </div>

        {/* Computed Final Status Banner (UC-12) */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border-[2.5px] border-[#161616] p-4 ${bannerStyle}`}
        >
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-extrabold opacity-85">
              STATUS AKHIR (DIHITUNG OTOMATIS SISTEM)
            </p>
            <p className="font-poster text-xl">{activeReg.status_akhir}</p>
            <p className="text-xs sm:text-sm font-medium opacity-95">
              {bannerExplanation}
            </p>
          </div>
          <div className="hidden sm:block w-20 h-20 shrink-0 rounded-lg border-2 border-[#161616] bg-white p-1">
            <StylizedQrMatrix variant="register" className="w-full h-full" />
          </div>
        </div>

        {/* Two Separate Status Cards: Administrasi (Kestari) & Pembayaran (Bendahara) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kartu Administrasi */}
          <div className="rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#161616]/15">
              <h2 className="font-poster text-base text-[#161616]">Administrasi</h2>
              <span
                className={`font-mono text-xs font-extrabold ${
                  activeReg.admin_status === 'APPROVED'
                    ? 'text-[#16A34A]'
                    : activeReg.admin_status === 'NEEDS_REVISION'
                    ? 'text-[#DC2626]'
                    : 'text-[#B45309]'
                }`}
              >
                {statusToLongIndonesian(activeReg.admin_status)}
              </span>
            </div>

            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Diperiksa oleh</dt>
                <dd className="font-bold text-[#161616]">
                  {activeReg.admin_verified_by_name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Waktu pemeriksaan</dt>
                <dd className="font-mono tabular-nums font-bold text-[#161616]">
                  {formatDateTime(activeReg.admin_verified_at)}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="font-bold text-[#161616]/65">Catatan Kestari</dt>
                <dd className="mt-0.5 rounded-lg border border-[#161616]/20 bg-white p-2.5 font-medium text-[#161616]">
                  {activeReg.admin_note ?? 'Belum ada catatan pemeriksaan.'}
                </dd>
              </div>
            </dl>

            {activeReg.admin_status === 'NEEDS_REVISION' && (
              <button
                type="button"
                onClick={() => openRevisionForm('admin', activeReg)}
                className="poster-btn w-full rounded-lg border-2 border-[#161616] bg-[#FFD426] py-2 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616] cursor-pointer print:hidden"
              >
                Perbaiki Data &amp; Dokumen Administrasi
              </button>
            )}
          </div>

          {/* Kartu Pembayaran */}
          <div className="rounded-xl border-2 border-[#161616] bg-[#F4EFE0]/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#161616]/15">
              <h2 className="font-poster text-base text-[#161616]">Pembayaran</h2>
              <span
                className={`font-mono text-xs font-extrabold ${
                  payStatus === 'APPROVED'
                    ? 'text-[#16A34A]'
                    : payStatus === 'NEEDS_REVISION'
                    ? 'text-[#DC2626]'
                    : 'text-[#B45309]'
                }`}
              >
                {statusToLongIndonesian(payStatus)}
              </span>
            </div>

            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Nominal</dt>
                <dd className="font-mono tabular-nums font-extrabold text-[#161616]">
                  {formatRupiah(activeReg.payment?.amount ?? activeReg.category_fee)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Diverifikasi oleh</dt>
                <dd className="font-bold text-[#161616]">
                  {activeReg.payment?.verified_by_name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-bold text-[#161616]/65">Waktu verifikasi</dt>
                <dd className="font-mono tabular-nums font-bold text-[#161616]">
                  {formatDateTime(activeReg.payment?.verified_at ?? null)}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="font-bold text-[#161616]/65">Catatan Bendahara</dt>
                <dd className="mt-0.5 rounded-lg border border-[#161616]/20 bg-white p-2.5 font-medium text-[#161616]">
                  {activeReg.payment?.payment_note ?? 'Belum ada catatan pemeriksaan.'}
                </dd>
              </div>
            </dl>

            {payStatus === 'NEEDS_REVISION' && (
              <button
                type="button"
                onClick={() => openRevisionForm('payment', activeReg)}
                className="poster-btn w-full rounded-lg border-2 border-[#161616] bg-[#FFD426] py-2 text-xs font-extrabold text-[#161616] shadow-[3px_3px_0_#161616] cursor-pointer print:hidden"
              >
                Unggah Ulang Bukti Transfer
              </button>
            )}
          </div>
        </div>

        {/* Uploaded Documents Table (WF-03) */}
        <div className="space-y-2">
          <h3 className="font-poster text-sm text-[#161616]">Dokumen Terunggah</h3>
          <div className="overflow-x-auto rounded-xl border-2 border-[#161616]">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#161616] bg-[#EAE2CC]">
                <tr>
                  <th className="px-3.5 py-2.5 font-extrabold">Jenis Dokumen</th>
                  <th className="px-3.5 py-2.5 font-extrabold">Nama Berkas</th>
                  <th className="px-3.5 py-2.5 font-extrabold">Diunggah</th>
                  <th className="px-3.5 py-2.5 font-extrabold text-right print:hidden">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#161616]/15 bg-white">
                {activeReg.documents.map((doc) => (
                  <tr key={doc.document_id}>
                    <td className="px-3.5 py-2.5 font-bold">{doc.document_type}</td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px]">
                      {doc.original_name}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums text-[11px]">
                      {formatDateTime(doc.uploaded_at)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReq({
                            kind: 'document',
                            id: doc.document_id,
                            title: `Dokumen ${doc.document_type} — ${activeReg.registration_code}`,
                            fileName: doc.original_name,
                          })
                        }
                        className="inline-flex items-center gap-1 font-bold text-[#1560DB] hover:underline cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                ))}

                {activeReg.payment && (
                  <tr>
                    <td className="px-3.5 py-2.5 font-bold">Bukti Transfer</td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px]">
                      {activeReg.payment.original_name}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums text-[11px]">
                      {formatDateTime(activeReg.payment.uploaded_at)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReq({
                            kind: 'payment',
                            id: activeReg.payment!.payment_id,
                            title: `Bukti Transfer — ${activeReg.registration_code}`,
                            fileName: activeReg.payment!.original_name,
                          })
                        }
                        className="inline-flex items-center gap-1 font-bold text-[#1560DB] hover:underline cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Inline Revision Form Panel (UC-09) */}
      {reviseTarget && (
        <div className="rounded-2xl border-[3px] border-[#161616] bg-[#FFD426] p-5 shadow-[5px_5px_0_#161616] print:hidden">
          <form onSubmit={handleSubmitRevision} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-poster text-base text-[#161616]">
                {reviseTarget === 'admin'
                  ? 'Perbaikan Data & Dokumen Administrasi (KF-14)'
                  : 'Unggah Ulang Bukti Pembayaran (KF-15)'}
              </h3>
              <button
                type="button"
                onClick={() => setReviseTarget(null)}
                className="text-xs font-extrabold underline cursor-pointer"
              >
                Batal
              </button>
            </div>

            {reviseTarget === 'admin' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold mb-1">Nama Peserta</label>
                  <input
                    type="text"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    className="w-full rounded-lg border-2 border-[#161616] bg-white px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold mb-1">NIM / NIK</label>
                  <input
                    type="text"
                    value={revIdentity}
                    onChange={(e) => setRevIdentity(e.target.value)}
                    className="w-full rounded-lg border-2 border-[#161616] bg-white px-3 py-2 font-mono text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold mb-1">Asal Institusi</label>
                  <input
                    type="text"
                    value={revInstitution}
                    onChange={(e) => setRevInstitution(e.target.value)}
                    className="w-full rounded-lg border-2 border-[#161616] bg-white px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold mb-1">Jenis Dokumen</label>
                  <select
                    value={revDocType}
                    onChange={(e) => setRevDocType(e.target.value as DocumentType)}
                    className="w-full rounded-lg border-2 border-[#161616] bg-white px-3 py-2 text-sm font-medium"
                  >
                    <option value="KTP">KTP</option>
                    <option value="KTM">KTM</option>
                    <option value="KARTU_PELAJAR">Kartu Pelajar</option>
                    <option value="IDENTITAS">Identitas Lain</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#161616] bg-white p-4 text-xs font-extrabold">
                    <Upload className="h-4 w-4 text-[#1560DB]" />
                    <span>
                      {revFileName
                        ? `Berkas baru: ${revFileName}`
                        : 'Unggah Dokumen Pengganti (Opsional jika hanya memperbaiki teks)'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleRevFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    Nominal Transfer (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={revAmount}
                    onChange={(e) => setRevAmount(e.target.value)}
                    className="w-full rounded-lg border-2 border-[#161616] bg-white px-3 py-2 font-mono text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    Bukti Transfer Terbaru *
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#161616] bg-white px-3 py-2 text-xs font-extrabold">
                    <Upload className="h-4 w-4 text-[#E84118]" />
                    <span className="truncate">
                      {revFileName || 'Pilih File Bukti Transfer'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleRevFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            )}

            {revError && (
              <p className="text-xs font-extrabold text-[#991B1B]">{revError}</p>
            )}

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-[#161616]/80">
                Hanya komponen yang diperbaiki yang kembali berstatus Menunggu Verifikasi; komponen lain yang sudah disetujui tetap aman.
              </p>
              <button
                type="submit"
                disabled={revBusy}
                className="poster-btn rounded-lg border-2 border-[#161616] bg-[#161616] px-4 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50 shrink-0"
              >
                {revBusy ? 'Mengirim...' : 'Kirim Perbaikan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <PrivateFilePreviewModal
        request={previewReq}
        onClose={() => setPreviewReq(null)}
      />
    </div>
  );
}
