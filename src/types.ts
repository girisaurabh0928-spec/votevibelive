export type Language = 'en' | 'hi';

export type CategoryId =
  | 'all'
  | 'open-entry'
  | 'cutest-pets'
  | 'best-creators'
  | 'streetwear'
  | 'photography'
  | 'gaming'
  | 'talent';

export type ContestantStatus = 'approved' | 'pending' | 'rejected' | 'hidden';

export interface Contestant {
  id: string;
  slotNumber: number;
  name: string;
  city: string;
  category: Exclude<CategoryId, 'all'>;
  bio: string;
  photoUrl: string | null;
  votes: number;
  recentVotes: number;
  referrals: number;
  shares: number;
  status: ContestantStatus;
  isDemo: boolean;
  isOpenSlot: boolean;
  createdAt: string;
  suspiciousCount: number;
  accentTone: 'gold' | 'violet' | 'blue';
}

export interface VoteRecord {
  id: string;
  contestantId: string;
  timestamp: string;
  voterToken: string;
  source: 'direct' | 'referral';
  flagged: boolean;
  flagReason?: string;
}

export interface ReferralVisit {
  id: string;
  contestantId: string;
  refTag: string;
  timestamp: string;
  language: Language;
}

export type AdSlotId =
  | 'ad-top'
  | 'ad-vote-top'
  | 'ad-vote-middle'
  | 'ad-prize'
  | 'ad-category'
  | 'ad-middle'
  | 'ad-leaderboard'
  | 'ad-rising'
  | 'ad-how'
  | 'ad-bottom'
  | 'ad-footer';

export type AdNetworkMode = 'disabled' | 'preview' | 'adsense' | 'adsterra';

export interface AdSlotConfig {
  id: AdSlotId;
  labelKey: string;
  network: AdNetworkMode;
  unitId: string;
  enabled: boolean;
}

export interface CompetitionSettings {
  prizeAmountUsd: number;
  durationDays: number;
  startDateIso: string;
  endDateIso: string;
  seasonLabel: string;
  eligibilitySummary: string;
  voteCooldownHours: number;
  maxVotesPerDayLocal: number;
  totalVisits: number;
}

export interface AdminSecurityState {
  passcodeHash: string | null;
  configuredAt: string | null;
}

export interface AppState {
  version: number;
  contestants: Contestant[];
  votes: VoteRecord[];
  referralVisits: ReferralVisit[];
  settings: CompetitionSettings;
  adSlots: AdSlotConfig[];
  adminSecurity: AdminSecurityState;
  lastVotedByContestant: Record<string, string>;
  voterToken: string;
}

export interface EntrySubmissionInput {
  name: string;
  city?: string;
  category?: Exclude<CategoryId, 'all'>;
  bio?: string;
  photoDataUrl: string | null;
  slotId?: string;
}
