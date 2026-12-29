import { useEffect, useRef, type RefObject } from 'react';

/**
 * The desk video follows the terminal: it plays while an answer is typing,
 * and when the typing stops it plays on to the end of its loop and waits
 * there (on its first frame, which the last one matches), so Charan seems
 * to type each answer. It only plays while on screen and the tab is
 * visible. The video must not have the `loop` attribute: this loops it.
 */
export function useTypingVideo(videoRef: RefObject<HTMLVideoElement | null>, typing: boolean) {
  const typingRef = useRef(typing);
  const onScreenRef = useRef(false);

  useEffect(() => {
    typingRef.current = typing;
    const video = videoRef.current;
    if (video && typing && onScreenRef.current && !document.hidden && video.paused) {
      video.play().catch(() => {});
    }
  }, [typing, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // Set as a property too: browsers only autoplay muted video, and React
    // does not always reflect `muted` as an attribute.
    video.muted = true;

    const canPlay = () => onScreenRef.current && !document.hidden;
    /** Mid-loop (or typing): play on; otherwise stay where it is. */
    const resume = () => {
      if (!canPlay()) {
        video.pause();
      } else if (typingRef.current || (video.currentTime > 0 && !video.ended)) {
        // A rejected play() (autoplay blocked, e.g. in power-saving mode)
        // just leaves the still frame showing.
        video.play().catch(() => {});
      }
    };
    const onEnded = () => {
      video.currentTime = 0;
      if (typingRef.current && canPlay()) video.play().catch(() => {});
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreenRef.current = entry?.isIntersecting ?? false;
      resume();
    });
    observer.observe(video);
    video.addEventListener('ended', onEnded);
    document.addEventListener('visibilitychange', resume);

    return () => {
      observer.disconnect();
      video.removeEventListener('ended', onEnded);
      document.removeEventListener('visibilitychange', resume);
      video.pause();
    };
  }, [videoRef]);
}
