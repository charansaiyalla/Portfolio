import { IntroScreen } from './components/intro/IntroScreen';
import { MainScreen } from './components/main/MainScreen';
import { Navbar } from './components/navbar/Navbar';
import { ScrollProgress } from './components/progress/ScrollProgress';
import { useIntroAnimation } from './hooks/useIntroAnimation';

export default function App() {
  const { phase, loadDuration, completeLoading } = useIntroAnimation();
  const introActive = phase !== 'done';
  const heroVisible = phase === 'revealing' || phase === 'done';

  return (
    <>
      {/* Slides in as the intro splits open. */}
      <Navbar visible={heroVisible} />
      {/* Mounted underneath from the start so the intro can reveal it. */}
      <MainScreen inert={introActive} revealed={heroVisible} />
      <ScrollProgress visible={heroVisible} />
      {introActive && (
        <IntroScreen phase={phase} loadDuration={loadDuration} onLoaded={completeLoading} />
      )}
    </>
  );
}
