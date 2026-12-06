import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Code, Zap } from 'lucide-react';
import styles from './homepage-continuation.module.css';

const panels = [
  {
    href: '/services/electrician-melbourne',
    icon: Zap,
    title: 'Electrical',
    description:
      'Installations, switchboards, lighting, repairs and fault finding across Melbourne.',
  },
  {
    href: '/services#websites',
    icon: Code,
    title: 'Websites & Technology',
    description: 'Business websites, custom apps, WordPress and connected hardware.',
  },
];

export default function DualTradeTeaser() {
  return (
    <section className={styles.services} aria-labelledby="home-services-title">
      <div className="container">
        <div className={styles.serviceHeader}>
          <h2 id="home-services-title">How I can help</h2>
          <Link href="/services" className={styles.allServices}>
            All services <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
        <div className={styles.serviceList}>
          {panels.map(({ href, icon: Icon, title, description }) => (
            <Link key={href} href={href} className={styles.service}>
              <span className={styles.symbol} aria-hidden>
                <Icon strokeWidth={1.25} />
              </span>
              <div className={styles.serviceCopy}>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <ArrowUpRight className={styles.serviceArrow} aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
