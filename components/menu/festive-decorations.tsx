import type { CSSProperties } from "react";
import { Snowflake } from "lucide-react";
import styles from "./festive-decorations.module.css";

// Valores estables para que la presentación sea igual en servidor y cliente.
const flakes = Array.from({ length: 24 }, (_, index) => ({
  left: `${(index * 47 + 7) % 100}%`,
  size: 11 + ((index * 7) % 13),
  delay: `-${(index * 1.7) % 18}s`,
  duration: `${15 + ((index * 3) % 10)}s`,
}));

export function FestiveSnow() {
  return (
    <div className={styles.snow} aria-hidden="true" data-testid="festive-snow">
      {flakes.map((flake, index) => (
        <span
          key={index}
          className={styles.flake}
          style={
            {
              left: flake.left,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            } as CSSProperties
          }
        >
          <Snowflake size={flake.size} strokeWidth={1.5} />
        </span>
      ))}
    </div>
  );
}

export function FestiveDecorations() {
  return <div className={styles.garland} aria-hidden="true" />;
}
