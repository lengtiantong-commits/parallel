export type TimelineType = 'fact' | 'inference' | 'fiction';

export interface WorldArchive {
  world_id: string;
  hypothesis: string;
  generated_at: string;
  world_name: string;
  divergence_point: string;
  overview: string;
  timeline: { year: string; event: string; impact: string; type: TimelineType }[];
  civilization: { technology: string; society: string; culture: string; economy: string };
  daily_life: string;
  news: { date: string; headline: string; content: string }[];
  future: string;
}
