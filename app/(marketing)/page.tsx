import type { Metadata } from 'next';
import ImmersiveHero from '@/components/sections/home/immersive-hero';
import SwitchboardShowcase from '@/components/sections/home/switchboard-showcase';
import DualTradeTeaser from '@/components/sections/home/dual-trade-teaser';
import SelectedWork from '@/components/sections/home/selected-work';
import TrustStrip from '@/components/sections/home/trust-strip';
import ContactCta from '@/components/sections/home/contact-cta';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { BASE_URL } from '@/lib/site';
import styles from '@/components/sections/home/room-panorama.module.css';

export const metadata: Metadata = generateSeoMetadata({
  title: 'A-Grade Electrician & Web Developer Melbourne | OakCodeAndTechSolutions',
  description:
    'Melbourne electrician and developer for electrical installations, repairs, business websites, web apps and connected hardware. Explore services and projects.',
  type: 'website',
  canonical: BASE_URL,
});

export default function Home() {
  return (
    <>
      <div className={styles.opening}>
        <div className={styles.heroTrack}>
          <ImmersiveHero />
        </div>
        <div className={styles.continuation}>
          <div className={styles.journeyRail} aria-hidden />
          <SelectedWork />
          <TrustStrip />
          <DualTradeTeaser />
          <ContactCta />
        </div>
      </div>
      <SwitchboardShowcase />
    </>
  );
}
