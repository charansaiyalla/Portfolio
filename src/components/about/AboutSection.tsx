import { useRef, type CSSProperties, type SyntheticEvent } from 'react';
import deskPoster from '../../assets/about/charan-desk-poster.webp';
import deskMp4 from '../../assets/about/charan-desk.mp4';
import deskWebm from '../../assets/about/charan-desk.webm';
import { ABOUT } from '../../config/about';
import { useInView } from '../../hooks/useInView';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useLoopingVideo } from './useLoopingVideo';
import './about.css';

/** Position in the entrance stagger (about.css). */
const step = (index: number) => ({ '--step': index }) as CSSProperties;

/** Stops the browser's own menu (save / copy video) and dragging. */
const block = (event: SyntheticEvent) => event.preventDefault();

/**
 * About: the introduction, technical interests and a closing line on the
 * left; on the right, a looping video of Charan typing at his desk, the
 * laptop's light changing on his face, facing the text. Its black background
 * is blended into the section's own (scripts/prepare-about-video.py and
 * about.css), so he sits directly on the page. It has no controls and no
 * save menu. The section slides up over the homepage and fades its content
 * in once, as it comes into view.
 */
export function AboutSection() {
  const [sectionRef, inView] = useInView<HTMLElement>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  useLoopingVideo(videoRef, !reducedMotion);
  const [index, title] = ABOUT.label.split(' / ');

  return (
    <section
      ref={sectionRef}
      id="about"
      className="about"
      data-in-view={inView || undefined}
      aria-labelledby="about-heading"
    >
      <div className="about__inner">
        <div className="about__content">
          <p className="about__label about__reveal" style={step(0)}>
            <span className="about__index">{index}</span>
            <span aria-hidden="true">/</span>
            {title}
          </p>

          <h2 id="about-heading" className="about__heading about__reveal" style={step(1)}>
            {ABOUT.heading}
          </h2>

          <p className="about__lead about__reveal" style={step(2)}>
            {ABOUT.lead}
          </p>
          <p className="about__text about__reveal" style={step(3)}>
            {ABOUT.intro}
          </p>

          <div className="about__interests about__reveal" style={step(4)}>
            {ABOUT.interests.map((paragraph) => (
              <p key={paragraph} className="about__text">
                {paragraph}
              </p>
            ))}
          </div>

          <p className="about__closing about__reveal" style={step(5)}>
            {ABOUT.closing}
          </p>
        </div>

        <figure className="about__figure about__reveal" style={step(2)}>
          {/* The label stands in for the video for screen readers; the
              video itself has no controls, menu or drag. */}
          <div className="desk" role="img" aria-label={ABOUT.visualLabel} onContextMenu={block} onDragStart={block}>
            <video
              ref={videoRef}
              className="desk__video"
              width={608}
              height={656}
              poster={deskPoster}
              muted
              loop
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
          </div>
        </figure>
      </div>
    </section>
  );
}
