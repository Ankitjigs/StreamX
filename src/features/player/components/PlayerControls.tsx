import { memo, useEffect, useState } from "react";
import type { MutableRefObject } from "react";
import { formatTime } from "../../../shared/utils/time";

interface PlayerControlsProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  durationFallback: number;
  isPlaybackInteractive: boolean;
  externalVolume: number;
  externalMuted: boolean;
  onExternalVolumeChange: (value: number) => void;
  onExternalToggleMute: () => void;
  isFullscreen: boolean;
  isPiPSupported: boolean;
  isInPiP: boolean;
  isDesktopLike: boolean;
  iconButtonClass: string;
  videoRef: MutableRefObject<HTMLVideoElement | null>;
  videoId: string;
  onTogglePlayback: () => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  onTogglePiP: () => void;
  onToggleFullscreen: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onRevealControls: () => void;
}

export const PlayerControls = memo(function PlayerControls({
  isPlaying,
  currentTime,
  duration,
  durationFallback,
  isPlaybackInteractive,
  externalVolume,
  externalMuted,
  onExternalVolumeChange,
  onExternalToggleMute,
  isFullscreen,
  isPiPSupported,
  isInPiP,
  isDesktopLike,
  iconButtonClass,
  videoRef,
  videoId,
  onTogglePlayback,
  onSkipBack,
  onSkipForward,
  onTogglePiP,
  onToggleFullscreen,
  onMinimize,
  onClose,
  onRevealControls,
}: PlayerControlsProps) {
  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem("streamx-volume");
    return saved !== null ? Number(saved) : 0.85;
  });
  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem("streamx-muted") === "true";
  });

  // Persist volume & mute to localStorage
  useEffect(() => {
    localStorage.setItem("streamx-volume", String(volume));
    localStorage.setItem("streamx-muted", String(isMuted));
  }, [volume, isMuted]);

  const totalDuration = duration || durationFallback;
  const effectiveVolume = isPlaybackInteractive
    ? isMuted
      ? 0
      : volume
    : externalMuted
      ? 0
      : externalVolume;
  const volumeIcon =
    effectiveVolume <= 0.01
      ? "volume_off"
      : effectiveVolume < 0.5
        ? "volume_down"
        : "volume_up";
  const showPiPControl = isPiPSupported && isDesktopLike;

  // Sync volume to the video element
  useEffect(() => {
    if (!isPlaybackInteractive) {
      return;
    }
    const element = videoRef.current;
    if (!element) return;
    element.volume = Math.min(1, Math.max(0, volume));
    element.muted = isMuted || volume <= 0.01;
  }, [isPlaybackInteractive, videoRef, volume, isMuted, videoId]);

  const handleVolumeChange = (nextVolume: number): void => {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    if (isPlaybackInteractive) {
      setVolume(clamped);
      setIsMuted(clamped <= 0.01);
    } else {
      onExternalVolumeChange(clamped);
      if (clamped > 0.01 && externalMuted) {
        onExternalToggleMute();
      }
    }
    onRevealControls();
  };

  const handleToggleMute = (): void => {
    if (isPlaybackInteractive) {
      // If unmuting with near-zero volume, restore to audible level
      if (isMuted && volume <= 0.01) {
        setVolume(0.5);
      }
      setIsMuted((prev) => !prev);
    } else {
      onExternalToggleMute();
      if (externalMuted && externalVolume <= 0.01) {
        onExternalVolumeChange(0.5);
      }
    }
    onRevealControls();
  };

  return (
    <div className="mt-2 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={iconButtonClass}
          data-tooltip={isPlaying ? "Pause" : "Play"}
          onClick={onTogglePlayback}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            {isPlaying ? "pause" : "play_arrow"}
          </span>
        </button>

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip="Skip back 10 seconds"
          onClick={onSkipBack}
          aria-label="Skip back 10 seconds"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            replay_10
          </span>
        </button>

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip="Skip forward 10 seconds"
          onClick={onSkipForward}
          aria-label="Skip forward 10 seconds"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            forward_10
          </span>
        </button>

        <div className="group/volume flex items-center">
          <button
            type="button"
            className={iconButtonClass}
            data-tooltip={effectiveVolume <= 0.01 ? "Unmute" : "Mute"}
            onClick={handleToggleMute}
            aria-label={effectiveVolume <= 0.01 ? "Unmute" : "Mute"}
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              {volumeIcon}
            </span>
          </button>
          <div className="hidden relative -top-1 pl-1 pr-1 transition-all duration-150 lg:block! lg:max-w-0! lg:opacity-0! lg:group-hover/volume:max-w-28! lg:group-hover/volume:opacity-100! lg:group-focus-within/volume:max-w-28! lg:group-focus-within/volume:opacity-100!">
            <input
              aria-label="Volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={effectiveVolume}
              className="volume-slider w-24"
              style={{
                background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${
                  effectiveVolume * 100
                }%, rgba(255,255,255,0.28) ${effectiveVolume * 100}%, rgba(255,255,255,0.28) 100%)`,
              }}
              onChange={(event) =>
                handleVolumeChange(Number(event.target.value))
              }
            />
          </div>
        </div>

        <span className="text-xs font-medium text-white/90 md:text-sm!">
          {`${formatTime(currentTime)} / ${formatTime(totalDuration)}`}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {isPlaybackInteractive && showPiPControl ? (
          <button
            type="button"
            className={iconButtonClass}
            data-tooltip={
              isInPiP ? "Exit picture in picture" : "Enter picture in picture"
            }
            onClick={onTogglePiP}
            aria-label={
              isInPiP ? "Exit picture in picture" : "Enter picture in picture"
            }
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              {isInPiP
                ? "picture_in_picture_alt_off"
                : "picture_in_picture_alt"}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip="Minimize player"
          onClick={onMinimize}
          aria-label="Minimize player"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            vertical_align_bottom
          </span>
        </button>

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            {isFullscreen ? "fullscreen_exit" : "fullscreen"}
          </span>
        </button>

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip="Close player"
          onClick={onClose}
          aria-label="Close player"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            close
          </span>
        </button>
      </div>
    </div>
  );
});
