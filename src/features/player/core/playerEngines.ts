export type PlaybackState = "playing" | "paused" | "ended";

export interface PlayerEngine {
  destroy: () => void;
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
}

interface YouTubePlayer {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getIframe: () => HTMLIFrameElement;
}

type YouTubePlayerState = -1 | 0 | 1 | 2 | 3 | 5;

interface YouTubePlayerEvent {
  data: YouTubePlayerState;
  target: YouTubePlayer;
}

interface YouTubePlayerErrorEvent {
  data: number;
  target: YouTubePlayer;
}

interface YouTubeNamespace {
  Player: new (
    element: HTMLElement,
    config: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YouTubePlayerEvent) => void;
        onStateChange?: (event: YouTubePlayerEvent) => void;
        onError?: (event: YouTubePlayerErrorEvent) => void;
      };
    },
  ) => YouTubePlayer;
  PlayerState: {
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
  };
}

const YOUTUBE_IFRAME_API_SRC = "https://www.youtube.com/iframe_api";
let youtubeApiPromise: Promise<YouTubeNamespace> | null = null;

const loadYouTubeApi = (): Promise<YouTubeNamespace> => {
  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const w = window as Window & {
      YT?: YouTubeNamespace;
      onYouTubeIframeAPIReady?: () => void;
    };

    if (w.YT?.Player) {
      resolve(w.YT);
      return;
    }

    const script = document.createElement("script");
    script.src = YOUTUBE_IFRAME_API_SRC;
    script.async = true;
    script.onerror = () =>
      reject(new Error("Failed to load YouTube iframe API."));

    const previousReady = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (!w.YT?.Player) {
        reject(new Error("YouTube iframe API loaded without Player."));
        return;
      }
      resolve(w.YT);
    };

    document.head.appendChild(script);
  });

  return youtubeApiPromise;
};

export const createHtmlVideoEngine = (
  element: HTMLVideoElement | null,
): PlayerEngine | null => {
  if (!element) {
    return null;
  }

  return {
    destroy: () => {},
    play: () => {
      void element.play().catch(() => {});
    },
    pause: () => {
      element.pause();
    },
    seekTo: (seconds) => {
      element.currentTime = Math.max(0, seconds);
    },
    setVolume: (volume) => {
      element.volume = Math.min(1, Math.max(0, volume));
    },
    setMuted: (muted) => {
      element.muted = muted;
    },
    getCurrentTime: () => element.currentTime,
    getDuration: () => element.duration,
  };
};

interface CreateYouTubeEngineOptions {
  container: HTMLElement;
  videoId: string;
  volume: number;
  muted: boolean;
  origin: string;
  onPlaybackStateChange: (state: PlaybackState) => void;
}

export const createYouTubeEngine = async ({
  container,
  videoId,
  volume,
  muted,
  origin,
  onPlaybackStateChange,
}: CreateYouTubeEngineOptions): Promise<PlayerEngine> => {
  const YT = await loadYouTubeApi();

  return new Promise<PlayerEngine>((resolve) => {
    // Guard against stale children from previous player instances.
    container.innerHTML = "";
    let youtubePlayer: YouTubePlayer | null = null;
    let pendingSeek: number | null = null;
    let desiredVolume = Math.round(Math.min(1, Math.max(0, volume)) * 100);
    let desiredMuted = muted || desiredVolume <= 0;
    let desiredPlayback: "play" | "pause" | null = null;
    let hasStartedPlayback = false;

    const applyPendingState = (): void => {
      if (!youtubePlayer) {
        return;
      }
      if (typeof youtubePlayer.setVolume === "function") {
        youtubePlayer.setVolume(desiredVolume);
      }
      if (desiredMuted) {
        if (typeof youtubePlayer.mute === "function") {
          youtubePlayer.mute();
        }
      } else if (typeof youtubePlayer.unMute === "function") {
        youtubePlayer.unMute();
      }
      if (pendingSeek != null && typeof youtubePlayer.seekTo === "function") {
        youtubePlayer.seekTo(Math.max(0, pendingSeek), true);
        pendingSeek = null;
      }
      if (desiredPlayback === "play") {
        if (typeof youtubePlayer.playVideo === "function") {
          youtubePlayer.playVideo();
        }
      } else if (desiredPlayback === "pause") {
        if (typeof youtubePlayer.pauseVideo === "function") {
          youtubePlayer.pauseVideo();
        }
      }
    };

    const engine: PlayerEngine = {
      destroy: () => {
        if (youtubePlayer && typeof youtubePlayer.destroy === "function") {
          youtubePlayer.destroy();
        }
      },
      play: () => {
        desiredPlayback = "play";
        if (youtubePlayer && typeof youtubePlayer.playVideo === "function") {
          youtubePlayer.playVideo();
        }
      },
      pause: () => {
        desiredPlayback = "pause";
        if (youtubePlayer && typeof youtubePlayer.pauseVideo === "function") {
          youtubePlayer.pauseVideo();
        }
      },
      seekTo: (seconds) => {
        pendingSeek = Math.max(0, seconds);
        if (youtubePlayer && typeof youtubePlayer.seekTo === "function") {
          youtubePlayer.seekTo(pendingSeek, true);
          pendingSeek = null;
        }
      },
      setVolume: (nextVolume) => {
        desiredVolume = Math.round(Math.min(1, Math.max(0, nextVolume)) * 100);
        if (youtubePlayer && typeof youtubePlayer.setVolume === "function") {
          youtubePlayer.setVolume(desiredVolume);
        }
      },
      setMuted: (isMuted) => {
        desiredMuted = isMuted;
        if (youtubePlayer) {
          if (isMuted && typeof youtubePlayer.mute === "function") {
            youtubePlayer.mute();
          } else if (!isMuted && typeof youtubePlayer.unMute === "function") {
            youtubePlayer.unMute();
          }
        }
      },
      getCurrentTime: () => {
        if (!youtubePlayer || typeof youtubePlayer.getCurrentTime !== "function") {
          return 0;
        }
        return youtubePlayer.getCurrentTime();
      },
      getDuration: () => {
        if (!youtubePlayer || typeof youtubePlayer.getDuration !== "function") {
          return 0;
        }
        return youtubePlayer.getDuration();
      },
    };

    const playerInstance = new YT.Player(container, {
      videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        iv_load_policy: 3,
        disablekb: 1,
        fs: 0,
        loop: 1,
        playlist: videoId,
        origin,
      },
      events: {
        onReady: (event) => {
          youtubePlayer = event.target;
          const iframe = event.target.getIframe();
          iframe.style.pointerEvents = "none";

          // Start muted for autoplay reliability, then apply desired state.
          if (typeof event.target.mute === "function") {
            event.target.mute();
          }
          if (typeof event.target.playVideo === "function") {
            event.target.playVideo();
          }
          applyPendingState();
        },
        onError: (event) => {
          console.error(`YouTube player error code ${event.data}`);
        },
        onStateChange: (event) => {
          if (event.data === YT.PlayerState.PLAYING) {
            hasStartedPlayback = true;
            onPlaybackStateChange("playing");
          } else if (event.data === YT.PlayerState.PAUSED) {
            if (!hasStartedPlayback) {
              return;
            }
            onPlaybackStateChange("paused");
          } else if (event.data === YT.PlayerState.ENDED) {
            hasStartedPlayback = false;
            onPlaybackStateChange("ended");
          }
        },
      },
    });
    youtubePlayer = playerInstance;

    resolve(engine);
  });
};
