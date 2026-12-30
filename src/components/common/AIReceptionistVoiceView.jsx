import avatarImg from "../../assets/images/ai-receptionist-avatar.jpg";
import { MIC_PERMISSION_STATES, MIC_STATES } from "../../services/microphoneService";
import { VOICE_SAMPLE_PROMPTS } from "./receptionistDemoData";
import stageStyles from "./AIReceptionistStage.module.css";

const VOICE_STATE_CONFIG = {
  [MIC_STATES.READY]: {
    label: "Ready",
    headline:
      "Tap the microphone below to grant mic access and start your Callzenza AI Receptionist voice session.",
    badgeClass: "statusReady",
    haloClass: "",
    vizClass: "vizReady",
  },
  [MIC_STATES.REQUESTING]: {
    label: "Requesting Permission",
    headline:
      "Waiting for your browser microphone permission confirmation...",
    badgeClass: "statusProcessing",
    haloClass: "avatarHaloRequesting",
    vizClass: "vizProcessing",
  },
  [MIC_STATES.LISTENING]: {
    label: "Listening",
    headline:
      "Microphone active for Callzenza AI Receptionist voice session.",
    badgeClass: "statusListening",
    haloClass: "avatarHaloListening",
    vizClass: "vizListening",
  },
  [MIC_STATES.MUTED]: {
    label: "Muted",
    headline:
      "Microphone is muted. Tap Unmute or the microphone to resume.",
    badgeClass: "statusMuted",
    haloClass: "avatarHaloMuted",
    vizClass: "vizMuted",
  },
  [MIC_STATES.ENDED]: {
    label: "Ended",
    headline:
      "Microphone tracks stopped cleanly. Returning to avatar dock...",
    badgeClass: "statusEnded",
    haloClass: "avatarHaloEnded",
    vizClass: "vizEnded",
  },
  [MIC_STATES.ERROR]: {
    label: "Error",
    headline:
      "Audio capture encountered an issue. Review the message below or switch to Text Chat.",
    badgeClass: "statusError",
    haloClass: "avatarHaloError",
    vizClass: "vizError",
  },
};

const PERMISSION_LABELS = {
  [MIC_PERMISSION_STATES.GRANTED]: { text: "Mic: Granted", cls: "permGranted" },
  [MIC_PERMISSION_STATES.DENIED]: { text: "Mic: Denied", cls: "permDenied" },
  [MIC_PERMISSION_STATES.PROMPT]: { text: "Mic: Prompt", cls: "permPrompt" },
  [MIC_PERMISSION_STATES.UNSUPPORTED]: { text: "Mic: Unsupported", cls: "permDenied" },
  [MIC_PERMISSION_STATES.UNAVAILABLE]: { text: "Mic: Unavailable", cls: "permDenied" },
  [MIC_PERMISSION_STATES.UNKNOWN]: { text: "Mic: Standby", cls: "permPrompt" },
};

