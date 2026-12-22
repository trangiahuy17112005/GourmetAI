import { useEffect } from 'react';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import StatsStrip from '../components/landing/StatsStrip';
import Features from '../components/landing/Features';
import DemoPreview from '../components/landing/DemoPreview';
import HowItWorks from '../components/landing/HowItWorks';
import CommunityPreview from '../components/landing/CommunityPreview';
import WhyGourmetAI from '../components/landing/WhyGourmetAI';
import UseCases from '../components/landing/UseCases';
import Faq from '../components/landing/Faq';
import CtaSection from '../components/landing/CtaSection';
import Footer from '../components/landing/Footer';

const LandingPage = () => {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return undefined;

    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#FFFBF5] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-orange-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <StatsStrip />
        <Features />
        <DemoPreview />
        <HowItWorks />
        <CommunityPreview />
        <WhyGourmetAI />
        <UseCases />
        <Faq />
        <CtaSection />
      </main>

      <Footer />
    </div>
  );
};

export default LandingPage;
