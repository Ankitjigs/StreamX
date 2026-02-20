import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { getYouTubeVideoId } from "../../../shared/utils/video";
import type { VideoItem } from "../../../shared/types";

// YouTube API loader
let apiReadyPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (apiReadyPromise) return apiReadyPromise;

  apiReadyPromise = new Promise<void>((resolve) => {
    if (typeof window !== "undefined" && (window as any).YT?.Player) {
      resolve();
      return;
    }

    const existingScript = document.querySelector(
      'script[src*="youtube.com/iframe_api"]',
    );

    const prevCallback = (window as any).onYouTubeIframeAPIReady;

    (window as any).onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiReadyPromise;
}

interface PlayerSurfaceProps {
  video: VideoItem | null;
  playerMode: "hidden" | "full" | "mini";
  isPlaying: boolean;
  miniOffset: { x: number; y: number };
  miniDragging: boolean;
  onReady: (player: any) => void;
  onStateChange: (event: any) => void;
}

const MINI_WIDTH = 320;
const MINI_HEIGHT = 180;
const MINI_BOTTOM_MARGIN = 16;
const MINI_RIGHT_OFFSET = 16;

export const PlayerSurface = memo(function PlayerSurface({
  video,
  playerMode,
  isPlaying,
  miniOffset,
  miniDragging,
  onReady,
  onStateChange,
}: PlayerSurfaceProps) {
  const [viewport, setViewport] = useState(() => ({
    width:
      typeof window === "undefined" ? 1920 : Math.max(window.innerWidth, 1),
    height:
      typeof window === "undefined" ? 1080 : Math.max(window.innerHeight, 1),
  }));

  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const currentVideoIdRef = useRef<string | null>(null);

  // Initialize player once when video becomes available
  useEffect(() => {
    if (!video || playerRef.current) return;

    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;

    currentVideoIdRef.current = video.id;

    void loadYouTubeAPI().then(() => {
      if (cancelled || playerRef.current || !video) return;

      playerRef.current = new (window as any).YT.Player(container, {
        width: "100%",
        height: "100%",
        videoId: getYouTubeVideoId(video),
        playerVars: {
          autoplay: isPlaying ? 1 : 0,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          controls: 0,
          disablekb: 1,
          iv_load_policy: 3,
          fs: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            onReady(event.target);
            if (!isPlaying) {
              event.target.pauseVideo();
            }
          },
          onStateChange: (event: any) => {
            onStateChange(event);
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [video?.id]);

  useEffect(() => {
    if (playerMode !== "hidden" && video) return;
    if (!playerRef.current) return;

    playerRef.current.destroy?.();
    playerRef.current = null;
    currentVideoIdRef.current = null;
  }, [playerMode, video]);

  // Handle video changes
  useEffect(() => {
    if (!playerRef.current || !video) return;
    if (video.id === currentVideoIdRef.current) return;

    const videoId = getYouTubeVideoId(video);
    currentVideoIdRef.current = video.id;

    try {
      playerRef.current.loadVideoById(videoId);
      if (!isPlaying) {
        setTimeout(() => playerRef.current?.pauseVideo?.(), 100);
      }
    } catch {}
  }, [video?.id]);

  // Handle play/pause
  useEffect(() => {
    if (!playerRef.current) return;
    try {
      if (isPlaying) {
        playerRef.current.playVideo();
      } else {
        playerRef.current.pauseVideo();
      }
    } catch {}
  }, [isPlaying]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let raf = 0;
    const handleResize = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        setViewport({
          width: Math.max(window.innerWidth, 1),
          height: Math.max(window.innerHeight, 1),
        });
      });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.removeEventListener("resize", handleResize);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const miniLayout = useMemo(() => {
    const baseX = Math.max(viewport.width - MINI_WIDTH - MINI_RIGHT_OFFSET, 0);
    const baseY = Math.max(
      viewport.height - (MINI_HEIGHT + MINI_BOTTOM_MARGIN),
      0,
    );
    const x = baseX + miniOffset.x;
    const y = baseY + miniOffset.y;
    return {
      x,
      y,
      width: MINI_WIDTH,
      height: MINI_HEIGHT,
      borderRadius: 12,
    };
  }, [miniOffset.x, miniOffset.y, viewport.height, viewport.width]);

  const targetLayout =
    playerMode === "mini"
      ? miniLayout
      : {
          x: 0,
          y: 0,
          width: viewport.width,
          height: viewport.height,
          borderRadius: 0,
        };

  if (!video || playerMode === "hidden") {
    return null;
  }

  return (
    <motion.div
      initial={false}
      animate={targetLayout}
      transition={
        playerMode === "mini" && miniDragging
          ? { type: "tween", duration: 0, ease: "linear" }
          : { type: "spring", damping: 34, stiffness: 420, mass: 0.7 }
      }
      className="fixed left-0 top-0 overflow-hidden bg-black will-change-transform"
      style={{
        zIndex: 50,
        pointerEvents: "none",
      }}
    >
      <div className="relative w-full h-full">
        <div ref={containerRef} className="absolute inset-0" />
      </div>
    </motion.div>
  );
});
