import Cells from './Cells';
import styles from './liquid.module.css';

/** Slow, softly drifting colour fields behind the glass. Pure CSS so it costs almost nothing. */
export default function LiquidBackground({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <div className={`${styles.wrap} ${tone === 'dark' ? styles.dark : styles.light}`} aria-hidden>
      <div className={`${styles.blob} ${styles.b1}`} />
      <div className={`${styles.blob} ${styles.b2}`} />
      <div className={`${styles.blob} ${styles.b3}`} />
      <div className={`${styles.blob} ${styles.b4}`} />
      <div className={`${styles.blob} ${styles.b5}`} />
      <Cells tone={tone} count={tone === 'dark' ? 10 : 14} size={tone === 'dark' ? 1 : 0.82} seed={tone === 'dark' ? 4 : 2} />
      <div className={styles.grain} />
    </div>
  );
}
