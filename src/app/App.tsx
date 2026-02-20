import { LayoutGroup } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { videos } from "../shared/data/videosDataset";
import { useVideoPlayer } from "../features/player/hooks/useVideoPlayer";
import type { VideoCategory, VideoItem } from "../shared/types";
import { groupByCategory } from "../shared/utils/video";
import { HomePage } from "../pages/home/HomePage";
import { PlayerShell } from "../features/player";

const groupedVideos = groupByCategory(videos);

export default function App() {
  const [activeFilter, setActiveFilter] = useState<"All" | VideoCategory>(
    "All",
  );

  const {
    activeVideo,
    relatedVideos,
    playerMode,
    isPlaying,
    duration,
    currentTime,
    relatedExpanded,
    skipBursts,
    autoPlayNext,
    isPiPSupported,
    isInPiP,
    videoRef,
    bindVideoElement,
    setRelatedExpanded,
    openVideo,
    closePlayer,
    minimizePlayer,
    restorePlayer,
    updatePlaybackMode,
    togglePictureInPicture,
    cancelAutoPlayNext,
    handleLoadedMetadata,
    handleTimeUpdate,
    handlePlaybackStateChange,
    handleVideoEnded,
    seekTo,
    skipBy,
  } = useVideoPlayer();

  const categoryEntries = useMemo(() => {
    const allEntries = Object.entries(groupedVideos) as [
      VideoCategory,
      VideoItem[],
    ][];
    if (activeFilter === "All") {
      return allEntries;
    }

    return allEntries.filter(([category]) => category === activeFilter);
  }, [activeFilter]);

  const handleOpenVideo = useCallback(
    (videoId: string): void => {
      openVideo(videoId);
    },
    [openVideo],
  );

  const handleClosePlayer = useCallback((): void => {
    closePlayer();
  }, [closePlayer]);

  const handleSelectRelatedVideo = useCallback(
    (videoId: string): void => {
      openVideo(videoId);
    },
    [openVideo],
  );

  const handleSetActiveFilter = useCallback(
    (filter: "All" | VideoCategory): void => {
      setActiveFilter(filter);
    },
    [],
  );

  return (
    <LayoutGroup>
      <div className="pb-30">
        <div className="mx-auto w-full max-w-345">
          <HomePage
            activeFilter={activeFilter}
            categoryEntries={categoryEntries}
            onSetActiveFilter={handleSetActiveFilter}
            onOpenVideo={handleOpenVideo}
            onClosePlayer={handleClosePlayer}
            groupedVideos={groupedVideos}
          />
        </div>

        <div className="mx-auto w-full max-w-345">
          <PlayerShell
            activeVideo={activeVideo}
            relatedVideos={relatedVideos}
            playerMode={playerMode}
            isPlaying={isPlaying}
            duration={duration}
            currentTime={currentTime}
            relatedExpanded={relatedExpanded}
            skipBursts={skipBursts}
            autoPlayNextActive={autoPlayNext.active}
            autoPlayNextSecondsLeft={autoPlayNext.secondsLeft}
            autoPlayNextTitle={autoPlayNext.nextVideo?.title ?? null}
            isPiPSupported={isPiPSupported}
            isInPiP={isInPiP}
            videoRef={videoRef}
            bindVideoElement={bindVideoElement}
            onMinimize={minimizePlayer}
            onRestore={restorePlayer}
            onClose={handleClosePlayer}
            onCancelAutoPlayNext={cancelAutoPlayNext}
            onSetRelatedExpanded={setRelatedExpanded}
            onTogglePlayback={() => updatePlaybackMode(!isPlaying)}
            onTogglePiP={() => void togglePictureInPicture()}
            onSkipBack={() => skipBy(-10)}
            onSkipForward={() => skipBy(10)}
            onSeek={seekTo}
            onSelectRelated={handleSelectRelatedVideo}
            onEnded={handleVideoEnded}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onPlaybackStateChange={handlePlaybackStateChange}
          />
        </div>
      </div>
    </LayoutGroup>
  );
}
