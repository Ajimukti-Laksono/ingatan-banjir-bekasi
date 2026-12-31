export type DepthCategory =
  | 'ankle'
  | 'calf'
  | 'knee'
  | 'thigh'
  | 'waist'
  | 'above_waist';

export type RoadCondition =
  | 'passable_motorcycle'
  | 'cars_only'
  | 'impassable'
  | 'strong_current';

export type ReportStatus = 'active' | 'receded' | 'hidden';
export type VerificationStatus = 'unverified' | 'community' | 'moderator';

export interface SpotSummary {
  id: string;
  name: string | null;
  latitude: number;
  longitude: number;
  total_reports: number;
  max_depth_cm: number;
}

export type PhotoAuthenticityStatus =
  | 'verified_camera'
  | 'no_exif'
  | 'suspected_edited';

export interface ReportPhoto {
  id: string;
  report_id: string;
  url: string;
  width: number | null;
  height: number | null;
  authenticity_status?: PhotoAuthenticityStatus;
  authenticity_note?: string | null;
}

export interface FloodReport {
  id: string;
  spot_id: string | null;
  latitude: number;
  longitude: number;
  address_label: string | null;
  depth_category: DepthCategory;
  depth_cm_estimate: number;
  road_condition: RoadCondition;
  description: string | null;
  reporter_name: string | null;
  status: ReportStatus;
  verification: VerificationStatus;
  confirmations_count: number;
  reported_at: string;
  receded_at: string | null;
  duration_minutes?: number | null;
  spot?: SpotSummary | null;
  photos?: ReportPhoto[];
}

export interface SpotDetail extends SpotSummary {
  avg_duration_minutes: number | null;
  active_reports_count: number;
  receded_reports_count: number;
  first_reported_at: string | null;
  last_reported_at: string | null;
  reports: FloodReport[];
}

export interface ReportFilters {
  hours: string;
  minDepth: number;
  status: string;
  query: string;
}
