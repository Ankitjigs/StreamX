export type VideoCategory = "Tech" | "Travel" | "Food" | "Music" | "Science";

export interface VideoItem {
  id: string;
  title: string;
  durationSeconds: number;
  category: VideoCategory;
  thumbnailUrl: string;
  videoUrl: string;
}
