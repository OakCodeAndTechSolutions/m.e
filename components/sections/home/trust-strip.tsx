import { ELECTRICAL_CREDENTIALS } from '@/lib/site';
import styles from './continuation.module.css';

const details = [
  {
    title: 'Melbourne based',
    description:
      'Electrical work across metropolitan Melbourne, with remote support for web projects.',
  },
  {
    title: 'Work directly with me',
    description:
      'Discuss the scope, ask questions and review progress with the person doing the work.',
  },
];

export default function TrustStrip() {
  return (
    <section className={styles.credentials} aria-labelledby="home-credentials-title">
      <div>
        <h2 id="home-credentials-title">Electrical credentials</h2>
        <p>{ELECTRICAL_CREDENTIALS}</p>
      </div>
      <dl>
        {details.map(({ title, description }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
