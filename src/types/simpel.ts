export type UserRole =
  | 'ADMIN'
  | 'PESERTA'
  | 'KESTARI'
  | 'BENDAHARA'
  | 'KETUA_PELAKSANA'
  | 'TIM_PERTANDINGAN';

export type CompetitionStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type VerificationStatus = 'PENDING' | 'NEEDS_REVISION' | 'APPROVED';
export type RatingSource = 'FIDE' | 'PERCASI';
export type DocumentType = 'KTP' | 'KTM' | 'KARTU_PELAJAR' | 'IDENTITAS';
export type FinalStatusLabel =
  | 'Menunggu Verifikasi'
  | 'Perlu Perbaikan'
  | 'Terverifikasi';

export interface PublicUser {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  created_at: string;
}

export interface Competition {
  competition_id: number;
  competition_name: string;
  description: string;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  status: CompetitionStatus;
}

export interface CategoryWithQuota {
  category_id: number;
  competition_id: number;
  category_name: string;
  registration_fee: number;
  quota: number;
  registered_count: number;
  remaining_quota: number;
  eligibility_hint: string;
}

export interface RegistrationDocumentView {
  document_id: number;
  registration_id: number;
  document_type: DocumentType;
  original_name: string;
  mime_type: string;
  uploaded_at: string;
}

export interface PaymentView {
  payment_id: number;
  registration_id: number;
  amount: number;
  original_name: string;
  mime_type: string;
  payment_status: VerificationStatus;
  payment_note: string | null;
  verified_by: number | null;
  verified_by_name: string | null;
  verified_at: string | null;
  uploaded_at: string;
}

export interface RegistrationDetail {
  registration_id: number;
  user_id: number;
  category_id: number;
  competition_id: number;
  competition_name: string;
  category_name: string;
  category_fee: number;
  registration_code: string;
  participant_name: string;
  identity_number: string;
  institution: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  admin_status: VerificationStatus;
  admin_note: string | null;
  admin_verified_by: number | null;
  admin_verified_by_name: string | null;
  admin_verified_at: string | null;
  registered_at: string;
  documents: RegistrationDocumentView[];
  payment: PaymentView | null;
  status_akhir: FinalStatusLabel;
}

export interface DashboardCategoryRow {
  category_id: number;
  category_name: string;
  quota: number;
  terdaftar: number;
  terverifikasi: number;
  menunggu: number;
  perlu_perbaikan: number;
  sisa_kuota: number;
}

export interface DashboardDailyPoint {
  date: string;
  label: string;
  count: number;
}

export interface DashboardResponse {
  competition: Competition;
  generated_at: string;
  summary: {
    total_pendaftar: number;
    terverifikasi: number;
    menunggu_verifikasi: number;
    perlu_perbaikan: number;
    total_kuota: number;
    sisa_kuota: number;
    total_penerimaan_terverifikasi: number;
    pembayaran_disetujui: number;
    pembayaran_menunggu: number;
    pembayaran_perlu_perbaikan: number;
  };
  categories: DashboardCategoryRow[];
  daily_trend: DashboardDailyPoint[];
}

export interface AuthSetupStatus {
  needsCommitteeSetup: boolean;
  needsDemoParticipantSetup: boolean;
  committeeEmails: { role: UserRole; label: string; email: string }[];
  demoParticipantEmails: { role: UserRole; label: string; email: string }[];
  demoParticipantPassword: string | null;
  committeePassword: string | null;
}

export type RoundOutcome = 'W' | 'D' | 'L';
export type PrizeZone = 'JUARA_1' | 'JUARA_2' | 'JUARA_3' | 'HARAPAN' | null;

export interface LeaderboardEntry {
  rank: number;
  registration_code: string;
  participant_name: string;
  institution: string;
  category_id: number;
  category_name: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  points: number;
  buchholz: number;
  sonneborn_berger: number;
  wins: number;
  draws: number;
  losses: number;
  rounds_played: number;
  round_results: RoundOutcome[];
  prize_zone: PrizeZone;
}

export interface LeaderboardCategorySummary {
  category_id: number;
  category_name: string;
  chess_piece: string;
  current_round: number;
  total_rounds: number;
  time_control: string;
  total_players: number;
  leader_points: number;
  last_updated_label: string;
}

export interface LeaderboardResponse {
  competition_name: string;
  current_round: number;
  total_rounds: number;
  time_control: string;
  last_updated_label: string;
  categories: LeaderboardCategorySummary[];
  standings: Record<number, LeaderboardEntry[]>;
}

export interface AdminLeaderboardPlayerInput {
  registration_code: string;
  participant_name: string;
  institution: string;
  chess_title: string | null;
  chess_rating: number | null;
  rating_source: RatingSource | null;
  round_results: RoundOutcome[];
  buchholz: number;
  sonneborn_berger: number;
  manual_podium_rank?: 1 | 2 | 3 | null;
}

export interface AdminLeaderboardUpdatePayload {
  players: AdminLeaderboardPlayerInput[];
  podium?: {
    first?: string | null;
    second?: string | null;
    third?: string | null;
  };
}

/**
 * Rule Subbab 2.4.1 & 3.5:
 * Final status is NEVER stored as a mutable column; always derived from
 * (admin_status, payment_status):
 * 1. If either is NEEDS_REVISION -> "Perlu Perbaikan"
 * 2. If both are APPROVED -> "Terverifikasi"
 * 3. Otherwise -> "Menunggu Verifikasi"
 */
export function computeFinalStatus(
  adminStatus: VerificationStatus,
  paymentStatus: VerificationStatus | null | undefined
): FinalStatusLabel {
  const effectivePayment: VerificationStatus = paymentStatus ?? 'PENDING';
  if (adminStatus === 'NEEDS_REVISION' || effectivePayment === 'NEEDS_REVISION') {
    return 'Perlu Perbaikan';
  }
  if (adminStatus === 'APPROVED' && effectivePayment === 'APPROVED') {
    return 'Terverifikasi';
  }
  return 'Menunggu Verifikasi';
}

export function statusToLongIndonesian(status: VerificationStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'Disetujui';
    case 'NEEDS_REVISION':
      return 'Perlu Perbaikan';
    default:
      return 'Menunggu Verifikasi';
  }
}

export function statusToShortIndonesian(status: VerificationStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'Disetujui';
    case 'NEEDS_REVISION':
      return 'Perlu Perbaikan';
    default:
      return 'Menunggu';
  }
}

export function roleToLabel(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return 'Admin Utama';
    case 'PESERTA':
      return 'Peserta';
    case 'KESTARI':
      return 'Kestari';
    case 'BENDAHARA':
      return 'Bendahara';
    case 'KETUA_PELAKSANA':
      return 'Ketua Pelaksana';
    case 'TIM_PERTANDINGAN':
      return 'Tim Pertandingan';
  }
}
