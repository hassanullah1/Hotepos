"use client";

import styles from "./LoadingScreen.module.css";

const WORD = "MELMAH".split("");
const STEP = 0.36; // seconds between bounces (matches the CSS timings)

const FONT =
  'ui-rounded, "Nunito", "Poppins", "Segoe UI", system-ui, sans-serif';

/**
 * Melmah loading screen: a jelly ball hops across the word
 * and each landing fills the letter with liquid,
 * sends out a ripple and splashes droplets.
 *
 * Size and start colors are inline so the first paint has no flash.
 *
 * @param {Object} props
 * @param {boolean} [props.fullScreen=true]  Fill the viewport, or the parent area.
 * @param {string}  [props.className=""]     Extra classes for the outer wrapper.
 */
export default function LoadingScreen({ fullScreen = true, className = "" }) {
  return (
    <div
      role="status"
      aria-label="Loading Melmah"
      className={`${styles.root} ${className}`}
      style={{
        display: "grid",
        placeItems: "center",
        width: "100%",
        position: "relative",
        isolation: "isolate",
        minHeight: fullScreen ? "100dvh" : "240px",
        overflow: "hidden",
        background: "#fff",
      }}
    >
      <div className={styles.aura} aria-hidden="true" />
      <div
        aria-hidden="true"
        style={{
          position: "relative",
          display: "flex",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: "clamp(2.2rem, 11vw, 4.5rem)",
          lineHeight: 1,
        }}
      >
        {WORD.map((letter, i) => (
          <span
            key={i}
            className={styles.cell}
            style={{ width: "1.05em", "--d": `${i * STEP}s` }}
          >
            <span className={styles.ripple} />
            <span
              className={styles.letter}
              data-char={letter}
              style={{ color: "#dcefec" }}
            >
              {letter}
            </span>
            <span className={styles.drop} style={{ "--x": "-0.45em" }} />
            <span className={styles.drop} style={{ "--x": "0.45em" }} />
          </span>
        ))}

        {/* Ball plus two trailing droplets (comet tail) */}
        {[0, 1, 2].map((n) => (
          <span
            key={n}
            className={styles.track}
            style={{
              position: "absolute",
              top: "-0.19em",
              opacity: 0,
              animationDelay: `${n * 0.045}s`,
              zIndex: 3 - n,
            }}
          >
            <span
              className={styles.ball}
              style={{ animationDelay: `${n * 0.045}s`, "--s": 1 - n * 0.3 }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
