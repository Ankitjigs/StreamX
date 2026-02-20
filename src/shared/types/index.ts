export type VideoCategory = string;

export type VideoMediaType = "VIDEO" | "YOUTUBE";

export interface VideoItem {
  id: string;
  title: string;
  durationSeconds: number | null;
  category: VideoCategory;
  thumbnailUrl: string;
  videoUrl: string;
  mediaType: VideoMediaType;
}
