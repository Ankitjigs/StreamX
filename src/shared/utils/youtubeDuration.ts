import { getYouTubeVideoId } from "./video";

const YOUTUBE_IFRAME_API_SRC = "https://www.youtube.com/iframe_api";
const CACHE_STORAGE_KEY = "streamx-youtube-duration-cache-v1";

interface YouTubePlayer {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  getDuration: () => number;
}

interface YouTubePlayerEvent {
  target: YouTubePlayer;
}

interface YouTubePlayerErrorEvent {
  data: number;
}

interface YouTubeDurationNamespace {
  Player: new (
    element: HTMLElement,
    config: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YouTubePlayerEvent) => void;
        onError?: (event: YouTubePlayerErrorEvent) => void;
      };
    },
  ) => YouTubePlayer;
}

let youtubeApiPromise: Promise<YouTubeDurationNamespace> | null = null;
let cacheLoaded = false;
const durationCache = new Map<string, number | null>();
const pendingRequests = new Map<string, Promise<number | null>>();

const loadYouTubeApi = (): Promise<YouTubeDurationNamespace> => {
  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise<YouTubeDurationNamespace>((resolve, reject) => {
    const w = window as Window & {
      YT?: YouTubeDurationNamespace;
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

const loadCache = (): void => {
  if (cacheLoaded || typeof window === "undefined") {
    return;
  }
  cacheLoaded = true;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) {
      return;
    }
    const parsed = JSON.parse(raw) as Record<string, number | null>;
    Object.entries(parsed).forEach(([id, value]) => {
      if (typeof value === "number" || value === null) {
        durationCache.set(id, value);
      }
    });
  } catch {
    // Ignore malformed cache.
  }
};

const persistCache = (): void => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const payload = Object.fromEntries(durationCache.entries());
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage failures.
  }
};

export const getYouTubeVideoIdFromUrl = getYouTubeVideoId;

const extractDurationByIframeApi = async (
  videoId: string,
): Promise<number | null> => {
  const YT = await loadYouTubeApi();
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "-10000px";
  container.style.width = "1px";
  container.style.height = "1px";
  container.style.opacity = "0";
  document.body.appendChild(container);

  return new Promise<number | null>((resolve) => {
    let done = false;
    let durationPollTimer: number | null = null;
    let timeoutTimer: number | null = null;
    let player: YouTubePlayer | null = null;

    const finish = (value: number | null): void => {
      if (done) {
        return;
      }
      done = true;
      if (durationPollTimer != null) {
        window.clearInterval(durationPollTimer);
      }
      if (timeoutTimer != null) {
        window.clearTimeout(timeoutTimer);
      }
      try {
        player?.destroy();
      } catch {
        // Ignore cleanup issues.
      }
      container.remove();
      resolve(value);
    };

    timeoutTimer = window.setTimeout(() => finish(null), 10000);

    player = new YT.Player(container, {
      videoId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
      },
      events: {
        onReady: (event) => {
          try {
            event.target.mute();
            event.target.playVideo();
          } catch {
            // Best effort.
          }

          durationPollTimer = window.setInterval(() => {
            const duration = event.target.getDuration();
            if (!Number.isFinite(duration) || duration <= 0) {
              return;
            }
            const rounded = Math.max(1, Math.round(duration));
            try {
              event.target.pauseVideo();
            } catch {
              // Best effort.
            }
            finish(rounded);
          }, 250);
        },
        onError: () => {
          finish(null);
        },
      },
    });
  });
};

export const resolveYouTubeDurationSeconds = async (
  videoUrl: string,
): Promise<number | null> => {
  if (typeof window === "undefined") {
    return null;
  }

  loadCache();
  const videoId = getYouTubeVideoIdFromUrl(videoUrl);
  if (!videoId) {
    return null;
  }

  if (durationCache.has(videoId)) {
    return durationCache.get(videoId) ?? null;
  }

  const pending = pendingRequests.get(videoId);
  if (pending) {
    return pending;
  }

  const request = extractDurationByIframeApi(videoId)
    .then((duration) => {
      durationCache.set(videoId, duration);
      persistCache();
      return duration;
    })
    .catch(() => {
      durationCache.set(videoId, null);
      persistCache();
      return null;
    })
    .finally(() => {
      pendingRequests.delete(videoId);
    });

  pendingRequests.set(videoId, request);
  return request;
};
