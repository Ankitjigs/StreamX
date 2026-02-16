import { memo, useEffect, useRef, useState } from "react";
import type { VideoCategory, VideoItem } from "../../shared/types";
import { VideoCard } from "./components/VideoCard";

interface VideoFeedProps {
  categoryEntries: [VideoCategory, VideoItem[]][];
  onOpenVideo: (id: string) => void;
}

const PAGE_SIZE = 6;

interface CategorySectionProps {
  category: VideoCategory;
  items: VideoItem[];
  onOpenVideo: (id: string) => void;
}

const CategorySection = memo(function CategorySection({
  category,
  items,
  onOpenVideo,
}: CategorySectionProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [category]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry.isIntersecting) {
          return;
        }

        setVisibleCount((current) =>
          Math.min(current + PAGE_SIZE, items.length),
        );
      },
      { rootMargin: "360px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [items.length]);

  const visibleItems = items.slice(0, visibleCount);
  const hasMore = visibleCount < items.length;
  const skeletonCount = hasMore ? 2 : 0;

  return (
    <section className="rounded-2xl" key={category}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold tracking-tight">{category}</h2>
        <span className="text-xs text-white/70">
          {visibleItems.length}/{items.length} videos
        </span>
      </div>

      <div className="grid gap-3 sm:gap-8! lg:grid-cols-2! xl:grid-cols-3!">
        {visibleItems.map((video) => (
          <VideoCard key={video.id} video={video} onOpen={onOpenVideo} />
        ))}

        {Array.from({ length: skeletonCount }).map((_, index) => (
          <div
            className="overflow-hidden rounded-xl"
            key={`${category}-sk-${index}`}
            aria-hidden="true"
          >
            <div className="aspect-video w-full animate-pulse rounded-xl bg-white/10" />
            <div className="mt-2 h-2.5 w-[92%] animate-pulse rounded-full bg-white/10" />
            <div className="mt-2 h-2.5 w-[65%] animate-pulse rounded-full bg-white/10" />
          </div>
        ))}
      </div>

      <div ref={sentinelRef} aria-hidden="true" />
      {hasMore ? (
        <p className="mt-2 text-xs text-white/70">Loading more...</p>
      ) : null}
    </section>
  );
});

export const VideoFeed = memo(function VideoFeed({
  categoryEntries,
  onOpenVideo,
}: VideoFeedProps) {
  if (categoryEntries.length === 0) {
    return (
      <main className="grid gap-8 px-4 md:px-5!">
        <section className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center">
          <h2 className="text-lg font-semibold">
            No videos in this category yet
          </h2>
          <p className="mt-1 text-sm text-white/70">
            Try switching category filters.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="grid gap-8 px-4 md:px-5!">
      {categoryEntries.map(([category, items]) => (
        <CategorySection
          key={category}
          category={category}
          items={items}
          onOpenVideo={onOpenVideo}
        />
      ))}
    </main>
  );
});
