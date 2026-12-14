import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './continuation.module.css';

const services = [
  {
    href: '/services/electrician-melbourne',
    title: 'Electrical',
    description:
      'Installations, switchboards, lighting, repairs and fault finding across Melbourne.',
  },
  {
    href: '/services#websites',
    title: 'Websites & Technology',
    description: 'Business websites, custom apps, WordPress and connected hardware.',
  },
];

export default function DualTradeTeaser() {
  return (
    <section className={styles.services} aria-labelledby="home-services-title">
      <div className={styles.serviceHeader}>
        <h2 id="home-services-title">How I can help</h2>
        <Link href="/services" className={styles.allServices}>
          All services
        </Link>
      </div>
      <ul className={styles.serviceList}>
        {services.map(({ href, title, description }) => (
          <li key={href}>
            <Link href={href} className={styles.service}>
              <h3>{title}</h3>
              <p>{description}</p>
              <ArrowRight className={styles.serviceArrow} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/projects/interactive-house" className={`${styles.allServices} mt-3 gap-2`}>
        How I built this 3D house <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
