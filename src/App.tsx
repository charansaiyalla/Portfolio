import { useCallback, useEffect, useState } from 'react';
import { IntroScreen } from './components/intro/IntroScreen';
import { MainScreen } from './components/main/MainScreen';
import { MobileNotice } from './components/mobile-notice/MobileNotice';
import { shouldShowMobileNotice } from './components/mobile-notice/mobileNoticeSeen';
import { Navbar } from './components/navbar/Navbar';
import { ScrollProgress } from './components/progress/ScrollProgress';
import { useIntroAnimation } from './hooks/useIntroAnimation';
import { initSmoothScroll } from './utils/smoothScroll';

/**
 * Phones first get a note that the site is best on a laptop
 * (components/mobile-notice); the site, and its intro, start once the
 * visitor continues.
 */
export default function App() {
  const [notice, setNotice] = useState(shouldShowMobileNotice);
  const handleContinue = useCallback(() => setNotice(false), []);

  return notice ? <MobileNotice onContinue={handleContinue} /> : <Portfolio />;
}

function Portfolio() {
  const { phase, loadDuration, skipLoading, completeLoading } = useIntroAnimation();
  const introActive = phase !== 'done';
  const heroVisible = phase === 'revealing' || phase === 'done';

  // Smooth scrolling for the whole page (wheel, keys, links, the gauge).
  useEffect(() => initSmoothScroll(), []);

  return (
    <>
      {/* Slides in as the intro splits open. */}
      <Navbar visible={heroVisible} />
      {/* Mounted underneath from the start so the intro can reveal it. */}
      <MainScreen inert={introActive} revealed={heroVisible} />
      <ScrollProgress visible={heroVisible} />
      {introActive && (
        <IntroScreen phase={phase} loadDuration={loadDuration} skipLoading={skipLoading} onLoaded={completeLoading} />
      )}
    </>
  );
}
