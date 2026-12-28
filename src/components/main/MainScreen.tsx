import { AboutSection } from '../about/AboutSection';
import { HeroSection } from '../hero/HeroSection';
import './main.css';

interface MainScreenProps {
  /** True while the intro still covers the screen. */
  inert?: boolean;
  /** True once the intro has handed over; the hero becomes interactive. */
  revealed: boolean;
}

/** The page revealed after the intro. Later sections are added here. */
export function MainScreen({ inert, revealed }: MainScreenProps) {
  return (
    <main className="main-screen" inert={inert}>
      <HeroSection revealed={revealed} />
      <AboutSection />
    </main>
  );
}
