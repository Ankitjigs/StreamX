import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UIEvent, WheelEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../../../shared/utils/cn";
import type { VideoItem } from "../../../shared/types";
import { formatTime } from "../../../shared/utils/time";

interface RelatedVideosPanelProps {
  videos: VideoItem[];
  activeCategory: string;
  expanded: boolean;
  isMini: boolean;
  isDesktopLike: boolean;
  isFullscreen: boolean;
  controlsShown: boolean;
  isDesktopWidth: boolean;
  iconButtonClass: string;
  onSetExpanded: (value: boolean | ((prev: boolean) => boolean)) => void;
  onSelectVideo: (id: string) => void;
}

export const RelatedVideosPanel = memo(function RelatedVideosPanel({
  videos,
  activeCategory,
  expanded,
  isMini,
  isDesktopLike,
  isFullscreen,
  controlsShown,
  isDesktopWidth,
  iconButtonClass,
  onSetExpanded,
  onSelectVideo,
}: RelatedVideosPanelProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(720);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const wheelCloseProgressRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const [columns, setColumns] = useState(() => {
    if (typeof window === "undefined") return 3;
    if (window.innerWidth >= 1280) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
  });
  const rowHeight = isDesktopLike ? 266 : 208;
  const rowGap = 12;
  const rowStride = rowHeight + rowGap;

  // reset scroll tracking when content changes
  useEffect(() => {
    const node = scrollRef.current;
    if (!expanded || !node) {
      wheelCloseProgressRef.current = 0;
      return;
    }
    setScrollTop(node.scrollTop);
    setViewportHeight(node.clientHeight);
  }, [columns, expanded, videos.length]);

  // Responsive column count (matchMedia — fires only on breakpoint transitions)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqXl = window.matchMedia("(min-width: 1280px)");
    const mqMd = window.matchMedia("(min-width: 768px)");
    const update = (): void => {
      if (mqXl.matches) setColumns(3);
      else if (mqMd.matches) setColumns(2);
      else setColumns(1);
    };
    update();
    mqXl.addEventListener("change", update);
    mqMd.addEventListener("change", update);
    return () => {
      mqXl.removeEventListener("change", update);
      mqMd.removeEventListener("change", update);
    };
  }, []);

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    if (scrollRafRef.current != null) return;
    const node = event.currentTarget;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      setScrollTop(node.scrollTop);
      setViewportHeight(node.clientHeight);
      scrollRafRef.current = null;
    });
  }, []);

  const handleDesktopWheel = useCallback(
    (event: WheelEvent<HTMLDivElement>): void => {
      event.stopPropagation();
      const node = event.currentTarget;
      if (event.deltaY >= 0 || node.scrollTop > 2) {
        wheelCloseProgressRef.current = 0;
        return;
      }
      wheelCloseProgressRef.current += Math.abs(event.deltaY);
      if (wheelCloseProgressRef.current < 60) return;
      wheelCloseProgressRef.current = 0;
      event.preventDefault();
      onSetExpanded(false);
    },
    [onSetExpanded],
  );

  const handleSelectRelated = useCallback(
    (id: string): void => {
      onSelectVideo(id);
      onSetExpanded(!isDesktopLike);
    },
    [isDesktopLike, onSelectVideo, onSetExpanded],
  );

  useEffect(() => {
    return () => {
      if (scrollRafRef.current != null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  // ---------- virtualized item list ----------
  const videoItems = useMemo(() => {
    if (videos.length === 0) {
      return (
        <p className="mt-2 text-sm text-white/70">
          No more videos in this category.
        </p>
      );
    }

    const totalRows = Math.ceil(videos.length / columns);
    const overscanRows = 2;
    const startRow = Math.max(
      0,
      Math.floor(scrollTop / rowStride) - overscanRows,
    );
    const visibleRows = Math.ceil(viewportHeight / rowStride);
    const endRow = Math.min(
      totalRows,
      startRow + visibleRows + overscanRows * 2,
    );
    const startIndex = startRow * columns;
    const endIndex = Math.min(videos.length, endRow * columns);
    const visibleItems = videos.slice(startIndex, endIndex);
    const topSpacerHeight = startRow * rowStride;
    const bottomSpacerHeight = Math.max(0, (totalRows - endRow) * rowStride);

    return (
      <>
        <div aria-hidden="true" style={{ height: topSpacerHeight }} />
        <div
          className={cn(
            "mt-2 grid gap-3 contain-[layout_paint]",
            isDesktopLike
              ? "grid-cols-1 gap-x-3.5 gap-y-5 md:grid-cols-2 xl:grid-cols-3"
              : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
          )}
        >
          {visibleItems.map((item) => (
            <button
              className={cn(
                "grid h-52 transform-gpu cursor-pointer gap-2 rounded-lg p-0.5 text-left transition duration-150 [content-visibility:auto]",
                isDesktopLike
                  ? "h-66.5 [contain-intrinsic-size:auto_266px] grid-cols-1 rounded-none border-none bg-transparent p-0 hover:opacity-95"
                  : "[contain-intrinsic-size:auto_208px] grid-cols-1 rounded-xl border border-white/14 bg-[#0c2329]/86 p-2",
              )}
              key={item.id}
              type="button"
              onClick={() => handleSelectRelated(item.id)}
            >
              <img
                className={cn(
                  "rounded-lg object-cover",
                  isDesktopLike
                    ? "h-44 w-full rounded-xl"
                    : "h-32 w-full sm:h-36",
                )}
                src={item.thumbnailUrl}
                loading="lazy"
                decoding="async"
                alt={item.title}
              />
              <div className="min-w-0 px-0.5">
                <p
                  className={cn(
                    "line-clamp-2 leading-[1.3] font-medium",
                    isDesktopLike ? "text-[1.02rem] text-white" : "text-sm",
                  )}
                >
                  {item.title}
                </p>
                <span className="mt-0.5 block text-xs text-white/68">
                  {!isDesktopLike && item.durationSeconds
                    ? ` - ${formatTime(item.durationSeconds)}`
                    : null}
                </span>
              </div>
            </button>
          ))}
        </div>
        <div aria-hidden="true" style={{ height: bottomSpacerHeight }} />
      </>
    );
  }, [
    columns,
    handleSelectRelated,
    isDesktopLike,
    rowStride,
    scrollTop,
    videos,
    viewportHeight,
  ]);

  const toggleButton = useMemo(() => {
    if (isMini || !isDesktopWidth || !controlsShown) return null;

    return (
      <button
        type="button"
        className={cn(
          "fixed left-1/2 z-50 hidden -translate-x-1/2 items-center justify-center rounded-full border border-white/22 bg-black/44 text-white shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-sm transition-all duration-150 lg:inline-flex!",
          isFullscreen ? "h-12 w-12" : "h-10 w-10",
          expanded
            ? "pointer-events-none bottom-[calc(50vh-20px)] opacity-0"
            : isFullscreen
              ? "bottom-2.5 opacity-100"
              : "bottom-7 opacity-100",
        )}
        onClick={() => onSetExpanded((current) => !current)}
        data-tooltip={expanded ? "Hide related videos" : "Show related videos"}
        aria-label={expanded ? "Hide more videos" : "Show more videos"}
      >
        <span className="material-symbols-rounded" aria-hidden="true">
          {expanded ? "keyboard_arrow_down" : "keyboard_arrow_up"}
        </span>
      </button>
    );
  }, [
    controlsShown,
    expanded,
    isDesktopWidth,
    isFullscreen,
    isMini,
    onSetExpanded,
  ]);

  const overlay = useMemo(() => {
    return (
      <AnimatePresence>
        {!isMini && expanded ? (
          <motion.div
            className={cn(
              "fixed inset-0 z-50",
              isDesktopLike
                ? "bg-linear-to-t from-black/70 via-black/35 to-transparent"
                : "bg-black/48",
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: "linear" }}
            style={{ willChange: "opacity" }}
            onClick={() => onSetExpanded(false)}
          >
            {isDesktopLike ? (
              <motion.div
                className="absolute inset-x-0 bottom-0 top-auto h-[50vh] overflow-visible rounded-t-2xl border-t border-white/12 bg-linear-to-t from-black/92 via-black/82 to-black/44"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{
                  type: "spring",
                  stiffness: 360,
                  damping: 34,
                  mass: 0.9,
                }}
                style={{ willChange: "transform" }}
                onClick={(event) => event.stopPropagation()}
                onWheel={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  className="absolute top-0 left-1/2 z-40 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-black/72 text-white shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-[10px]"
                  onClick={() => onSetExpanded(false)}
                  aria-label="Hide more videos"
                >
                  <span
                    className="material-symbols-rounded text-[26px]"
                    aria-hidden="true"
                  >
                    keyboard_arrow_down
                  </span>
                </button>

                <div
                  ref={scrollRef}
                  className="no-scrollbar h-full overflow-auto overscroll-contain px-6 pt-8 pb-7 contain-[layout_paint]"
                  onWheel={handleDesktopWheel}
                  onScroll={handleScroll}
                >
                  {videoItems}
                </div>
              </motion.div>
            ) : (
              <motion.div
                ref={scrollRef}
                className="absolute inset-0 overflow-auto overscroll-contain bg-transparent px-4 pt-4 pb-7 transform-gpu contain-[layout_paint]"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{
                  type: "spring",
                  stiffness: 360,
                  damping: 34,
                  mass: 0.9,
                }}
                style={{ willChange: "transform" }}
                onScroll={handleScroll}
                onClick={(event) => event.stopPropagation()}
                onTouchStart={(event) => {
                  touchStartYRef.current = event.touches[0]?.clientY ?? null;
                }}
                onTouchEnd={(event) => {
                  const startY = touchStartYRef.current;
                  if (startY == null) return;

                  const endY = event.changedTouches[0]?.clientY;
                  touchStartYRef.current = null;
                  if (endY == null) return;

                  if (endY - startY > 56) {
                    onSetExpanded(false);
                  }
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[1.6rem] leading-none font-semibold tracking-tight">
                    More in {activeCategory}
                  </h3>
                  <button
                    type="button"
                    className={cn(
                      iconButtonClass,
                      "h-10 w-10 border-none bg-black/26 hover:bg-black/36",
                    )}
                    onClick={() => onSetExpanded(false)}
                    aria-label="Close related videos"
                  >
                    <span
                      className="material-symbols-rounded"
                      aria-hidden="true"
                    >
                      close
                    </span>
                  </button>
                </div>
                {videoItems}
              </motion.div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    );
  }, [
    activeCategory,
    expanded,
    handleDesktopWheel,
    handleScroll,
    iconButtonClass,
    isDesktopLike,
    isMini,
    onSetExpanded,
    videoItems,
  ]);

  return (
    <>
      {toggleButton}
      {overlay}
    </>
  );
});
