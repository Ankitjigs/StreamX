import { memo } from "react";
import type { VideoCategory, VideoItem } from "../../shared/types";
import { VideoFeed } from "../../features/feed/VideoFeed";
import { Header } from "./components/Header";
import { AnimatePresence, motion } from "motion/react";

interface HomePageProps {
  activeFilter: "All" | VideoCategory;
  categoryEntries: [VideoCategory, VideoItem[]][];
  onSetActiveFilter: (filter: "All" | VideoCategory) => void;
  onOpenVideo: (videoId: string) => void;
  onClosePlayer: () => void;
  groupedVideos: Record<VideoCategory, VideoItem[]>;
}

export const HomePage = memo(function HomePage({
  activeFilter,
  categoryEntries,
  onSetActiveFilter,
  onOpenVideo,
  onClosePlayer,
  groupedVideos,
}: HomePageProps) {
  return (
    <>
      <Header
        onClosePlayer={onClosePlayer}
        onSetActiveFilter={onSetActiveFilter}
        activeFilter={activeFilter}
        groupedVideos={groupedVideos}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeFilter}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.22 }}
        >
          <VideoFeed
            categoryEntries={categoryEntries}
            onOpenVideo={onOpenVideo}
          />
        </motion.div>
      </AnimatePresence>
    </>
  );
});
