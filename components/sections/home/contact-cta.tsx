import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FilmStill } from './film-still';
import styles from './film.module.css';

export default function ContactCta() {
  return (
    <section
      data-film-chapter="closing"
      className={`${styles.chapter} ${styles.closing}`}
      aria-labelledby="home-contact-title"
    >
      <div className={styles.stage} data-film-stage>
        <div className={styles.still}>
          <FilmStill stop="evening" imageClassName={styles.cover} />
        </div>
        <div className={styles.copy} data-film-copy>
          <h2 id="home-contact-title" className={styles.chapterTitle}>
            Have a project in mind?
          </h2>
          <p className={styles.lead}>
            Tell me what you need done and when. I’ll get back to you with availability and next
            steps.
          </p>
          <div className={styles.actions}>
            <Link href="/contact" className={styles.primaryAction}>
              Get a quote <ArrowRight size={17} aria-hidden />
            </Link>
            <Link href="/pricing" className={styles.secondaryAction}>
              See pricing
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
