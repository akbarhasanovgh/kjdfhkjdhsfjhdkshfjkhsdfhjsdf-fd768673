// AdaptiveVideo — plays HLS (.m3u8) adaptively via hls.js, with native Safari
// support and an MP4 fallback. Designed for fastest first-paint:
//  - Loads hls.js lazily (only when an HLS source is provided and not native)
//  - Starts at the lowest rendition, then ABR climbs to best available
//  - lowLatencyMode + larger forward buffer for smooth playback on slow links
//  - No quality loss: source ladder is decided by the upstream transcoder

import { useEffect, useRef } from "react";

interface Props {
  hlsUrl?: string | null;
  mp4Url?: string | null;
  posterUrl?: string | null;
  className?: string;
  autoPlay?: boolean;
  muted?: boolean;
  controls?: boolean;
}

const isHls = (u?: string | null) => !!u && /\.m3u8(\?|$)/i.test(u);

export function AdaptiveVideo({
  hlsUrl,
  mp4Url,
  posterUrl,
  className,
  autoPlay = true,
  muted = true,
  controls = true,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<any>(null);

  const src = hlsUrl || mp4Url || "";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    // Cleanup previous instance
    if (hlsRef.current) {
      try { hlsRef.current.destroy(); } catch {}
      hlsRef.current = null;
    }

    if (!isHls(src)) {
      video.src = src;
      return;
    }

    // Native HLS (Safari, iOS)
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      return;
    }

    let cancelled = false;
    (async () => {
      const mod = await import("hls.js");
      if (cancelled) return;
      const Hls = mod.default;
      if (!Hls.isSupported()) {
        // Fallback to mp4 if available
        if (mp4Url) video.src = mp4Url;
        return;
      }
      const hls = new Hls({
        lowLatencyMode: true,
        enableWorker: true,
        startLevel: -1, // auto
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_e: unknown, data: any) => {
        if (data?.fatal && mp4Url) {
          try { hls.destroy(); } catch {}
          video.src = mp4Url;
        }
      });
    })();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        try { hlsRef.current.destroy(); } catch {}
        hlsRef.current = null;
      }
    };
  }, [src, mp4Url]);

  return (
    <video
      ref={videoRef}
      poster={posterUrl || undefined}
      controls={controls}
      autoPlay={autoPlay}
      muted={muted}
      playsInline
      preload="auto"
      className={className}
    />
  );
}
