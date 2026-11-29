import { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import { simpelApi } from '../../lib/api';

interface PrivateFilePreviewModalProps {
  request: {
    kind: 'document' | 'payment';
    id: number;
    title: string;
    fileName: string;
  } | null;
  onClose: () => void;
}

export function PrivateFilePreviewModal({
  request,
  onClose,
}: PrivateFilePreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!request) return;
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setError(null);
    setBlobUrl(null);

    simpelApi
      .fetchPrivateFileBlobUrl(request.kind, request.id)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.blobUrl);
          return;
        }
        createdUrl = res.blobUrl;
        setBlobUrl(res.blobUrl);
        setContentType(res.contentType);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat berkas privat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, onClose]);

  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161616]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={request.title}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[3px] border-[#161616] bg-[#F4EFE0] shadow-[8px_8px_0_#161616]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#161616] bg-[#1560DB] px-5 py-3.5 text-white">
          <div className="min-w-0">
            <h3 className="font-poster text-base truncate">{request.title}</h3>
            <p className="font-mono text-[11px] text-blue-100 truncate">
              {request.fileName} · Penyimpanan Privat Terautentikasi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="poster-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] bg-white text-[#161616] cursor-pointer"
            aria-label="Tutup pratinjau berkas"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex h-64 items-center justify-center rounded-xl border-2 border-[#161616] bg-white text-sm font-bold text-[#161616]/70">
              Memuat berkas dari penyimpanan privat...
            </div>
          )}

          {error && (
            <div className="rounded-xl border-2 border-[#161616] bg-[#FEE2E2] p-5 text-sm font-bold text-[#991B1B]">
              {error}
            </div>
          )}

          {!loading && !error && blobUrl && (
            <div className="rounded-xl border-2 border-[#161616] bg-white p-3">
              {contentType.startsWith('image/') ? (
                <img
                  src={blobUrl}
                  alt={request.title}
                  className="mx-auto max-h-[62vh] w-auto rounded-lg object-contain"
                />
              ) : contentType === 'application/pdf' ? (
                <iframe
                  src={blobUrl}
                  title={request.title}
                  className="h-[62vh] w-full rounded-lg border border-[#161616]/20"
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <FileText className="h-10 w-10 text-[#1560DB]" />
                  <p className="mt-2 text-sm font-bold text-[#161616]">
                    Pratinjau langsung tidak tersedia untuk tipe berkas ini.
                  </p>
                  <a
                    href={blobUrl}
                    download={request.fileName}
                    className="poster-btn mt-3 rounded-lg border-2 border-[#161616] bg-[#FFD426] px-4 py-2 text-xs font-extrabold text-[#161616]"
                  >
                    Unduh Berkas
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
