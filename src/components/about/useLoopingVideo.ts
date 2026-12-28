import { useEffect, type RefObject } from 'react';

/**
 * Plays a muted, looping video only while it is on screen and the tab is
 * visible, and pauses it otherwise (saving battery and CPU). When disabled
 * (reduced motion) it stays paused on its first frame.
 */
export function useLoopingVideo(videoRef: RefObject<HTMLVideoElement | null>, enabled: boolean) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Set as a property too: browsers only autoplay muted video, and React
    // does not always reflect `muted` as an attribute.
    video.muted = true;
    if (!enabled) {
      video.pause();
      return;
    }

    let onScreen = false;
    const update = () => {
      if (onScreen && !document.hidden) {
        // A rejected play() (autoplay blocked, e.g. in power-saving mode)
        // just leaves the poster frame showing.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      update();
    });
    observer.observe(video);
    document.addEventListener('visibilitychange', update);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      video.pause();
    };
  }, [videoRef, enabled]);
}
