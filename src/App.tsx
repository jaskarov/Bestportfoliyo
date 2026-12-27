import { useEffect, useRef, useState } from 'react';
import type { Project } from './data/projects';
import { ProjectModal } from './components/ProjectModal';
import { AIChatWidget } from './components/AIChatWidget';
import { WorkProcessSection } from './components/WorkProcessSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { BookingModal } from './components/BookingModal';
import { UISoundEngine } from './components/UISoundEngine';
import { AutoTranslator, type Language } from './localization';
import { CircadianAtmosphere } from './components/CircadianAtmosphere';
import { AscentLenisProvider } from './components/AscentLenisProvider';

// Modular Sections
import { Navigation } from './components/sections/Navigation';
import { HeroSection } from './components/sections/HeroSection';
import { QuestMapSection } from './components/sections/QuestMapSection';
import { TechStackSection } from './components/sections/TechStackSection';
import { ProjectShowcaseSection } from './components/sections/ProjectShowcaseSection';
import { BudgetCalculatorSection } from './components/sections/BudgetCalculatorSection';
import { ContactSection } from './components/sections/ContactSection';
import { Footer } from './components/sections/Footer';

export function App() {
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('aj-ui-sound');
    return saved === null ? true : saved === 'on';
  });
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('aj-language');
    return saved === 'UZ' || saved === 'RU' ? saved : 'EN';
  });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let rafId = 0;
    let nextX = -400;
    let nextY = -400;

    const applySpotlight = () => {
      rafId = 0;
      const el = spotlightRef.current;
      if (!el) return;
      el.style.setProperty('--mouse-x', `${nextX}px`);
      el.style.setProperty('--mouse-y', `${nextY}px`);
    };

    const handleMouseMove = (e: MouseEvent) => {
      nextX = e.clientX;
      nextY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(applySpotlight);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const openBooking = () => setBookingOpen(true);

  const toggleSound = () => {
    setSoundEnabled((current) => {
      const next = !current;
      localStorage.setItem('aj-ui-sound', next ? 'on' : 'off');
      return next;
    });
  };

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    localStorage.setItem('aj-language', next);
    document.documentElement.lang = next.toLowerCase();
  };

  useEffect(() => {
    document.documentElement.lang = language.toLowerCase();
    document.title =
      language === 'UZ'
        ? 'Asqarov Javohirbek | Full-Cycle Product Architect & AI Systems Founder'
        : language === 'RU'
        ? 'Аскаров Джавохирбек | Full-Cycle Product Architect & AI Systems Founder'
        : 'Asqarov Javohirbek | Full-Cycle Product Architect & AI Systems Founder';
  }, [language]);

  return (
    <AscentLenisProvider>
      <div className="relative min-h-screen bg-[#050608] text-white overflow-x-hidden selection:bg-[#D4AF37]/30 selection:text-white">
        <UISoundEngine enabled={soundEnabled} />
        <AutoTranslator language={language} />

        {/* Noise Grain Overlay */}
        <div className="noise-overlay opacity-40 pointer-events-none" />
        
        {/* Real-time Tashkent Circadian Atmosphere */}
        <CircadianAtmosphere />

        {/* Mouse Spotlight (CSS vars + RAF, zero React re-renders) */}
        <div
          ref={spotlightRef}
          className="fixed top-0 left-0 pointer-events-none z-40 w-96 h-96 rounded-full opacity-30 hidden md:block will-change-transform"
          style={{
            background: 'radial-gradient(circle, rgba(212,175,55,0.15) 0%, transparent 70%)',
            transform: 'translate3d(calc(var(--mouse-x, -400px) - 192px), calc(var(--mouse-y, -400px) - 192px), 0)',
          }}
        />

        {/* Navigation */}
        <Navigation
          onBookCall={openBooking}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          language={language}
          onLanguageChange={changeLanguage}
        />

        {/* Main Content */}
        <main className="relative z-10">
          <HeroSection onBookCall={openBooking} />
          <QuestMapSection />
          <TechStackSection />
          <WorkProcessSection />
          <ProjectShowcaseSection onOpenProject={setActiveProject} />
          <TestimonialsSection />
          <BudgetCalculatorSection />
          <ContactSection onBookCall={openBooking} />
        </main>

        {/* Footer */}
        <Footer />

        {/* Overlays */}
        <ProjectModal
          project={activeProject}
          onClose={() => setActiveProject(null)}
          onBookCall={openBooking}
          language={language}
        />
        <AIChatWidget onBookCall={openBooking} language={language} />
        <BookingModal
          open={bookingOpen}
          onClose={() => setBookingOpen(false)}
          language={language}
        />
      </div>
    </AscentLenisProvider>
  );
}

export default App;
