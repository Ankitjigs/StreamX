import type { VideoCategory, VideoItem } from "../types";

export function groupByCategory(
  items: VideoItem[],
): Record<VideoCategory, VideoItem[]> {
  return items.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<VideoCategory, VideoItem[]>);
}

export const getYouTubeVideoId = (
  input: string | VideoItem | null | undefined,
): string | null => {
  const urlString =
    typeof input === "string" ? input : (input?.videoUrl ?? null);

  if (!urlString) {
    return null;
  }

  try {
    const url = new URL(urlString);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    const path = url.pathname;

    if (host === "youtu.be") {
      return path.split("/")[1] ?? null;
    }

    if (path.includes("/embed/")) {
      return path.split("/embed/")[1]?.split("/")[0] ?? null;
    }

    if (path.includes("/shorts/")) {
      return path.split("/shorts/")[1]?.split("/")[0] ?? null;
    }

    return url.searchParams.get("v");
  } catch {
    return null;
  }
};
