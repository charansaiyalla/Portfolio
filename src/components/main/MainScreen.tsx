import { useRef } from 'react';
import { AboutSection } from '../about/AboutSection';
import { AssistantButton } from '../assistant/AssistantButton';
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
}

/** The page revealed after the intro. Later sections are added here. */
export function MainScreen({ inert, revealed }: MainScreenProps) {
  const mainRef = useRef<HTMLElement>(null);
  const assistantRef = useRef<HTMLButtonElement>(null);
  useHeroMorph(mainRef, assistantRef, revealed);

  return (
    <main ref={mainRef} className="main-screen" inert={inert}>
      <HeroSection revealed={revealed} />
      <AboutSection />
      <ProjectsSection />
      <ExperienceSection />
      <AchievementsSection />
      <ContactSection />
      <AssistantButton ref={assistantRef} />
    </main>
  );
}
