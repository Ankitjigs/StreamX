import type { MouseEvent } from "react";
import { memo, useCallback, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../../../shared/utils/cn";
import type { VideoItem } from "../../../shared/types";

interface MiniPlayerProps {
  activeVideo: VideoItem;
  isPlaying: boolean;
  isPlaybackInteractive: boolean;
  isPiPSupported: boolean;
  isInPiP: boolean;
  isDesktopLike: boolean;
  autoPlayNextActive: boolean;
  autoPlayNextSecondsLeft: number;
  iconButtonClass: string;
  onTogglePlayback: () => void;
  onTogglePiP: () => void;
  onRestore: () => void;
  onClose: () => void;
  onCancelAutoPlayNext: () => void;
}

export const MiniPlayer = memo(function MiniPlayer({
  activeVideo,
  isPlaying,
  isPlaybackInteractive,
  isPiPSupported,
  isInPiP,
  isDesktopLike,
  autoPlayNextActive,
  autoPlayNextSecondsLeft,
  iconButtonClass,
  onTogglePlayback,
  onTogglePiP,
  onRestore,
  onClose,
  onCancelAutoPlayNext,
}: MiniPlayerProps) {
  const lockUntilRef = useRef<number>(0);

  const isLocked = (): boolean => Date.now() < lockUntilRef.current;

  const runAction = useCallback(
    (event: MouseEvent<HTMLElement>, action: () => void): void => {
      event.stopPropagation();
      if (isLocked()) return;
      lockUntilRef.current = Date.now() + 220;
      action();
    },
    [],
  );

  const showPiPControl =
    isPlaybackInteractive && isPiPSupported && isDesktopLike;

  return (
    <>
      <div className="min-w-0">
        <p className="line-clamp-2 text-sm font-medium">{activeVideo.title}</p>
        <span className="text-xs text-white/70">{activeVideo.category}</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          className={iconButtonClass}
          data-tooltip={isPlaying ? "Pause" : "Play"}
          aria-label={isPlaying ? "Pause" : "Play"}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => runAction(event, onTogglePlayback)}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            {isPlaying ? "pause" : "play_arrow"}
          </span>
        </button>

        {showPiPControl ? (
          <button
            type="button"
            className={iconButtonClass}
            data-tooltip={
              isInPiP ? "Exit picture in picture" : "Enter picture in picture"
            }
            aria-label={
              isInPiP ? "Exit picture in picture" : "Enter picture in picture"
            }
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => runAction(event, onTogglePiP)}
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
          data-tooltip="Maximize player"
          aria-label="Maximize player"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => runAction(event, onRestore)}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            open_in_full
          </span>
        </button>

        <button
          type="button"
          className={iconButtonClass}
          data-tooltip="Close player"
          aria-label="Close player"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => runAction(event, onClose)}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <AnimatePresence>
        {autoPlayNextActive ? (
          <motion.div
            className="mini-next-banner absolute right-2.5 bottom-[calc(100%+0.42rem)] left-2.5 flex items-center justify-between rounded-lg border border-white/10 bg-[#0d242a]/98 px-2 py-1.5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(event) => event.stopPropagation()}
          >
            <p className="m-0 text-xs text-white/70">
              Next in {autoPlayNextSecondsLeft}s
            </p>
            <button
              type="button"
              className={cn(iconButtonClass, "h-7 w-7")}
              data-tooltip="Cancel autoplay"
              aria-label="Cancel autoplay"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => runAction(event, onCancelAutoPlayNext)}
            >
              <span className="material-symbols-rounded" aria-hidden="true">
                close
              </span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
});
