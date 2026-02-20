import { memo, useEffect, useState } from "react";
import { motion } from "motion/react";
import { cn } from "../../../shared/utils/cn";
import type { VideoItem } from "../../../shared/types";
import { formatTime } from "../../../shared/utils/time";
import { resolveYouTubeDurationSeconds } from "../../../shared/utils/youtubeDuration";

interface VideoCardProps {
  video: VideoItem;
  onOpen: (id: string) => void;
}

export const VideoCard = memo(function VideoCard({
  video,
  onOpen,
}: VideoCardProps) {
  const [resolvedDuration, setResolvedDuration] = useState<number | null>(
    video.durationSeconds,
  );

  useEffect(() => {
    let cancelled = false;
    setResolvedDuration(video.durationSeconds);

    if (video.durationSeconds != null || video.mediaType !== "YOUTUBE") {
      return;
    }

    void resolveYouTubeDurationSeconds(video.videoUrl).then((duration) => {
      if (cancelled || duration == null) {
        return;
      }
      setResolvedDuration(duration);
    });

    return () => {
      cancelled = true;
    };
  }, [video.durationSeconds, video.mediaType, video.videoUrl]);

  return (
    <motion.button
      type="button"
      className={cn(
        "group grid cursor-pointer gap-2 rounded-2xl text-left text-inherit",
      )}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
      onClick={() => onOpen(video.id)}
    >
      <motion.div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#294850] lg:aspect-[16/8.8]!">
        <img
          className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-active:bg-black/20 lg:group-hover:bg-black/18!" />
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex!">
          <span className="material-symbols-rounded rounded-full bg-black/55 p-2 text-[28px] text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            play_arrow
          </span>
        </div>
        {resolvedDuration != null ? (
          <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
            {formatTime(resolvedDuration)}
          </span>
        ) : null}
      </motion.div>

      <div className="grid grid-cols-[1fr_auto] items-start gap-2.5 px-0.5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[0.95rem] leading-[1.34] font-semibold tracking-[-0.01em]">
            {video.title}
          </h3>
        </div>

        <span className="self-center rounded-full border border-white/14 bg-white/10 px-2 py-1 text-[0.64rem] font-medium text-white/75 backdrop-blur-sm">
          {video.category}
        </span>
      </div>
    </motion.button>
  );
});
