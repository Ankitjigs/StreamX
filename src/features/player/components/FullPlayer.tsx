import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, MutableRefObject, RefCallback } from "react";

import { cn } from "../../../shared/utils/cn";
import type { VideoItem } from "../../../shared/types";
import type { PlayerMode, SkipBurst } from "../hooks/useVideoPlayer";
import { PlayerOverlay } from "./PlayerOverlay";
import type { PlayPauseFeedbackState } from "./PlayerOverlay";
import { MiniPlayer } from "./MiniPlayer";
import { SeekBar } from "./SeekBar";
import { PlayerControls } from "./PlayerControls";
import { RelatedVideosPanel } from "./RelatedVideosPanel";

interface FullPlayerProps {
  activeVideo: VideoItem;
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
  videoRef: MutableRefObject<HTMLVideoElement | null>;
  bindVideoElement: RefCallback<HTMLVideoElement>;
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
  onSeek: (value: number) => void;
  onSelectRelated: (id: string) => void;
  onEnded: () => void;
  onLoadedMetadata: () => void;
  onTimeUpdate: () => void;
  onPlaybackStateChange: (
    playing: boolean,
    sourceElement: HTMLVideoElement | null,
  ) => void;
}

const HINT_SEEN_KEY = "custom-player-hint-seen";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#09181d]/72 text-white transition-colors duration-150 hover:border-[#f5c26b]/55 hover:bg-[#f5c26b]/22 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c26b]/80";

// ──── fullscreen utilities (stateless, module-level for stable refs) ────
const getFullscreenElement = (): Element | null => {
  if (typeof document === "undefined") return null;
  const webkitFullscreenElement = (
    document as Document & { webkitFullscreenElement?: Element | null }
  ).webkitFullscreenElement;
  return document.fullscreenElement ?? webkitFullscreenElement ?? null;
};

const exitFullscreenIfActive = async (): Promise<void> => {
  if (typeof document === "undefined") return;
  if (document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {});
    return;
  }
  const webkitExitFullscreen = (
    document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
    }
  ).webkitExitFullscreen;
  if (webkitExitFullscreen) {
    await Promise.resolve(webkitExitFullscreen.call(document)).catch(() => {});
  }
};

