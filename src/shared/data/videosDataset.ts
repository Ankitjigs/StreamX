import { dataset } from "./dataset";
import type { VideoItem, VideoMediaType } from "../types";

const normalizeMediaType = (mediaType: string): VideoMediaType => {
  return mediaType.toUpperCase() === "YOUTUBE" ? "YOUTUBE" : "VIDEO";
};

export const videos: VideoItem[] = dataset.categories.flatMap(
  ({ category, contents }) =>
    contents.map((item, index) => ({
      id: `${category.slug}-${item.slug || index}`,
      title: item.title.trim(),
      durationSeconds: null,
      category: category.name,
      thumbnailUrl: item.thumbnailUrl.trim(),
      videoUrl: item.mediaUrl.trim(),
      mediaType: normalizeMediaType(item.mediaType),
    })),
);
