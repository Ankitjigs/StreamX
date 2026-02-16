import { AnimatePresence } from "motion/react";
import { lazy, Suspense } from "react";
import type { VideoItem } from "../../shared/types";
import type { PlayerMode, SkipBurst } from "./hooks/useVideoPlayer";

const FullPlayer = lazy(async () => {
  const module = await import("./components/FullPlayer");
  return { default: module.FullBetaPlayer };
});

export interface PlayerShellProps {
  activeVideo: VideoItem | null;
  relatedVideos: VideoItem[];
  playerMode: PlayerMode;
  isPlaying: boolean;
  duration: number;
  currentTime: number;
  relatedExpanded: boolean;
  skipBursts: SkipBurst[];
  autoPlayNextActive: boolean;
  autoPlayNextSecondsLeft: number;
  autoPlayNextTitle: string | null;
  isPiPSupported: boolean;
  isInPiP: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  bindVideoElement: (el: HTMLVideoElement | null) => void;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
  onCancelAutoPlayNext: () => void;
  onSetRelatedExpanded: (
    value: boolean | ((current: boolean) => boolean),
  ) => void;
  onTogglePlayback: () => void;
  onTogglePiP: () => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  onSeek: (time: number) => void;
  onSelectRelated: (videoId: string) => void;
  onEnded: () => void;
  onLoadedMetadata: () => void;
  onTimeUpdate: () => void;
  onPlaybackStateChange: (
    playing: boolean,
    sourceElement: HTMLVideoElement | null,
  ) => void;
}

export function PlayerShell({
  activeVideo,
  relatedVideos,
  playerMode,
  isPlaying,
  duration,
  currentTime,
  relatedExpanded,
  skipBursts,
  autoPlayNextActive,
  autoPlayNextSecondsLeft,
  autoPlayNextTitle,
  isPiPSupported,
  isInPiP,
  videoRef,
  bindVideoElement,
  onMinimize,
  onRestore,
  onClose,
  onCancelAutoPlayNext,
  onSetRelatedExpanded,
  onTogglePlayback,
  onTogglePiP,
  onSkipBack,
  onSkipForward,
  onSeek,
  onSelectRelated,
  onEnded,
  onLoadedMetadata,
  onTimeUpdate,
  onPlaybackStateChange,
}: PlayerShellProps) {
  return (
    <AnimatePresence initial={false}>
      {activeVideo && playerMode !== "hidden" ? (
        <Suspense fallback={null}>
          <FullPlayer
            key="video-player-shell"
            activeVideo={activeVideo}
            relatedVideos={relatedVideos}
            playerMode={playerMode}
            isPlaying={isPlaying}
            duration={duration}
            currentTime={currentTime}
            relatedExpanded={relatedExpanded}
            skipBursts={skipBursts}
            autoPlayNextActive={autoPlayNextActive}
            autoPlayNextSecondsLeft={autoPlayNextSecondsLeft}
            autoPlayNextTitle={autoPlayNextTitle}
            isPiPSupported={isPiPSupported}
            isInPiP={isInPiP}
            videoRef={videoRef}
            bindVideoElement={bindVideoElement}
            onMinimize={onMinimize}
            onRestore={onRestore}
            onClose={onClose}
            onCancelAutoPlayNext={onCancelAutoPlayNext}
            onSetRelatedExpanded={onSetRelatedExpanded}
            onTogglePlayback={onTogglePlayback}
            onTogglePiP={onTogglePiP}
            onSkipBack={onSkipBack}
            onSkipForward={onSkipForward}
            onSeek={onSeek}
            onSelectRelated={onSelectRelated}
            onEnded={onEnded}
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
            onPlaybackStateChange={onPlaybackStateChange}
          />
        </Suspense>
      ) : null}
    </AnimatePresence>
  );
}
