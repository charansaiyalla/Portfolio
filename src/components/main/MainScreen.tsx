import { useRef } from 'react';
import { AboutSection } from '../about/AboutSection';
import { AchievementsSection } from '../achievements/AchievementsSection';
import { ContactSection } from '../contact/ContactSection';
import { ExperienceSection } from '../experience/ExperienceSection';
import { HeroSection } from '../hero/HeroSection';
import { ProjectsSection } from '../projects/ProjectsSection';
import { useHeroMorph } from './useHeroMorph';
import './main.css';

interface MainScreenProps {
  /** True while the intro still covers the screen. */
  inert?: boolean;
  /** True once the intro has handed over; the hero becomes interactive. */
  revealed: boolean;
  /** Kept, but not shown, while a blog page is open (App.tsx): coming back
   *  is instant and finds everything as it was left. */
  hidden?: boolean;
}

/** The page revealed after the intro. Later sections are added here. */
export function MainScreen({ inert, revealed, hidden }: MainScreenProps) {
  const mainRef = useRef<HTMLElement>(null);
  // Measured again when shown again (the window may have changed meanwhile).
  useHeroMorph(mainRef, revealed && !hidden);

  return (
    <main ref={mainRef} className="main-screen" inert={inert} hidden={hidden}>
      <HeroSection revealed={revealed} />
      <AboutSection />
      <ProjectsSection />
      <ExperienceSection />
      <AchievementsSection />
      <ContactSection />
    </main>
  );
}
