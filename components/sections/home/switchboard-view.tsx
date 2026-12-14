import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { ELECTRICAL_REGISTRATION } from '@/lib/site';
import { FilmStill } from './film-still';
import styles from './film.module.css';

/** Each caption covers part of the film, in camera stops plus the travel between them. */
const captions = [
  {
    beat: '1.5 2.62',
    title: 'Seven circuits in use, five spare',
    detail: 'Each pole is labelled on the cover and listed in the schedule inside the door.',
  },
  {
    beat: '2.74 3.6',
    title: 'A 30 mA RCBO on every circuit',
    detail: 'In the 3D demo, test the kitchen lighting circuit and watch the lounge stay lit.',
  },
  {
    beat: '3.74 4.5',
    title: 'Main switch on',
    detail: `I’m an A-Grade electrician. Licence ${ELECTRICAL_REGISTRATION.electrician}, REC ${ELECTRICAL_REGISTRATION.contractor}.`,
  },
];

export default function SwitchboardView() {
  return (
    <section
      id="switchboard-view"
      data-film-chapter="board"
      className={`${styles.chapter} ${styles.board}`}
      aria-labelledby="switchboard-view-title"
    >
      <h2 id="switchboard-view-title" className="sr-only">
        Inside the switchboard
      </h2>
      <div className={styles.stage} data-film-stage>
        <div className={`${styles.still} ${styles.wholeStill}`}>
          <FilmStill
            stop="open-board"
            alt="The house switchboard with its door open and inner cover removed, showing the circuit breakers, terminal bars and tied wiring."
            imageClassName={styles.cover}
          />
        </div>
        <div className={styles.boardCopy} data-film-copy>
          <div className={styles.captions}>
            {captions.map(({ beat, title, detail }) => (
              <div key={beat} className={styles.caption} data-film-beat={beat}>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            ))}
          </div>
          <RoomLaunchLink stop="wired-home" className={styles.secondaryAction}>
            Inspect switchboard
          </RoomLaunchLink>
        </div>
      </div>
    </section>
  );
}
