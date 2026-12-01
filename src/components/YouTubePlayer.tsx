import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { buildCanonicalYouTubeUrl, buildYouTubeEmbedUrl } from '../utils/youtube';

interface YTPlayerInstance {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: {
          events?: {
            onReady?: () => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YouTubePlayerHandle {
  seekTo: (seconds: number) => void;
  getCurrentTime: () => number;
}

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  initialSeconds?: number;
  onPositionUpdate?: (seconds: number, duration: number) => void;
}

let ytApiLoadingPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiLoadingPromise) return ytApiLoadingPromise;

  ytApiLoadingPromise = new Promise<void>((resolve) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      resolve();
    };
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => resolve();
      document.head.appendChild(script);
    }
    window.setTimeout(() => resolve(), 3500);
  });

  return ytApiLoadingPromise;
}

export const YouTubePlayer = React.forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  ({ videoId, title, initialSeconds = 0, onPositionUpdate }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const iframeElRef = useRef<HTMLIFrameElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const [playerError, setPlayerError] = useState<string | null>(null);
    const currentSecRef = useRef(initialSeconds);
    const onPositionUpdateRef = useRef(onPositionUpdate);
    onPositionUpdateRef.current = onPositionUpdate;

    useImperativeHandle(
      ref,
      () => ({
        seekTo: (seconds: number) => {
          currentSecRef.current = seconds;
          if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
            try {
              playerRef.current.seekTo(seconds, true);
              return;
            } catch {
              // fall back to updating iframe src with start offset
            }
          }
          if (iframeElRef.current) {
            iframeElRef.current.src = buildYouTubeEmbedUrl(videoId, seconds);
          }
        },
        getCurrentTime: () => {
          if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
            try {
              const t = playerRef.current.getCurrentTime();
              if (Number.isFinite(t)) return Math.floor(t);
            } catch {
              // ignore
            }
          }
          return Math.floor(currentSecRef.current);
        },
      }),
      [videoId]
    );

    useEffect(() => {
      setPlayerError(null);
      currentSecRef.current = initialSeconds;
      const container = containerRef.current;
      if (!container) return;

      let mounted = true;
      container.replaceChildren();

      const iframe = document.createElement('iframe');
      iframe.title = title;
      iframe.src = buildYouTubeEmbedUrl(videoId, initialSeconds);
      iframe.className = 'w-full h-full border-0';
      iframe.allow =
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      container.appendChild(iframe);
      iframeElRef.current = iframe;

      void loadYouTubeIframeApi().then(() => {
        if (!mounted || !iframeElRef.current || !window.YT?.Player) return;

        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // ignore
          }
          playerRef.current = null;
        }

        try {
          playerRef.current = new window.YT.Player(iframeElRef.current, {
            events: {
              onError: (evt) => {
                if (!mounted) return;
                const code = evt.data;
                if (code === 101 || code === 150) {
                  setPlayerError(
                    'The video owner has disabled embedding on external websites. You can open this lesson directly on YouTube.'
                  );
                } else {
                  setPlayerError(
                    'This video is currently unavailable or private. Verify the link or open it directly on YouTube.'
                  );
                }
              },
              onStateChange: () => {
                if (!playerRef.current || !onPositionUpdateRef.current) return;
                try {
                  const pos = Math.floor(playerRef.current.getCurrentTime() || 0);
                  const dur = Math.floor(playerRef.current.getDuration() || 0);
                  currentSecRef.current = pos;
                  onPositionUpdateRef.current(pos, dur);
                } catch {
                  // ignore
                }
              },
            },
          });
        } catch {
          // Keep native iframe active if YT.Player attachment fails
        }
      });

      const poll = window.setInterval(() => {
        if (!playerRef.current) return;
        try {
          const pos = Math.floor(playerRef.current.getCurrentTime() || 0);
          const dur = Math.floor(playerRef.current.getDuration() || 0);
          if (pos > 0 && Math.abs(pos - currentSecRef.current) >= 5) {
            currentSecRef.current = pos;
            onPositionUpdateRef.current?.(pos, dur);
          }
        } catch {
          // ignore
        }
      }, 6000);

      return () => {
        mounted = false;
        window.clearInterval(poll);
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // ignore
          }
          playerRef.current = null;
        }
        iframeElRef.current = null;
        container.replaceChildren();
      };
    }, [videoId]);

    if (playerError) {
      return (
        <div className="aspect-video w-full rounded-2xl border border-slate-200 dark:border-[#253241] bg-slate-100 dark:bg-[#0A121D] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Video cannot be embedded here
          </h3>
          <p className="text-xs text-slate-600 dark:text-[#91A0B2] max-w-md leading-relaxed">
            {playerError}
          </p>
          <a
            href={buildCanonicalYouTubeUrl(videoId)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] transition-colors"
          >
            <span>Open Lesson on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      );
    }

    return (
      <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-[#253241] bg-black relative">
        <div ref={containerRef} className="w-full h-full" />
      </div>
    );
  }
);

YouTubePlayer.displayName = 'YouTubePlayer';
