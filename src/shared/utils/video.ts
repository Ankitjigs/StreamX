import type { VideoCategory, VideoItem } from "../types";

export function groupByCategory(
  items: VideoItem[],
): Record<VideoCategory, VideoItem[]> {
  return items.reduce(
    (acc, item) => {
      acc[item.category].push(item);
      return acc;
    },
    {
      Tech: [],
      Travel: [],
      Food: [],
      Music: [],
      Science: [],
    } as Record<VideoCategory, VideoItem[]>,
  );
}
