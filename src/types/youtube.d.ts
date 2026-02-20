declare namespace YT {
  interface PlayerVars {
    autoplay?: 0 | 1;
    playsinline?: 0 | 1;
    rel?: 0 | 1;
    modestbranding?: 0 | 1;
    controls?: 0 | 1;
    disablekb?: 0 | 1;
    iv_load_policy?: 1 | 3;
    fs?: 0 | 1;
    origin?: string;
    [key: string]: string | number | undefined;
  }

  interface PlayerEvent {
    target: Player;
  }

  interface OnStateChangeEvent extends PlayerEvent {
    data: number;
  }

  interface PlayerOptions {
    videoId?: string;
    playerVars?: PlayerVars;
    events?: {
      onReady?: (event: PlayerEvent) => void;
      onStateChange?: (event: OnStateChangeEvent) => void;
    };
  }

  interface Player {
    playVideo: () => void;
    pauseVideo: () => void;
    stopVideo: () => void;
    loadVideoById: (videoId: string) => void;
    seekTo: (seconds: number, allowSeekAhead: boolean) => void;
    getCurrentTime: () => number;
    getDuration: () => number;
    getVideoUrl: () => string;
    destroy: () => void;
    getPlayerState: () => number;
  }

  interface PlayerConstructor {
    new (element: HTMLElement | string, options: PlayerOptions): Player;
  }

  interface PlayerStateMap {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  }

  const Player: PlayerConstructor;
  const PlayerState: PlayerStateMap;
}

declare global {
  interface Window {
    YT?: {
      Player: YT.PlayerConstructor;
      PlayerState: YT.PlayerStateMap;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export {};
