import { memo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../../../shared/utils/cn";
import type { SkipBurst } from "../hooks/useVideoPlayer";

interface PlayPauseFeedbackState {
  id: number;
  icon: "play" | "pause";
}

interface PlayerOverlayProps {
  showHints: boolean;
  skipBursts: SkipBurst[];
  playPauseFeedback: PlayPauseFeedbackState | null;
  autoPlayNextActive: boolean;
  autoPlayNextSecondsLeft: number;
  autoPlayNextTitle: string | null;
  isDraggingToMini: boolean;
  iconButtonClass: string;
  onCancelAutoPlayNext: () => void;
}

export type { PlayPauseFeedbackState };

export const PlayerOverlay = memo(function PlayerOverlay({
  showHints,
  skipBursts,
  playPauseFeedback,
  autoPlayNextActive,
  autoPlayNextSecondsLeft,
  autoPlayNextTitle,
  isDraggingToMini,
  iconButtonClass,
  onCancelAutoPlayNext,
}: PlayerOverlayProps) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-linear-to-b from-black/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-linear-to-t from-black/58 to-transparent" />

      <AnimatePresence>
        {showHints && !isDraggingToMini ? (
          <motion.div
            className="pointer-events-none absolute top-4 left-4 grid gap-1 text-xs text-white/82 [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <p>Swipe down to minimize</p>
            <p>Swipe up for details</p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {!isDraggingToMini
          ? skipBursts.map((burst) => (
              <motion.div
                key={burst.id}
                className={cn(
                  "pointer-events-none absolute top-1/2 z-5 flex h-22.5 w-22.5 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-white/20 bg-black/46 text-white shadow-[0_16px_34px_rgba(0,0,0,0.36)] backdrop-blur-[3px] md:h-27! md:w-27!",
                  burst.direction === "forward"
                    ? "right-4 md:right-8!"
                    : "left-4 md:left-8!",
                )}
                initial={{
                  opacity: 0,
                  x: burst.direction === "forward" ? 24 : -24,
                  scale: 0.84,
                }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 1.14 }}
              >
                <span
                  className="material-symbols-rounded text-[34px] md:text-[40px]!"
                  aria-hidden="true"
                >
                  {burst.direction === "forward" ? "forward_10" : "replay_10"}
                </span>
                <span className="text-xs font-semibold tracking-wide md:text-sm!">
                  {burst.label}
                </span>
              </motion.div>
            ))
          : null}
      </AnimatePresence>

      <AnimatePresence>
        {playPauseFeedback && !isDraggingToMini ? (
          <div className="pointer-events-none absolute top-1/2 left-1/2 z-5 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              key={playPauseFeedback.id}
              className="flex h-23 w-23 items-center justify-center rounded-full border border-white/20 bg-black/46 shadow-[0_16px_34px_rgba(0,0,0,0.36)] backdrop-blur-[3px] md:h-27! md:w-27!"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.18 }}
              transition={{ duration: 0.26 }}
            >
              <span
                className="material-symbols-rounded text-[44px] text-white md:text-[64px]!"
                aria-hidden="true"
              >
                {playPauseFeedback.icon === "play" ? "play_arrow" : "pause"}
              </span>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {autoPlayNextActive && !isDraggingToMini ? (
          <motion.div
            className="absolute right-3 bottom-24 left-3 flex items-center justify-between gap-2 rounded-xl border border-white/16 bg-[#030c10bf] px-2.5 py-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <div>
              <p className="m-0 text-xs text-[#f5c26b]">
                Up next in {autoPlayNextSecondsLeft}s
              </p>
              <span className="text-sm text-white">{autoPlayNextTitle}</span>
            </div>
            <button
              type="button"
              className={iconButtonClass}
              data-tooltip="Cancel autoplay"
              onClick={onCancelAutoPlayNext}
              aria-label="Cancel autoplay"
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
