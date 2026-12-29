import { useRef, useState, type SyntheticEvent } from 'react';
import deskPoster from '../../assets/about/charan-desk-poster.webp';
import deskMp4 from '../../assets/about/charan-desk.mp4';
import deskWebm from '../../assets/about/charan-desk.webm';
import { ABOUT } from '../../config/about';
import { useInView } from '../../hooks/useInView';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import LogoLoop, { type LogoItem } from './LogoLoop';
import { Terminal } from './Terminal';
import { useTypingVideo } from './useTypingVideo';
import './about.css';

/** Stops the browser's own menu (save / copy video) and dragging. */
const block = (event: SyntheticEvent) => event.preventDefault();

/** The strip's names, an orange slash after each (so between them, as it loops). */
const TECH_LOGOS: LogoItem[] = ABOUT.tech.map((name) => ({
  node: (
    <span className="tech__item">
      {name}
      <span className="tech__slash" aria-hidden="true">
        /
      </span>
    </span>
  ),
  ariaLabel: name,
}));

/**
 * About: a small terminal on the left (pick a command and its answer types
 * itself out), the video of Charan at his desk on the right, typing along
 * while the terminal does, and a slow strip of technologies along the
 * bottom. The video's black is blended into the section's own (about.css),
 * so he sits directly on the page, on a soft warm glow. The section slides
 * up over the homepage and fades its content in once, as it comes into
 * view; the first command then runs on its own.
 */
export function AboutSection() {
  const [sectionRef, inView] = useInView<HTMLElement>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [typing, setTyping] = useState(false);
  useTypingVideo(videoRef, typing && !reducedMotion);
  const [index, title] = ABOUT.label.split(' / ');

  return (
    <section
      ref={sectionRef}
      id="about"
      className="about"
      data-in-view={inView || undefined}
      data-typing={typing || undefined}
      aria-labelledby="about-heading"
    >
      <div className="about__inner">
        <header className="about__header about__reveal">
          <p className="about__label">
            <span className="about__index">{index}</span>
            <span aria-hidden="true">/</span>
            {title}
          </p>
          <h2 id="about-heading" className="about__heading">
            {ABOUT.heading}
            <span className="about__dot">.</span>
          </h2>
        </header>

        <div className="about__terminal about__reveal">
          <Terminal start={inView} reducedMotion={reducedMotion} onTypingChange={setTyping} />
        </div>

        <figure className="about__figure about__reveal">
          {/* The label stands in for the video for screen readers; the
              video itself has no controls, menu or drag. With reduced motion
              it is the still frame. */}
          <div className="desk" role="img" aria-label={ABOUT.visualLabel} onContextMenu={block} onDragStart={block}>
            <span className="desk__floor" aria-hidden="true" />
            {reducedMotion ? (
              <img className="desk__video" src={deskPoster} alt="" width={608} height={656} draggable={false} />
            ) : (
              <video
                ref={videoRef}
                className="desk__video"
                width={608}
                height={656}
                poster={deskPoster}
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                disableRemotePlayback
                controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
                aria-hidden="true"
                tabIndex={-1}
              >
                <source src={deskWebm} type="video/webm" />
                <source src={deskMp4} type="video/mp4" />
              </video>
            )}
            <span className="desk__screen-light" aria-hidden="true" />
          </div>
          {/* The video waits until a command runs: this says so, pointing
              at the commands, and shows when he is typing. Only about the
              picture, so hidden from screen readers (the commands are
              buttons they reach anyway). */}
          {!reducedMotion && (
            <figcaption className="desk__caption" data-typing={typing || undefined} aria-hidden="true">
              {typing ? (
                <>
                  <span className="desk__live" />
                  {ABOUT.videoTyping}
                  <span className="desk__dots" />
                </>
              ) : (
                <>
                  <span className="desk__arrow" />
                  {ABOUT.videoHint}
                </>
              )}
            </figcaption>
          )}
        </figure>
      </div>

      <div className="about__strip about__reveal">
        <LogoLoop
          logos={TECH_LOGOS}
          speed={36}
          direction="left"
          logoHeight={15}
          gap={14}
          pauseOnHover
          fadeOut
          fadeOutColor="#080505"
          draggable={false}
          ariaLabel="Technologies I work with"
        />
      </div>
    </section>
  );
}