export default function AIReceptionistVoiceView({
  voiceState = MIC_STATES.READY,
  micPermission = MIC_PERMISSION_STATES.UNKNOWN,
  micError = "",
  micLevel = 0,
  isMicActive = false,
  isProviderConfigured = false,
  providerStatus = null,
  onToggleMic,
  onToggleMute,
  onStopMic,
  onSwitchToTextChat,
  lastHeardPrompt,
  onLastHeardPromptChange,
  imgError,
  onImgError,
  onVoiceExchange,
  onActionSelect,
  lastBotMessage,
}) {
  const cfg = isProviderConfigured
    ? VOICE_STATE_CONFIG[voiceState] || VOICE_STATE_CONFIG[MIC_STATES.READY]
    : {
        label: "PROVIDER NOT CONFIGURED",
        headline:
          "Voice conversation unavailable until official Callzenza AI Receptionist integration is configured.",
        badgeClass: "statusMuted",
        haloClass: "",
        vizClass: "vizReady",
      };
  const permBadge =
    PERMISSION_LABELS[micPermission] || PERMISSION_LABELS[MIC_PERMISSION_STATES.UNKNOWN];

  const isListening = isProviderConfigured && voiceState === MIC_STATES.LISTENING && isMicActive;
  const isRequesting = isProviderConfigured && voiceState === MIC_STATES.REQUESTING;
  const isMuted = isProviderConfigured && voiceState === MIC_STATES.MUTED;

  const handleSampleTopic = (samplePrompt) => {
    onLastHeardPromptChange?.(samplePrompt);
    onVoiceExchange?.(samplePrompt);
  };

  const activeHeadline =
    !isProviderConfigured
      ? "Voice conversation unavailable until official Callzenza AI Receptionist integration is configured."
      : voiceState === MIC_STATES.ERROR && micError
      ? micError
      : cfg.headline;

  return (
    <div className={stageStyles.voiceCanvas} aria-label="Live Voice Concierge Interface">
      <div className={stageStyles.ambientStageGlow} aria-hidden="true" />

      <div className={stageStyles.voiceScrollArea}>
        <div className={stageStyles.voiceStatusBar}>
        <div className={stageStyles.statusCluster}>
          <span
            className={`${stageStyles.statusBadge} ${stageStyles[cfg.badgeClass]}`}
            role="status"
            aria-live="polite"
          >
            <span className={stageStyles.statusDot} aria-hidden="true" />
            <span>{cfg.label}</span>
          </span>
          <span className={`${stageStyles.permBadge} ${stageStyles[permBadge.cls]}`}>
            {permBadge.text}
          </span>
          <span
            className={`${stageStyles.permBadge} ${
              providerStatus?.connection_status === "CONNECTED"
                ? stageStyles.permGranted
                : stageStyles.permPrompt
            }`}
          >
            Callzenza AI Receptionist: {providerStatus?.connection_status || "NOT_CONFIGURED"}
          </span>
        </div>

        <span className={stageStyles.simulationNotice}>
          {isProviderConfigured
            ? "Callzenza AI Receptionist voice transport connected"
            : "PROVIDER NOT CONFIGURED · Use Text Chat"}
        </span>
      </div>

      <div className={stageStyles.conciergeFocusZone}>
        <div
          className={`${stageStyles.avatarOuterHalo} ${
            cfg.haloClass ? stageStyles[cfg.haloClass] : ""
          }`}
        >
          <div className={stageStyles.avatarPortraitFrame}>
            {!imgError ? (
              <img
                src={avatarImg}
                alt="Roamy Vibes Female AI Travel Concierge"
                className={stageStyles.avatarPortraitImg}
                onError={onImgError}
              />
            ) : (
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          </div>
        </div>

        <div className={stageStyles.avatarIdentityBlock}>
          <span className={stageStyles.avatarNameTag}>Roamy Vibes AI Concierge</span>
          <span className={stageStyles.avatarRoleSub}>✦ Personal Travel Specialist</span>
        </div>

        <div
          className={`${stageStyles.visualizerRow} ${stageStyles[cfg.vizClass]}`}
          aria-hidden="true"
        >
          {Array.from({ length: 20 }).map((_, idx) => {
            const distanceFromCenter = Math.abs(idx - 9.5);
            const centerWeight = Math.max(0.25, 1 - distanceFromCenter / 10);
            const activeHeight = isListening
              ? Math.round(7 + Math.max(0.06, micLevel) * 24 * centerWeight)
              : undefined;
            const delay = isRequesting
              ? `${idx * 0.05}s`
              : `${(distanceFromCenter * 0.07).toFixed(2)}s`;
            return (
              <span
                key={idx}
                className={stageStyles.vizBar}
                style={{
                  ...(activeHeight ? { height: `${activeHeight}px` } : {}),
                  animationDelay: delay,
                }}
              />
            );
          })}
        </div>
      </div>

      <div className={stageStyles.dialogueCard}>
        <p className={stageStyles.dialogueHeadline}>{activeHeadline}</p>

        {!isProviderConfigured && (
          <div className={stageStyles.voiceActionChipsRow}>
            <button
              type="button"
              className={stageStyles.samplePillBtn}
              onClick={onSwitchToTextChat}
            >
              Switch to Text Chat →
            </button>
          </div>
        )}

        {lastHeardPrompt && (
          <p className={stageStyles.dialogueUserEcho}>
            {`Topic shortcut: "${lastHeardPrompt}"`}
          </p>
        )}

        {lastBotMessage?.text && (
          <p className={stageStyles.dialogueAssistantReply}>
            {lastBotMessage.spokenSummary || lastBotMessage.text}
          </p>
        )}

        {lastBotMessage?.actions?.length > 0 && (
          <div className={stageStyles.voiceActionChipsRow}>
            {lastBotMessage.actions.slice(0, 3).map((action) => (
              <button
                key={`voice-act-${action.label}`}
                type="button"
                className={stageStyles.samplePillBtn}
                onClick={() => onActionSelect?.(action)}
              >
                {action.label} →
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={stageStyles.samplePromptsRow} aria-label="Text topic shortcuts">
        {VOICE_SAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            className={stageStyles.samplePillBtn}
            onClick={() => handleSampleTopic(sample)}
          >
            Topic: &ldquo;{sample}&rdquo;
          </button>
        ))}
      </div>
      </div>

      {/* Bottom Controls: Mute/Unmute · Main Mic · Stop Mic */}
      <div className={stageStyles.voiceControlDock}>
        <button
          type="button"
          className={`${stageStyles.controlPillBtn} ${
            isMuted ? stageStyles.controlActiveMuted : ""
          }`}
          onClick={onToggleMute}
          disabled={!isProviderConfigured || isRequesting}
          aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={isMuted}
        >
          {isMuted ? "Unmute" : "Mute"}
        </button>

        <button
          type="button"
          className={`${stageStyles.micMainBtn} ${
            isListening ? stageStyles.micMainListening : ""
          } ${isRequesting ? stageStyles.micMainRequesting : ""} ${
            isMuted ? stageStyles.micMainMuted : ""
          }`}
          onClick={onToggleMic}
          disabled={!isProviderConfigured || isRequesting}
          aria-label={
            !isProviderConfigured
              ? "Callzenza AI Receptionist voice provider not configured"
              : isRequesting
              ? "Requesting microphone permission"
              : isListening
              ? "Stop microphone capture"
              : "Enable microphone for Callzenza AI Receptionist voice"
          }
          aria-pressed={isListening}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
          </svg>
        </button>

        <button
          type="button"
          className={stageStyles.controlPillBtn}
          onClick={onStopMic}
          disabled={!isProviderConfigured || (!isMicActive && !isRequesting)}
          aria-label="Stop and release microphone"
        >
          Stop Mic
        </button>
      </div>
    </div>
  );
}
