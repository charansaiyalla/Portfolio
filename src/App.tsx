import { IntroScreen } from './components/intro/IntroScreen';
import { MainScreen } from './components/main/MainScreen';
import { Navbar } from './components/navbar/Navbar';
import { useIntroAnimation } from './hooks/useIntroAnimation';

export default function App() {
  const { phase, reducedMotion, loadDuration, completeLoading, completeBreaking } = useIntroAnimation();
  const introActive = phase !== 'done';
  const heroVisible = phase === 'revealing' || phase === 'done';

  return (
    <>
      {/* Hidden and inert until the hero is revealed; sits under the intro. */}
      <Navbar visible={heroVisible} />
      {/* Mounted underneath from the start so the intro can reveal it. */}
      <MainScreen inert={introActive} nameVisible={heroVisible} revealed={heroVisible} />
      {introActive && (
        <IntroScreen
          phase={phase}
          reducedMotion={reducedMotion}
          loadDuration={loadDuration}
          onLoaded={completeLoading}
          onLanded={completeBreaking}
        />
      )}
    </>
  );
}