export function FullBetaPlayer({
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
}: FullPlayerProps) {
  // ──── orchestrator state ────
  const [controlsVisible, setControlsVisible] = useState(false);
  const [isDraggingToMini, setIsDraggingToMini] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [isDesktopLike, setIsDesktopLike] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDesktopWidth, setIsDesktopWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [isNarrowPortrait, setIsNarrowPortrait] = useState(false);
  const [playPauseFeedback, setPlayPauseFeedback] =
    useState<PlayPauseFeedbackState | null>(null);

  // ──── refs ────
  const playerRootRef = useRef<HTMLElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const openedAtRef = useRef<number>(Date.now());
  const miniInteractionLockUntilRef = useRef<number>(0);
  const suppressVideoClickUntilRef = useRef<number>(0);
  const isPlayingRef = useRef(isPlaying);
  const isFullscreenRef = useRef(isFullscreen);
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});

  // keep refs in sync each render (no re-render cost)
  isPlayingRef.current = isPlaying;
  isFullscreenRef.current = isFullscreen;

  // ──── derived ────
  const isMini = playerMode === "mini";
  const controlsShown = controlsVisible && !isDraggingToMini;
  const isMobilePortrait = !isMini && !isDesktopLike && isNarrowPortrait;

  // ──── stable helpers (useCallback — safe to pass as props) ────
  const revealControls = useCallback((): void => {
    setControlsVisible(true);
  }, []);

  const lockVideoSurfaceClick = useCallback((ms = 280): void => {
    suppressVideoClickUntilRef.current = Date.now() + ms;
  }, []);

  const lockMiniInteractions = useCallback((ms = 220): void => {
    miniInteractionLockUntilRef.current = Date.now() + ms;
  }, []);

  const isMiniInteractionLocked = (): boolean =>
    Date.now() < miniInteractionLockUntilRef.current;

  // ──── fullscreen ────
  const toggleFullscreen = useCallback(async (): Promise<void> => {
    if (typeof document === "undefined") return;
    const root = playerRootRef.current;
    if (!root) return;

    const currentFullscreenElement = getFullscreenElement();
    if (currentFullscreenElement) {
      await exitFullscreenIfActive();
      return;
    }

    const requestFullscreen = (
      root as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      }
    ).requestFullscreen?.bind(root);
    if (requestFullscreen) {
      await requestFullscreen().catch(() => {});
      return;
    }

    const webkitRequestFullscreen = (
      root as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      }
    ).webkitRequestFullscreen;
    if (webkitRequestFullscreen) {
      await Promise.resolve(webkitRequestFullscreen.call(root)).catch(() => {});
    }
  }, []);

  const handleToggleFullscreen = useCallback((): void => {
    void toggleFullscreen();
  }, [toggleFullscreen]);

  const handleMinimizeAction = useCallback((): void => {
    if (isFullscreenRef.current) {
      void exitFullscreenIfActive();
    }
    lockVideoSurfaceClick(360);
    lockMiniInteractions(320);
    setControlsVisible(false);
    window.requestAnimationFrame(() => {
      onMinimize();
    });
  }, [lockVideoSurfaceClick, lockMiniInteractions, onMinimize]);

  // ──── play/pause feedback ────
  const showPlayPauseFeedbackFn = useCallback((nextPlaying: boolean): void => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setPlayPauseFeedback({
      id: Date.now(),
      icon: nextPlaying ? "play" : "pause",
    });
    feedbackTimerRef.current = window.setTimeout(() => {
      setPlayPauseFeedback(null);
      feedbackTimerRef.current = null;
    }, 480);
  }, []);

  const togglePlaybackWithFeedback = useCallback((): void => {
    showPlayPauseFeedbackFn(!isPlayingRef.current);
    onTogglePlayback();
  }, [showPlayPauseFeedbackFn, onTogglePlayback]);

  // ──── video surface click ────
  const handleVideoSurfaceClick = (): void => {
    if (Date.now() - openedAtRef.current < 280) {
      revealControls();
      return;
    }
    if (isDesktopLike) {
      togglePlaybackWithFeedback();
      revealControls();
      return;
    }
    setControlsVisible((previous) => !previous);
  };

  // ──── mini-player click ────
  const handleMiniRootClick = (event: MouseEvent<HTMLElement>): void => {
    if (!isMini) return;
    if (isMiniInteractionLocked()) return;
    const target = event.target as HTMLElement;
    if (target.closest("button") || target.closest(".mini-next-banner")) return;
    onRestore();
  };

  // ──── effects ────
  // Controls auto-hide
  useEffect(() => {
    if (!controlsVisible) return;
    const timer = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [controlsVisible]);

  // Desktop + breakpoint detection (matchMedia — fires only on boolean transitions)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mqDesktop = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 1024px)",
    );
    const updateDesktop = (): void => setIsDesktopLike(mqDesktop.matches);
    updateDesktop();
    mqDesktop.addEventListener("change", updateDesktop);

    const mqDesktopWidth = window.matchMedia("(min-width: 1024px)");
    const updateDesktopWidth = (): void =>
      setIsDesktopWidth(mqDesktopWidth.matches);
    updateDesktopWidth();
    mqDesktopWidth.addEventListener("change", updateDesktopWidth);

    const mqPortrait = window.matchMedia(
      "(max-width: 767px) and (orientation: portrait)",
    );
    const updatePortrait = (): void => setIsNarrowPortrait(mqPortrait.matches);
    updatePortrait();
    mqPortrait.addEventListener("change", updatePortrait);

    return () => {
      mqDesktop.removeEventListener("change", updateDesktop);
      mqDesktopWidth.removeEventListener("change", updateDesktopWidth);
      mqPortrait.removeEventListener("change", updatePortrait);
    };
  }, []);

  // Hint display
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = window.localStorage.getItem(HINT_SEEN_KEY);
    if (seen) return;
    setShowHints(true);
    const timer = window.setTimeout(() => {
      setShowHints(false);
      window.localStorage.setItem(HINT_SEEN_KEY, "1");
    }, 2600);
    return () => window.clearTimeout(timer);
  }, []);

  // Track when video changes
  useEffect(() => {
    openedAtRef.current = Date.now();
  }, [activeVideo.id]);

  // Lock mini interactions on mode change
  useEffect(() => {
    if (isMini) {
      lockMiniInteractions();
      setIsDraggingToMini(false);
    }
  }, [isMini, lockMiniInteractions]);

  // Body overflow lock
  useEffect(() => {
    if (isMini) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [isMini]);

  // Fullscreen sync
  useEffect(() => {
    const syncFullscreen = (): void => {
      const root = playerRootRef.current;
      const fullscreenElement = getFullscreenElement();
      setIsFullscreen(Boolean(root && fullscreenElement === root));
    };
    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener(
      "webkitfullscreenchange",
      syncFullscreen as EventListener,
    );
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener(
        "webkitfullscreenchange",
        syncFullscreen as EventListener,
      );
    };
  }, []);

  // Keyboard shortcuts — H1: ref pattern avoids effect re-subscription
  keyHandlerRef.current = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }

    if (
      event.code === "Space" &&
      !event.repeat &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      togglePlaybackWithFeedback();
      revealControls();
      return;
    }

    if (event.code === "ArrowLeft") {
      event.preventDefault();
      onSkipBack();
      revealControls();
      return;
    }

    if (event.code === "ArrowRight") {
      event.preventDefault();
      onSkipForward();
      revealControls();
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => keyHandlerRef.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // ──── render ────
  return (
    <motion.section
      ref={playerRootRef}
      className={cn(
        "fixed overflow-hidden will-change-transform",
        isMini
          ? "inset-x-0 bottom-0 z-24 pointer-events-none"
          : isFullscreen
            ? "inset-0 z-30 bg-black"
            : "inset-0 z-30 bg-[#081a1f]",
      )}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: isMini ? 0.16 : 0.2, ease: [0.22, 1, 0.36, 1] }}
      onWheel={(event) => {
        if (isMini || !isDesktopLike || relatedExpanded) return;
        if (event.deltaY > 16) {
          onSetRelatedExpanded(true);
        }
      }}
    >
      <div
        className={cn(
          "mx-auto w-full",
          isMini
            ? "h-auto px-0 py-0"
            : isFullscreen
              ? "h-full max-w-none px-0 py-0"
              : "h-full max-w-380 px-0 pt-0 lg:px-4 lg:py-4",
        )}
      >
        <motion.div
          className={cn(
            "relative bg-black",
            isMini
              ? "pointer-events-auto grid h-24.5 grid-cols-[118px_1fr_auto] items-center gap-2 overflow-visible border-t border-white/10 bg-[#0a1e23]/98 px-3 py-2.5 lg:mx-4 lg:mb-4 lg:h-26 lg:w-[min(560px,calc(100%-2rem))] lg:rounded-xl lg:border lg:shadow-[0_14px_32px_rgba(0,0,0,0.35)]"
              : isFullscreen
                ? "h-full overflow-visible rounded-none"
                : "h-full overflow-visible lg:rounded-2xl",
          )}
          style={{ willChange: "transform" }}
          layout
          drag={isMini || isFullscreen ? false : "y"}
          dragConstraints={{ top: 0, bottom: 260 }}
          dragSnapToOrigin
          dragMomentum={false}
          dragElastic={{ top: 0.02, bottom: 0.1 }}
          dragTransition={{ bounceStiffness: 620, bounceDamping: 38 }}
          transition={{
            layout: {
              type: "spring",
              stiffness: 460,
              damping: 34,
              mass: 0.92,
            },
          }}
          onClick={handleMiniRootClick}
          onTouchStart={(event) => {
            if (isMini) return;
            touchStartYRef.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(event) => {
            if (isMini) return;
            const startY = touchStartYRef.current;
            if (startY == null) return;
            const endY = event.changedTouches[0]?.clientY;
            touchStartYRef.current = null;
            if (endY == null) return;
            const deltaY = endY - startY;
            if (deltaY < -52) {
              onSetRelatedExpanded(true);
            }
          }}
          onMouseMove={() => {
            if (!isMini && isDesktopLike && !isDraggingToMini) {
              revealControls();
            }
          }}
          onDragEnd={(_, info) => {
            if (isMini) return;
            setIsDraggingToMini(false);
            lockVideoSurfaceClick();
            if (info.offset.y > 170) {
              lockMiniInteractions(320);
              handleMinimizeAction();
              return;
            }
            if (info.offset.y < -90) {
              onSetRelatedExpanded(true);
            }
          }}
          onDragStart={() => {
            if (!isMini) {
              setIsDraggingToMini(true);
              setControlsVisible(false);
              lockVideoSurfaceClick(360);
            }
          }}
        >
          {/* ──── video element ──── */}
          <div
            className={cn(
              "relative overflow-hidden",
              isMini ? "h-full w-29.5 rounded-lg" : "h-full w-full",
            )}
          >
            <video
              ref={bindVideoElement}
              className={cn(
                "block h-full w-full transform-gpu backface-hidden",
                isMini
                  ? "rounded-lg object-cover"
                  : isMobilePortrait
                    ? "rounded-none object-contain"
                    : isFullscreen
                      ? "rounded-none object-cover"
                      : "object-cover lg:rounded-2xl",
              )}
              playsInline
              autoPlay
              onClick={(event) => {
                if (isMini) {
                  event.stopPropagation();
                  return;
                }
                if (Date.now() < suppressVideoClickUntilRef.current) {
                  event.stopPropagation();
                  return;
                }
                event.stopPropagation();
                handleVideoSurfaceClick();
              }}
              onLoadedMetadata={onLoadedMetadata}
              onTimeUpdate={onTimeUpdate}
              onEnded={onEnded}
              onPlay={(event) =>
                onPlaybackStateChange(true, event.currentTarget)
              }
              onPause={(event) =>
                onPlaybackStateChange(false, event.currentTarget)
              }
            />
          </div>

          {/* ──── full player UI ──── */}
          {!isMini ? (
            <>
              <PlayerOverlay
                showHints={showHints}
                skipBursts={skipBursts}
                playPauseFeedback={playPauseFeedback}
                autoPlayNextActive={autoPlayNextActive}
                autoPlayNextSecondsLeft={autoPlayNextSecondsLeft}
                autoPlayNextTitle={autoPlayNextTitle}
                isDraggingToMini={isDraggingToMini}
                iconButtonClass={iconButtonClass}
                onCancelAutoPlayNext={onCancelAutoPlayNext}
              />

              <motion.div
                className={cn(
                  "absolute inset-x-3 bottom-3 transition-opacity duration-200",
                  controlsShown
                    ? "pointer-events-auto opacity-100"
                    : "pointer-events-none opacity-0",
                )}
                initial={false}
              >
                <SeekBar
                  videoUrl={activeVideo.videoUrl}
                  videoId={activeVideo.id}
                  currentTime={currentTime}
                  duration={duration}
                  durationFallback={activeVideo.durationSeconds}
                  isDesktopLike={isDesktopLike}
                  videoRef={videoRef}
                  onSeek={onSeek}
                  onRevealControls={revealControls}
                />

                <PlayerControls
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  duration={duration}
                  durationFallback={activeVideo.durationSeconds}
                  isFullscreen={isFullscreen}
                  isPiPSupported={isPiPSupported}
                  isInPiP={isInPiP}
                  isDesktopLike={isDesktopLike}
                  iconButtonClass={iconButtonClass}
                  videoRef={videoRef}
                  videoId={activeVideo.id}
                  onTogglePlayback={togglePlaybackWithFeedback}
                  onSkipBack={onSkipBack}
                  onSkipForward={onSkipForward}
                  onTogglePiP={onTogglePiP}
                  onToggleFullscreen={handleToggleFullscreen}
                  onMinimize={handleMinimizeAction}
                  onClose={onClose}
                  onRevealControls={revealControls}
                />
              </motion.div>
            </>
          ) : (
            <MiniPlayer
              activeVideo={activeVideo}
              isPlaying={isPlaying}
              isPiPSupported={isPiPSupported}
              isInPiP={isInPiP}
              isDesktopLike={isDesktopLike}
              autoPlayNextActive={autoPlayNextActive}
              autoPlayNextSecondsLeft={autoPlayNextSecondsLeft}
              iconButtonClass={iconButtonClass}
              onTogglePlayback={onTogglePlayback}
              onTogglePiP={onTogglePiP}
              onRestore={onRestore}
              onClose={onClose}
              onCancelAutoPlayNext={onCancelAutoPlayNext}
            />
          )}
        </motion.div>
      </div>

      <RelatedVideosPanel
        videos={relatedVideos}
        activeCategory={activeVideo.category}
        expanded={relatedExpanded}
        isMini={isMini}
        isDesktopLike={isDesktopLike}
        isFullscreen={isFullscreen}
        controlsShown={controlsShown}
        isDesktopWidth={isDesktopWidth}
        iconButtonClass={iconButtonClass}
        onSetExpanded={onSetRelatedExpanded}
        onSelectVideo={onSelectRelated}
      />
    </motion.section>
  );
}
