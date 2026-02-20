import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { videos } from "../../../shared/data/videosDataset";
import type { VideoItem } from "../../../shared/types";

type HlsModule = typeof import("hls.js");
type HlsConstructor = HlsModule["default"];
type HlsInstance = InstanceType<HlsConstructor>;

let hlsConstructorPromise: Promise<HlsConstructor | null> | null = null;

const loadHlsConstructor = async (): Promise<HlsConstructor | null> => {
  if (!hlsConstructorPromise) {
    hlsConstructorPromise = import("hls.js")
      .then((module) => module.default)
      .catch(() => null);
  }

  return hlsConstructorPromise;
};

export type PlayerMode = "hidden" | "full" | "mini";

export interface SkipBurst {
  id: number;
  direction: "forward" | "backward";
  label: string;
}

interface AutoPlayNextState {
  active: boolean;
  secondsLeft: number;
  nextVideo: VideoItem | null;
}

function getNextVideoInCategory(active: VideoItem | null): VideoItem | null {
  if (!active) {
    return null;
  }

  const sameCategory = videos.filter(
    (item) => item.category === active.category,
  );
  const currentIndex = sameCategory.findIndex((item) => item.id === active.id);
  if (currentIndex === -1 || currentIndex + 1 >= sameCategory.length) {
    return null;
  }

  return sameCategory[currentIndex + 1];
}

