import { useState } from "react";
import standeeImg from "../../assets/images/ai-receptionist-standee.png";
import avatarImg from "../../assets/images/ai-receptionist-avatar.jpg";
import styles from "./AIReceptionistWidget.module.css";

const ENTRANCE_GREETING_TEXT =
  "Welcome to Roamy Vibes! I'm your AI Travel Assistant. How can I help you plan your next journey?";

export default function AIReceptionistEntrance({
  stage,
  onDock,
  onStartVoice,
  onOpenChat,
}) {
  const [standeeFailed, setStandeeFailed] = useState(false);

  if (stage !== "greeting" && stage !== "docking") {
    return null;
  }

  const isDocking = stage === "docking";

  return (
    <div
      className={`${styles.entranceLayer} ${
        isDocking ? styles.entranceLayerDocking : ""
      }`}
      role="dialog"
      aria-label="Roamy Vibes Virtual Travel Assistant Greeting"
    >
      <div
        className={`${styles.entranceStageGroup} ${
          isDocking ? styles.entranceStageDocking : ""
        }`}
      >
        <div className={styles.entranceSpeechCard}>
          <div className={styles.welcomeHeader}>
            <span className={styles.welcomeStatusTag}>
              <span className={styles.waveIndicator} aria-hidden="true">
                <span className={styles.waveBar} />
                <span className={styles.waveBar} />
                <span className={styles.waveBar} />
              </span>
              <span>Virtual Travel Assistant</span>
            </span>

            <button
              type="button"
              className={styles.closeBubbleBtn}
              onClick={onDock}
              aria-label="Minimize concierge greeting"
              title="Minimize to corner avatar"
            >
              ×
            </button>
          </div>

          <p className={styles.entranceSpeechText}>{ENTRANCE_GREETING_TEXT}</p>

          <div className={styles.entranceCtaRow}>
            <button
              type="button"
              className={styles.entrancePrimaryCta}
              onClick={onStartVoice}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
              </svg>
              <span>Voice Assistant</span>
            </button>

            <button
              type="button"
              className={styles.entranceSecondaryCta}
              onClick={onOpenChat}
            >
              <span>Open Chat</span>
            </button>

            <button
              type="button"
              className={styles.entranceSkipBtn}
              onClick={onDock}
            >
              Minimize
            </button>
          </div>
        </div>

        <div className={styles.entranceFigureWrap} aria-hidden="true">
          <div className={styles.entranceAuraGlow} />
          <img
            src={standeeFailed ? avatarImg : standeeImg}
            alt="Roamy Vibes AI Female Travel Concierge"
            className={`${styles.entranceFigureImg} ${
              standeeFailed ? styles.entranceFigureFallback : ""
            }`}
            onError={() => setStandeeFailed(true)}
          />
        </div>
      </div>
    </div>
  );
}
