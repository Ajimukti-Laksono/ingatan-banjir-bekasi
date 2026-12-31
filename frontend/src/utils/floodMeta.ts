import type {
  DepthCategory,
  RoadCondition,
  VerificationStatus,
} from '../types/report';

export interface DepthMetaItem {
  category: DepthCategory;
  label: string;
  shortLabel: string;
  cm: number;
  color: string;
  badgeClass: string;
}

export const DEPTH_META: Record<DepthCategory, DepthMetaItem> = {
  ankle: {
    category: 'ankle',
    label: 'Semata kaki (±10 cm)',
    shortLabel: '±10 cm',
    cm: 10,
    color: '#0EA5E9',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  calf: {
    category: 'calf',
    label: 'Sebetis (±30 cm)',
    shortLabel: '±30 cm',
    cm: 30,
    color: '#EAB308',
    badgeClass: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  },
  knee: {
    category: 'knee',
    label: 'Selutut (±50 cm)',
    shortLabel: '±50 cm',
    cm: 50,
    color: '#F97316',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  thigh: {
    category: 'thigh',
    label: 'Sepaha (±70 cm)',
    shortLabel: '±70 cm',
    cm: 70,
    color: '#EA580C',
    badgeClass: 'bg-orange-200 text-orange-900 border-orange-300',
  },
  waist: {
    category: 'waist',
    label: 'Sepinggang (±100 cm)',
    shortLabel: '±100 cm',
    cm: 100,
    color: '#DC2626',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
  },
  above_waist: {
    category: 'above_waist',
    label: 'Di atas sepinggang (>100 cm)',
    shortLabel: '>100 cm',
    cm: 120,
    color: '#7F1D1D',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

export const DEPTH_LEGEND_ORDER: DepthCategory[] = [
  'ankle',
  'calf',
  'knee',
  'thigh',
  'waist',
  'above_waist',
];

export const ROAD_CONDITION_META: Record<
  RoadCondition,
  { label: string; badgeClass: string }
> = {
  passable_motorcycle: {
    label: 'Bisa dilewati motor',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  cars_only: {
    label: 'Hanya mobil',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  impassable: {
    label: 'Tidak bisa dilewati',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
  },
  strong_current: {
    label: 'Arus deras (berbahaya)',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; badgeClass: string }
> = {
  unverified: {
    label: 'Belum terverifikasi',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  community: {
    label: 'Terverifikasi warga',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  moderator: {
    label: 'Terverifikasi moderator',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));

  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDurationMinutes(
  minutes: number | null | undefined,
): string | null {
  if (minutes === null || minutes === undefined) return null;
  if (minutes < 60) return `${minutes} menit`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours} jam ${rem} menit` : `${hours} jam`;
}
