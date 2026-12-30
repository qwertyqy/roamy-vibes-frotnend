import { useEffect, useRef, useState } from "react";
import stageStyles from "./AIReceptionistStage.module.css";

export default function AIReceptionistLiveConversation({
  messages = [],
  isTyping = false,
  isProviderConfigured = false,
  providerStatus = null,
  onClear,
  onActionSelect,
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const listRef = useRef(null);

  useEffect(() => {
    if (!autoScroll || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isTyping, autoScroll]);

  const connectionLabel = isProviderConfigured
    ? "Live Connected"
    : `Callzenza AI Receptionist: ${providerStatus?.connection_status || "NOT_CONFIGURED"}`;

  return (
    <section
      className={stageStyles.liveConvPanel}
      aria-label="Live Conversation Transcript"
    >
      <header className={stageStyles.liveConvHeader}>
        <div className={stageStyles.liveConvTitleWrap}>
          <span
            className={`${stageStyles.liveConvDot} ${
              isProviderConfigured ? stageStyles.liveConvDotActive : stageStyles.liveConvDotStandby
            }`}
            aria-hidden="true"
          />
          <div>
            <h3 className={stageStyles.liveConvTitle}>Live Conversation</h3>
            <span className={stageStyles.liveConvSub}>{connectionLabel}</span>
          </div>
        </div>

        <div className={stageStyles.liveConvControls}>
          <label className={stageStyles.autoScrollSwitchWrap}>
            <span className={stageStyles.autoScrollLabel}>Auto Scroll</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoScroll}
              aria-label="Auto Scroll"
              className={`${stageStyles.autoScrollTrack} ${
                autoScroll ? stageStyles.autoScrollTrackOn : ""
              }`}
              onClick={() => setAutoScroll((prev) => !prev)}
            >
              <span className={stageStyles.autoScrollKnob} aria-hidden="true" />
            </button>
          </label>

          <button
            type="button"
            className={stageStyles.liveClearBtn}
            onClick={onClear}
            aria-label="Clear live conversation"
          >
            Clear
          </button>
        </div>
      </header>

      {!isProviderConfigured && (
        <div className={stageStyles.liveProviderBanner} role="status">
          Provider status: <strong>NOT_CONFIGURED</strong>. Live Callzenza AI Receptionist audio is inactive; real local and text-fallback turns appear here in chronological order.
        </div>
      )}

      <div
        ref={listRef}
        className={stageStyles.liveConvMessages}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.length === 0 ? (
          <div className={stageStyles.liveConvEmpty}>
            No conversation messages yet. Select a topic shortcut or switch to Text Fallback to start.
          </div>
        ) : (
          messages.map((msg) => {
            const isCaller = msg.from === "user";
            return (
              <div
                key={msg.id}
                className={
                  isCaller ? stageStyles.liveMsgRowCaller : stageStyles.liveMsgRowAi
                }
              >
                <div
                  className={
                    isCaller ? stageStyles.liveBubbleCaller : stageStyles.liveBubbleAi
                  }
                >
                  <div className={stageStyles.liveMsgMeta}>
                    <span className={stageStyles.liveMsgSender}>
                      {isCaller ? "Caller" : "Roamy AI"}
                    </span>
                    {msg.timestamp && (
                      <span className={stageStyles.liveMsgTime}>{msg.timestamp}</span>
                    )}
                  </div>
                  <p className={stageStyles.liveMsgText}>{msg.text}</p>

                  {!isCaller && msg.actions?.length > 0 && (
                    <div className={stageStyles.liveMsgActions}>
                      {msg.actions.slice(0, 3).map((act) => (
                        <button
                          key={`${msg.id}-${act.label}`}
                          type="button"
                          className={stageStyles.liveActionChip}
                          onClick={() => onActionSelect?.(act)}
                        >
                          {act.label} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isTyping && (
          <div className={stageStyles.liveMsgRowAi}>
            <div className={stageStyles.liveBubbleAi}>
              <div className={stageStyles.liveMsgMeta}>
                <span className={stageStyles.liveMsgSender}>Roamy AI</span>
              </div>
              <p className={stageStyles.liveMsgText}>Preparing response...</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
