import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { cn } from "../../../shared/utils/cn";
import { formatTime } from "../../../shared/utils/time";

interface HoverPreviewState {
  visible: boolean;
  percent: number;
  time: number;
}

interface SeekBarProps {
  videoUrl: string;
  videoId: string;
  currentTime: number;
  duration: number;
  durationFallback: number;
  isDesktopLike: boolean;
  videoRef: MutableRefObject<HTMLVideoElement | null>;
  enablePreview?: boolean;
  showBufferedTrack?: boolean;
  onSeek: (time: number) => void;
  onRevealControls: () => void;
}

export const SeekBar = memo(function SeekBar({
  videoUrl,
  videoId,
  currentTime,
  duration,
  durationFallback,
  isDesktopLike,
  videoRef,
  enablePreview = true,
  showBufferedTrack = true,
  onSeek,
  onRevealControls,
}: SeekBarProps) {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isSeekHovered, setIsSeekHovered] = useState(false);
  const [scrubOffset, setScrubOffset] = useState<number | null>(null);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [hoverPreview, setHoverPreview] = useState<HoverPreviewState>({
    visible: false,
    percent: 0,
    time: 0,
  });

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const hoverPreviewRafRef = useRef<number | null>(null);
  const hoverPreviewPendingRef = useRef<HoverPreviewState | null>(null);

  const scrubValue = isScrubbing ? (scrubOffset ?? currentTime) : currentTime;
  const totalDuration = duration || durationFallback;

  // Snap to duration when the displayed times look identical (both floor to same second).
  // This prevents the thumb from visually stopping short when e.g. currentTime=9.3 / duration=9.7
  // but the time display reads "0:09 / 0:09".
  const atDisplayEnd =
    !isScrubbing &&
    scrubValue > 0 &&
    totalDuration > 0 &&
    formatTime(scrubValue) === formatTime(totalDuration);
  const displayValue = atDisplayEnd ? totalDuration : scrubValue;

  const scrubPercent = useMemo(() => {
    if (!totalDuration || totalDuration <= 0) return 0;
    return Math.min(100, Math.max(0, (displayValue / totalDuration) * 100));
  }, [displayValue, totalDuration]);

  const handleScrubChange = (value: number): void => {
    setScrubOffset(value);
    onSeek(value);
    onRevealControls();
  };

  const getHoverSeekData = (
    input: HTMLInputElement,
    clientX: number,
  ): HoverPreviewState => {
    const rect = input.getBoundingClientRect();
    const percent = Math.min(
      1,
      Math.max(0, (clientX - rect.left) / rect.width),
    );
    const time = percent * totalDuration;
    return { visible: true, percent, time };
  };

  const commitHoverPreview = (next: HoverPreviewState): void => {
    setHoverPreview((prev) => {
      if (
        prev.visible === next.visible &&
        Math.abs(prev.percent - next.percent) < 0.003 &&
        Math.abs(prev.time - next.time) < 0.12
      ) {
        return prev;
      }
      return next;
    });
  };

  const scheduleHoverPreview = (next: HoverPreviewState): void => {
    hoverPreviewPendingRef.current = next;
    if (hoverPreviewRafRef.current != null) return;

    hoverPreviewRafRef.current = window.requestAnimationFrame(() => {
      hoverPreviewRafRef.current = null;
      const pending = hoverPreviewPendingRef.current;
      hoverPreviewPendingRef.current = null;
      if (!pending) return;

      commitHoverPreview(pending);
      seekPreviewTo(pending.time);
    });
  };

  const previewPercent = isScrubbing
    ? scrubPercent / 100
    : hoverPreview.percent;
  const previewTime = isScrubbing ? scrubValue : hoverPreview.time;
  const showPreview =
    enablePreview && ((hoverPreview.visible && isDesktopLike) || isScrubbing);

  const seekPreviewTo = (time: number): void => {
    const el = previewVideoRef.current;
    if (!el) return;
    const bounded = Math.min(Math.max(time, 0), totalDuration || time);
    if (Math.abs(el.currentTime - bounded) < 0.05) return;
    try {
      el.currentTime = bounded;
    } catch {
      // Ignore transient media seek exceptions.
    }
  };

  useEffect(() => {
    if (!showPreview) return;
    seekPreviewTo(previewTime);
  }, [showPreview, previewTime, totalDuration]);

  // ---------- buffered ----------
  useEffect(() => {
    if (!showBufferedTrack) {
      setBufferedPercent(0);
      return;
    }

    const element = videoRef.current;
    if (!element) return;

    const updateBuffered = (): void => {
      const mediaDuration = Number.isFinite(element.duration)
        ? element.duration
        : 0;
      if (
        !mediaDuration ||
        mediaDuration <= 0 ||
        element.buffered.length === 0
      ) {
        setBufferedPercent(0);
        return;
      }

      const now = element.currentTime;
      let bufferedEnd = 0;
      for (let i = 0; i < element.buffered.length; i += 1) {
        const start = element.buffered.start(i);
        const end = element.buffered.end(i);
        if (now >= start && now <= end) {
          bufferedEnd = end;
          break;
        }
        bufferedEnd = Math.max(bufferedEnd, end);
      }

      const nextBufferedPercent = Math.max(
        0,
        Math.min(100, (bufferedEnd / mediaDuration) * 100),
      );
      setBufferedPercent((previous) => {
        if (Math.abs(previous - nextBufferedPercent) < 0.35) return previous;
        return nextBufferedPercent;
      });
    };

    updateBuffered();
    element.addEventListener("progress", updateBuffered);
    element.addEventListener("loadedmetadata", updateBuffered);
    element.addEventListener("durationchange", updateBuffered);

    return () => {
      element.removeEventListener("progress", updateBuffered);
      element.removeEventListener("loadedmetadata", updateBuffered);
      element.removeEventListener("durationchange", updateBuffered);
    };
  }, [showBufferedTrack, videoId, videoRef]);

  // ---------- cleanup ----------
  useEffect(() => {
    return () => {
      if (hoverPreviewRafRef.current != null) {
        window.cancelAnimationFrame(hoverPreviewRafRef.current);
      }
    };
  }, []);

  const isSeekInteractive = isScrubbing || (isDesktopLike && isSeekHovered);
  const seekTrackHeight = isSeekInteractive ? 8 : 5;
  const hoverFillPercent = isScrubbing
    ? scrubPercent
    : hoverPreview.visible && isDesktopLike
      ? hoverPreview.percent * 100
      : 0;
  const showHoverFill = isScrubbing || (hoverPreview.visible && isDesktopLike);

  return (
    <div className="relative pt-1">
      {showPreview ? (
        <div
          className="pointer-events-none absolute z-120 grid -translate-x-1/2 justify-items-center gap-1"
          style={{
            left: `${previewPercent * 100}%`,
            bottom: "calc(100% + 0.7rem)",
          }}
        >
          <div className="h-24 w-42.5 overflow-hidden rounded-xl border border-white/28 bg-[#102c33] shadow-[0_14px_34px_rgba(0,0,0,0.45)] md:h-31! md:w-55!">
            <video
              key={videoId}
              ref={previewVideoRef}
              className="block h-full w-full object-cover"
              src={videoUrl}
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={() => seekPreviewTo(previewTime)}
            />
          </div>
          <span className="rounded-full bg-black/78 px-3 py-1 text-sm font-semibold text-white">
            {formatTime(previewTime)}
          </span>
        </div>
      ) : null}

      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-white/28 transition-[height] duration-150"
        style={{ height: `${seekTrackHeight}px` }}
      >
        {showBufferedTrack ? (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/45"
            style={{ width: `${bufferedPercent}%` }}
          />
        ) : null}
        {showHoverFill ? (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[#f5c26b]/50"
            style={{ width: `${hoverFillPercent}%` }}
          />
        ) : null}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-(--accent)"
          style={{ width: `${scrubPercent}%` }}
        />
      </div>

      {/* Custom thumb – positioned with scrubPercent so it actually reaches 100% */}
      <div
        className="pointer-events-none absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--accent) transition-[width,height] duration-150"
        style={{
          left: `${scrubPercent}%`,
          width: isSeekInteractive ? 16 : 13,
          height: isSeekInteractive ? 16 : 13,
          boxShadow: "0 0 0 2px rgba(11, 31, 36, 0.8)",
        }}
      />

      <input
        aria-label="Seek video"
        type="range"
        min={0}
        max={Math.max(totalDuration, 0)}
        step={0.1}
        value={Math.min(scrubValue, totalDuration || 0)}
        className={cn(
          "seek-slider w-full cursor-pointer bg-transparent",
          isSeekInteractive && "is-active",
          isScrubbing && "is-scrubbing",
        )}
        onMouseEnter={(event) => {
          setIsSeekHovered(true);
          if (!isDesktopLike) return;
          const nextPreview = getHoverSeekData(
            event.currentTarget,
            event.clientX,
          );
          scheduleHoverPreview(nextPreview);
        }}
        onMouseMove={(event) => {
          if (!isDesktopLike) return;
          const nextPreview = getHoverSeekData(
            event.currentTarget,
            event.clientX,
          );
          scheduleHoverPreview(nextPreview);
        }}
        onMouseLeave={() => {
          setIsSeekHovered(false);
          hoverPreviewPendingRef.current = null;
          if (hoverPreviewRafRef.current != null) {
            window.cancelAnimationFrame(hoverPreviewRafRef.current);
            hoverPreviewRafRef.current = null;
          }
          commitHoverPreview({ visible: false, percent: 0, time: 0 });
        }}
        onPointerDown={(event) => {
          setIsScrubbing(true);
          event.currentTarget.setPointerCapture(event.pointerId);
          onRevealControls();
          if (isDesktopLike) {
            const nextPreview = getHoverSeekData(
              event.currentTarget,
              event.clientX,
            );
            scheduleHoverPreview(nextPreview);
          }
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          setIsScrubbing(false);
          setScrubOffset(null);
          onRevealControls();
        }}
        onPointerCancel={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          setIsScrubbing(false);
          setScrubOffset(null);
        }}
        onBlur={() => {
          setIsScrubbing(false);
          setScrubOffset(null);
        }}
        onChange={(event) => handleScrubChange(Number(event.target.value))}
        onInput={(event) =>
          handleScrubChange(Number((event.target as HTMLInputElement).value))
        }
      />
    </div>
  );
});
