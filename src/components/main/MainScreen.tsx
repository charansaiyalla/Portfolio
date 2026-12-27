import { HeroSection } from '../hero/HeroSection';
import './main.css';

interface MainScreenProps {
  /** True while the intro still covers the screen. */
  inert?: boolean;
  /** True once the name has formed; the rest of the hero then appears. */
  revealed: boolean;
  /** True once the intro's pieces have formed the hero name. */
  nameVisible: boolean;
}

/**
 * The page revealed after the intro. Later sections (projects, about…)
 * are added here below the hero.
 */
export function MainScreen({ inert, revealed, nameVisible }: MainScreenProps) {
  return (
    <main className="main-screen" inert={inert}>
      <HeroSection revealed={revealed} nameVisible={nameVisible} />
    </main>
  );
}
