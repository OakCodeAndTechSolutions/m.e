import ImmersiveHero from '@/components/sections/home/immersive-hero';
import SwitchboardShowcase from '@/components/sections/home/switchboard-showcase';
import DualTradeTeaser from '@/components/sections/home/dual-trade-teaser';
import SelectedWork from '@/components/sections/home/selected-work';
import TrustStrip from '@/components/sections/home/trust-strip';
import ContactCta from '@/components/sections/home/contact-cta';
import { ImmersiveJourney } from '@/components/sections/home/immersive-journey';
import SwitchboardView from '@/components/sections/home/switchboard-view';
import styles from '@/components/sections/home/continuation.module.css';

export default function Home() {
  return (
    <>
      <ImmersiveJourney>
        <ImmersiveHero />
        <SwitchboardView />
        <SelectedWork />
        <div className={styles.interval}>
          <div className="container">
            <DualTradeTeaser />
            <TrustStrip />
          </div>
        </div>
        <ContactCta />
      </ImmersiveJourney>
      <SwitchboardShowcase />
    </>
  );
}
