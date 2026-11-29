import {
  AdminLeaderboardUpdatePayload,
  AuthSetupStatus,
  CategoryWithQuota,
  Competition,
  DashboardResponse,
  DocumentType,
  LeaderboardResponse,
  PublicUser,
  RatingSource,
  RegistrationDetail,
} from '../types/simpel';

// Session token lives strictly in JS memory (never localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

// Ephemeral preview demo credentials live strictly in JS memory for the current SPA tab
// so switching between Peserta and Admin after logout still autofills the matching password.
export interface SessionPreviewCreds {
  adminPassword: string;
  participantPassword: string;
}

let sessionPreviewCreds: SessionPreviewCreds | null = null;

export function setSessionPreviewCreds(creds: SessionPreviewCreds | null): void {
  sessionPreviewCreds = creds;
}

export function getSessionPreviewCreds(): SessionPreviewCreds | null {
  return sessionPreviewCreds;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    let message = 'Terjadi kesalahan saat menghubungi server.';
    try {
      const errData = (await response.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export const simpelApi = {
  getCompetitions: () =>
    apiFetch<{ competitions: Competition[]; categories: CategoryWithQuota[] }>(
      '/api/competitions'
    ),

  getLeaderboard: (params?: { category_id?: number; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category_id) sp.set('category_id', String(params.category_id));
    if (params?.q && params.q.trim()) sp.set('q', params.q.trim());
    const qs = sp.toString();
    return apiFetch<LeaderboardResponse>(`/api/leaderboard${qs ? `?${qs}` : ''}`);
  },

  getAuthSetupStatus: () => apiFetch<AuthSetupStatus>('/api/auth/setup-status'),

  bootstrapCommittee: (payload: {
    adminPassword: string;
    participantPassword: string;
  }) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/bootstrap-committee', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerAccount: (payload: {
    full_name: string;
    email: string;
    phone_number: string;
    password: string;
    confirm_password: string;
  }) =>
    apiFetch<{ user: PublicUser; message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getMyRegistrations: () =>
    apiFetch<{ registrations: RegistrationDetail[] }>('/api/registrations/mine'),

  createRegistration: (payload: {
    category_id: number;
    participant_name: string;
    identity_number: string;
    institution: string;
    chess_title?: string;
    chess_rating?: number | null;
    rating_source?: RatingSource | null;
    document_type: DocumentType;
    document_file_data: string;
    document_file_name: string;
    payment_amount: number;
    payment_proof_data: string;
    payment_proof_name: string;
  }) =>
    apiFetch<{ registration: RegistrationDetail }>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviseRegistration: (
    registrationId: number,
    payload: {
      target: 'admin' | 'payment';
      participant_name?: string;
      identity_number?: string;
      institution?: string;
      document_type?: DocumentType;
      document_file_data?: string;
      document_file_name?: string;
      payment_amount?: number;
      payment_proof_data?: string;
      payment_proof_name?: string;
    }
  ) =>
    apiFetch<{ registration: RegistrationDetail }>(
      `/api/registrations/${registrationId}/revise`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  getVerificationQueue: (params?: {
    category_id?: number;
    status?: string;
    q?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.category_id) sp.set('category_id', String(params.category_id));
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return apiFetch<{ registrations: RegistrationDetail[] }>(
      `/api/verification/queue${qs ? `?${qs}` : ''}`
    );
  },

  verifyAdmin: (
    registrationId: number,
    decision: 'APPROVED' | 'NEEDS_REVISION',
    note: string
  ) =>
    apiFetch<{ registration: RegistrationDetail }>(
      `/api/registrations/${registrationId}/verify-admin`,
      {
        method: 'PATCH',
        body: JSON.stringify({ decision, note }),
      }
    ),

  verifyPayment: (
    registrationId: number,
    decision: 'APPROVED' | 'NEEDS_REVISION',
    note: string,
    mutationChecked: boolean
  ) =>
    apiFetch<{ registration: RegistrationDetail }>(
      `/api/registrations/${registrationId}/verify-payment`,
      {
        method: 'PATCH',
        body: JSON.stringify({ decision, note, mutation_checked: mutationChecked }),
      }
    ),

  getDashboard: (days?: number) =>
    apiFetch<DashboardResponse>(`/api/dashboard${days ? `?days=${days}` : ''}`),

  getParticipantsReport: (params?: {
    category_id?: number;
    status_akhir?: string;
    sort?: 'date' | 'name';
  }) => {
    const sp = new URLSearchParams();
    if (params?.category_id) sp.set('category_id', String(params.category_id));
    if (params?.status_akhir && params.status_akhir !== 'ALL') {
      sp.set('status_akhir', params.status_akhir);
    }
    if (params?.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return apiFetch<{ participants: RegistrationDetail[] }>(
      `/api/reports/participants${qs ? `?${qs}` : ''}`
    );
  },

  getPaymentsReport: () =>
    apiFetch<{
      summary: {
        approved_count: number;
        pending_count: number;
        revision_count: number;
        total_approved_amount: number;
      };
      payments: RegistrationDetail[];
    }>('/api/reports/payments'),

  updateAdminLeaderboard: (categoryId: number, payload: AdminLeaderboardUpdatePayload) =>
    apiFetch<{ ok: boolean; message: string; leaderboard: LeaderboardResponse }>(
      `/api/admin/leaderboard/${categoryId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  resetAdminLeaderboard: (categoryId: number) =>
    apiFetch<{ ok: boolean; message: string; leaderboard: LeaderboardResponse }>(
      `/api/admin/leaderboard/${categoryId}/reset`,
      {
        method: 'POST',
      }
    ),

  async fetchPrivateFileBlobUrl(
    kind: 'document' | 'payment',
    id: number
  ): Promise<{ blobUrl: string; contentType: string }> {
    const headers = new Headers();
    if (authToken) headers.set('Authorization', `Bearer ${authToken}`);
    const response = await fetch(`/api/files/${kind}/${id}`, { headers });
    if (!response.ok) {
      throw new Error('Tidak dapat membuka berkas privat.');
    }
    const contentType = response.headers.get('Content-Type') ?? 'application/octet-stream';
    const blob = await response.blob();
    return { blobUrl: URL.createObjectURL(blob), contentType };
  },

  async downloadCsv(params?: { category_id?: number; status_akhir?: string }): Promise<string> {
    const sp = new URLSearchParams();
    if (params?.category_id) sp.set('category_id', String(params.category_id));
    if (params?.status_akhir && params.status_akhir !== 'ALL') {
      sp.set('status_akhir', params.status_akhir);
    }
    const qs = sp.toString();
    const headers = new Headers();
    if (authToken) headers.set('Authorization', `Bearer ${authToken}`);
    const response = await fetch(`/api/reports/export-csv${qs ? `?${qs}` : ''}`, {
      headers,
    });
    if (!response.ok) {
      throw new Error('Gagal mengekspor CSV peserta.');
    }
    const disposition = response.headers.get('Content-Disposition') ?? '';
    const match = /filename="([^"]+)"/.exec(disposition);
    const filename = match?.[1] ?? 'peserta_kejuaraan-catur-unnes-2026.csv';
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return filename;
  },
};

export async function sniffFileMime(file: File): Promise<string | null> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) {
    return 'image/png';
  }
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return 'image/jpeg';
  }
  if (ascii(0, 4) === '%PDF') {
    return 'application/pdf';
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca berkas.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });
}