export function useVideoPlayer() {
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<PlayerMode>("hidden");
  const [isPlaying, setIsPlaying] = useState(true);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [resumeTime, setResumeTime] = useState(0);
  const [relatedExpanded, setRelatedExpanded] = useState(false);
  const [skipBursts, setSkipBursts] = useState<SkipBurst[]>([]);
  const [autoPlayNext, setAutoPlayNext] = useState<AutoPlayNextState>({
    active: false,
    secondsLeft: 0,
    nextVideo: null,
  });
  const [isInPiP, setIsInPiP] = useState(false);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  );

  const skipBurstId = useRef(0);
  const currentTimeRef = useRef(0);
  const lastTimeCommitAtRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<HlsInstance | null>(null);
  const suppressPauseUntilRef = useRef(0);
  const playbackKeepAliveTimerRef = useRef<number | null>(null);
  const suspendUiSyncUntilRef = useRef(0);
  const bindVideoElement = useCallback(
    (node: HTMLVideoElement | null): void => {
      videoRef.current = node;
      setVideoElement(node);
    },
    [],
  );

  const clearPlaybackKeepAlive = (): void => {
    if (playbackKeepAliveTimerRef.current != null) {
      window.clearTimeout(playbackKeepAliveTimerRef.current);
      playbackKeepAliveTimerRef.current = null;
    }
  };

  const suspendUiSync = (durationMs = 260): void => {
    suspendUiSyncUntilRef.current = performance.now() + durationMs;
  };

  const keepPlaybackAlive = (durationMs = 800): void => {
    suppressPauseUntilRef.current = Date.now() + durationMs;
    clearPlaybackKeepAlive();

    let attempt = 0;
    const tick = (): void => {
      const element = videoRef.current;
      if (!element || Date.now() > suppressPauseUntilRef.current) {
        clearPlaybackKeepAlive();
        return;
      }

      if (element.paused && !element.ended) {
        void element.play().catch(() => {});
      }

      attempt += 1;
      if (attempt >= 6) {
        clearPlaybackKeepAlive();
        return;
      }

      playbackKeepAliveTimerRef.current = window.setTimeout(tick, 120);
    };

    tick();
  };

  const activeVideo = useMemo(
    () => videos.find((item) => item.id === activeVideoId) ?? null,
    [activeVideoId],
  );

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const relatedVideos = useMemo(() => {
    if (!activeVideo) {
      return [];
    }

    return videos.filter(
      (item) =>
        item.category === activeVideo.category && item.id !== activeVideo.id,
    );
  }, [activeVideo]);

  const isPiPSupported =
    typeof document !== "undefined" && "pictureInPictureEnabled" in document;

  const attachVideoSource = useCallback(
    async (
      element: HTMLVideoElement,
      sourceUrl: string,
      isCancelled?: () => boolean,
    ): Promise<void> => {
      hlsRef.current?.destroy();
      hlsRef.current = null;

      const assignNativeSource = (): void => {
        if (element.getAttribute("src") !== sourceUrl) {
          element.src = sourceUrl;
        }
      };

      const isHlsSource = /\.m3u8($|\?)/i.test(sourceUrl);
      if (!isHlsSource) {
        assignNativeSource();
        return;
      }

      if (element.canPlayType("application/vnd.apple.mpegurl")) {
        assignNativeSource();
        return;
      }

      const Hls = await loadHlsConstructor();
      if (isCancelled?.()) {
        return;
      }

      if (!Hls || !Hls.isSupported()) {
        assignNativeSource();
        return;
      }

      const hls = new Hls();
      hlsRef.current = hls;
      hls.loadSource(sourceUrl);
      hls.attachMedia(element);
    },
    [],
  );

  const capturePlaybackSnapshot = useCallback((): void => {
    const pipElement =
      (typeof document !== "undefined"
        ? (document.pictureInPictureElement as HTMLVideoElement | null)
        : null) ?? null;
    const element = pipElement ?? videoRef.current;
    if (!element) {
      return;
    }

    const snapshotTime = Number.isFinite(element.currentTime)
      ? element.currentTime
      : 0;
    setCurrentTime(snapshotTime);
    setResumeTime(snapshotTime);

    if (Number.isFinite(element.duration) && element.duration > 0) {
      setDuration(element.duration);
    }
  }, []);

  const cancelAutoPlayNext = useCallback((): void => {
    setAutoPlayNext({ active: false, secondsLeft: 0, nextVideo: null });
  }, []);

  const openVideo = useCallback(
    (videoId: string): void => {
      if (videoId !== activeVideoId) {
        setCurrentTime(0);
        setResumeTime(0);
        setDuration(0);
        currentTimeRef.current = 0;
        lastTimeCommitAtRef.current = 0;
      }

      cancelAutoPlayNext();
      setActiveVideoId(videoId);
      setPlayerMode("full");
      setIsPlaying(true);
      setRelatedExpanded(false);
    },
    [activeVideoId, cancelAutoPlayNext],
  );

  const closePlayer = useCallback((): void => {
    clearPlaybackKeepAlive();
    suppressPauseUntilRef.current = 0;
    capturePlaybackSnapshot();
    cancelAutoPlayNext();
    if (document.pictureInPictureElement) {
      void document.exitPictureInPicture().catch(() => {});
    }
    setPlayerMode("hidden");
    setActiveVideoId(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setResumeTime(0);
    setDuration(0);
    currentTimeRef.current = 0;
    lastTimeCommitAtRef.current = 0;
    setRelatedExpanded(false);
  }, [capturePlaybackSnapshot, cancelAutoPlayNext]);

  const minimizePlayer = (): void => {
    if (!activeVideo) {
      return;
    }

    const element = videoRef.current;
    const shouldKeepPlaying = element
      ? !element.paused && !element.ended
      : isPlaying;

    capturePlaybackSnapshot();
    suspendUiSync();
    setPlayerMode("mini");

    if (!shouldKeepPlaying) {
      return;
    }

    setIsPlaying(true);
    keepPlaybackAlive(900);
  };

  const restorePlayer = (): void => {
    if (!activeVideo) {
      return;
    }

    capturePlaybackSnapshot();
    suspendUiSync();
    if (document.pictureInPictureElement) {
      void document
        .exitPictureInPicture()
        .catch(() => {})
        .finally(() => {
          setPlayerMode("full");
        });
      return;
    }

    setPlayerMode("full");
  };

  const updatePlaybackMode = (playing: boolean): void => {
    if (!playing) {
      clearPlaybackKeepAlive();
      suppressPauseUntilRef.current = 0;
    }

    cancelAutoPlayNext();
    const element = videoRef.current;
    if (!element) {
      setIsPlaying(playing);
      return;
    }

    if (playing) {
      void element
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
      return;
    }

    element.pause();
    setIsPlaying(false);
  };

  const togglePictureInPicture = async (): Promise<void> => {
    if (!isPiPSupported) {
      return;
    }

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        const element = videoRef.current;
        if (!element) {
          return;
        }
        await element.requestPictureInPicture();
      }
    } catch {
      // Ignore unsupported runtime edge cases.
    }
  };

  const handleLoadedMetadata = (): void => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    const targetTime = Math.min(
      resumeTime,
      Number.isFinite(element.duration) ? element.duration : resumeTime,
    );
    if (targetTime > 0.05) {
      element.currentTime = targetTime;
    }

    const mediaDuration = Number.isFinite(element.duration)
      ? element.duration
      : 0;
    setDuration(mediaDuration);
    setCurrentTime(targetTime);
    setResumeTime(targetTime);
    if (isPlaying) {
      void element
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          // Autoplay can be blocked when not user-initiated.
          setIsPlaying(false);
        });
      return;
    }

    element.pause();
    setIsPlaying(false);
  };

  const handleTimeUpdate = (): void => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    const nextTime = element.currentTime;
    const now = performance.now();
    if (now < suspendUiSyncUntilRef.current) {
      currentTimeRef.current = nextTime;
      return;
    }
    const elapsed = now - lastTimeCommitAtRef.current;
    const delta = Math.abs(nextTime - currentTimeRef.current);

    // Keep UI updates close to 12-16fps to avoid rerendering the whole tree every media tick.
    if (elapsed < 70 && delta < 0.06) {
      return;
    }

    lastTimeCommitAtRef.current = now;
    currentTimeRef.current = nextTime;
    setCurrentTime(nextTime);
    setResumeTime(nextTime);
  };

  const handlePlaybackStateChange = (
    playing: boolean,
    sourceElement: HTMLVideoElement | null,
  ): void => {
    if (sourceElement && sourceElement !== videoRef.current) {
      return;
    }

    if (!playing && Date.now() < suppressPauseUntilRef.current) {
      return;
    }

    setIsPlaying(playing);
  };

  const seekTo = (value: number): void => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    cancelAutoPlayNext();
    element.currentTime = value;
    setCurrentTime(value);
    setResumeTime(value);
  };

  const skipBy = (delta: number): void => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    cancelAutoPlayNext();
    const next = Math.min(
      Math.max(element.currentTime + delta, 0),
      duration || 0,
    );
    element.currentTime = next;
    setCurrentTime(next);
    setResumeTime(next);

    const id = skipBurstId.current + 1;
    skipBurstId.current = id;
    setSkipBursts((prev) => [
      ...prev,
      {
        id,
        direction: delta > 0 ? "forward" : "backward",
        label: `${delta > 0 ? "+" : ""}${delta}s`,
      },
    ]);

    window.setTimeout(() => {
      setSkipBursts((prev) => prev.filter((burst) => burst.id !== id));
    }, 680);
  };

  const handleVideoEnded = (): void => {
    // Snap currentTime to duration so the seek thumb reaches 100%.
    const element = videoRef.current;
    if (element && Number.isFinite(element.duration) && element.duration > 0) {
      setCurrentTime(element.duration);
      currentTimeRef.current = element.duration;
    }

    const nextVideo = getNextVideoInCategory(activeVideo);
    if (!nextVideo) {
      updatePlaybackMode(false);
      return;
    }

    setAutoPlayNext({ active: true, secondsLeft: 2, nextVideo });
  };

  useEffect(() => {
    if (!autoPlayNext.active || !autoPlayNext.nextVideo) {
      return;
    }

    if (autoPlayNext.secondsLeft <= 0) {
      const nextVideoId = autoPlayNext.nextVideo.id;
      setCurrentTime(0);
      setResumeTime(0);
      setDuration(0);
      setActiveVideoId(nextVideoId);
      setPlayerMode("full");
      setIsPlaying(true);
      setRelatedExpanded(false);
      cancelAutoPlayNext();
      return;
    }

    const timer = window.setTimeout(() => {
      setAutoPlayNext((prev) => ({
        ...prev,
        secondsLeft: prev.secondsLeft - 1,
      }));
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [autoPlayNext]);

  // Keep duration state in sync when the browser resolves the real duration.
  useEffect(() => {
    const element = videoElement;
    if (!element) return;

    const syncDuration = (): void => {
      if (Number.isFinite(element.duration) && element.duration > 0) {
        setDuration(element.duration);
      }
    };

    element.addEventListener("durationchange", syncDuration);
    element.addEventListener("loadeddata", syncDuration);

    return () => {
      element.removeEventListener("durationchange", syncDuration);
      element.removeEventListener("loadeddata", syncDuration);
    };
  }, [videoElement]);

  useEffect(() => {
    const element = videoElement;
    if (!element) {
      return;
    }

    if (!activeVideo) {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      element.removeAttribute("src");
      element.load();
      return;
    }

    if (activeVideo.mediaType === "YOUTUBE") {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      element.removeAttribute("src");
      element.load();
      return;
    }

    let cancelled = false;
    void attachVideoSource(element, activeVideo.videoUrl, () => cancelled);

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [activeVideo?.mediaType, activeVideo?.videoUrl, attachVideoSource, videoElement]);

  useEffect(() => {
    const syncPiPState = (): void => {
      setIsInPiP(Boolean(document.pictureInPictureElement));
    };

    document.addEventListener(
      "pictureinpicturechange",
      syncPiPState as EventListener,
    );
    document.addEventListener("fullscreenchange", syncPiPState);

    return () => {
      document.removeEventListener(
        "pictureinpicturechange",
        syncPiPState as EventListener,
      );
      document.removeEventListener("fullscreenchange", syncPiPState);
    };
  }, []);

  useEffect(() => {
    return () => {
      clearPlaybackKeepAlive();
    };
  }, []);

  return {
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
  };
}
