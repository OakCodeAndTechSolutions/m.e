import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './homepage-continuation.module.css';

export default function ContactCta() {
  return (
    <section className={styles.contact} aria-labelledby="home-contact-title">
      <div className={`container ${styles.contactGrid}`}>
        <h2 id="home-contact-title" className={styles.contactTitle}>
          <span>Have a project</span> <span>in mind?</span>
        </h2>
        <div className={styles.contactFoot}>
          <p>
            Tell me what you need done and when. I’ll get back to you with availability and next
            steps.
          </p>
          <div className={styles.actions}>
            <Link href="/contact" className={styles.quoteLink}>
              Get a quote <ArrowRight size={19} aria-hidden />
            </Link>
            <Link href="/pricing" className={styles.pricingLink}>
              See pricing
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
