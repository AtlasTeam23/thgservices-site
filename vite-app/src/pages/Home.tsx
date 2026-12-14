import { useLenis } from '../hooks/useLenis';
import Hero from '../sections/Hero';
import PainPoints from '../sections/PainPoints';
import Fixes from '../sections/Fixes';
import HowItWorks from '../sections/HowItWorks';
import Faq from '../sections/Faq';
import Work from '../sections/Work';
import FeaturedApp from '../sections/FeaturedApp';
import Consulting from '../sections/Consulting';
import AiConcierge from '../sections/AiConcierge';
import About from '../sections/About';
import BrandArc from '../sections/BrandArc';
import Footer from '../sections/Footer';
import FromEstimateWelcome from '../components/FromEstimateWelcome';

export default function Home({ fromEstimate = false }: { fromEstimate?: boolean }) {
  useLenis();

  return (
    <>
      <main>
        {fromEstimate && <FromEstimateWelcome />}
        {/* Pain first, then the fix, then proof, then the ask. */}
        <Hero />
        <PainPoints />
        <Fixes />
        <AiConcierge />
        <HowItWorks />
        <Consulting />
        <About />
        <Work />
        <FeaturedApp />
        <Faq />
        <BrandArc />
      </main>
      <Footer />
    </>
  );
}
