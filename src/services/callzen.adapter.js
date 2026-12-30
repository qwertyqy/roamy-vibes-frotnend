/**
 * Separated Callzen integration adapter placeholder for future phases (Phase 4+).
 * Phase 3B keeps Callzen disconnected with zero external webhooks or voice API calls.
 */

export const CALLZEN_ADAPTER_STATUS = "AWAITING_PROVIDER_DOCS";

export async function fetchProviderIntegrationStatus() {
  try {
    const svc = await import("./aiReceptionistAdmin.service.js");
    return await svc.getPublicAIReceptionistStatus();
  } catch {
    return {
      provider: "callzen",
      enabled: false,
      integration_ready: false,
      connection_status: "NOT_CONFIGURED",
      voice_protocol: "unconfigured",
    };
  }
}

const inFlightTurnIds = new Set();

export async function initializeBackendConciergeSession(channel = "web", metadata = {}) {
  try {
    const svc = await import("./aiReceptionistAdmin.service.js");
    return await svc.createAIReceptionistSession({ channel, metadata });
  } catch {
    return {
      session_token: null,
      provider: "callzen",
      status: "LOCAL_FOUNDATION",
      provider_ready: false,
    };
  }
}

export async function endBackendConciergeSession(sessionToken) {
  if (!sessionToken) return { status: "CLOSED", skipped: true };
  try {
    const svc = await import("./aiReceptionistAdmin.service.js");
    return await svc.endAIReceptionistSession(sessionToken);
  } catch {
    return { session_token: sessionToken, status: "CLOSED_LOCAL" };
  }
}

export async function dispatchTurnThroughBackendIfConfigured({
  sessionToken = null,
  userInput = "",
  channel = "web",
  turnId = null,
  contextSummary = {},
} = {}) {
  const effectiveTurnId = turnId || `turn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  if (inFlightTurnIds.has(effectiveTurnId)) {
    return {
      ok: true,
      duplicate: true,
      sessionToken,
      routedToProvider: false,
      fallbackToLocal: true,
      providerStatus: "DUPLICATE_IN_FLIGHT",
    };
  }

  inFlightTurnIds.add(effectiveTurnId);
  try {
    const svc = await import("./aiReceptionistAdmin.service.js");
    let activeToken = sessionToken;
    if (!activeToken) {
      const created = await svc.createAIReceptionistSession({
        channel,
        metadata: contextSummary,
      });
      activeToken = created?.session_token || null;
    }

    if (!activeToken) {
      return {
        ok: false,
        duplicate: false,
        sessionToken: null,
        routedToProvider: false,
        fallbackToLocal: true,
        providerStatus: "UNAVAILABLE",
      };
    }

    try {
      const res = await svc.dispatchAIReceptionistTurn(activeToken, {
        user_message: String(userInput || "").slice(0, 2000),
        channel,
        turn_id: effectiveTurnId,
        context_summary: contextSummary,
      });
      return {
        ok: Boolean(res?.ok),
        duplicate: Boolean(res?.duplicate),
        sessionToken: res?.session_token || activeToken,
        sessionStatus: res?.session_status || "ACTIVE_LOCAL",
        routedToProvider: Boolean(res?.routed_to_provider),
        fallbackToLocal: res?.fallback_to_local !== false,
        providerStatus: res?.provider_status || "NOT_CONFIGURED",
        providerMessage: res?.provider_message || null,
        providerReply: res?.provider_reply || null,
      };
    } catch (err) {
      // If session expired/closed cleanly, initialize a fresh session once and retry turn dispatch
      if (err?.response?.status === 404 || err?.response?.status === 409) {
        const recreated = await svc.createAIReceptionistSession({
          channel,
          metadata: contextSummary,
        });
        const newToken = recreated?.session_token || null;
        if (newToken) {
          const retryRes = await svc.dispatchAIReceptionistTurn(newToken, {
            user_message: String(userInput || "").slice(0, 2000),
            channel,
            turn_id: effectiveTurnId,
            context_summary: contextSummary,
          });
          return {
            ok: Boolean(retryRes?.ok),
            duplicate: Boolean(retryRes?.duplicate),
            sessionToken: retryRes?.session_token || newToken,
            sessionStatus: retryRes?.session_status || "ACTIVE_LOCAL",
            routedToProvider: Boolean(retryRes?.routed_to_provider),
            fallbackToLocal: retryRes?.fallback_to_local !== false,
            providerStatus: retryRes?.provider_status || "NOT_CONFIGURED",
            providerMessage: retryRes?.provider_message || null,
            providerReply: retryRes?.provider_reply || null,
          };
        }
      }
      return {
        ok: false,
        duplicate: false,
        sessionToken: activeToken,
        routedToProvider: false,
        fallbackToLocal: true,
        providerStatus: "UNAVAILABLE",
      };
    }
  } catch {
    return {
      ok: false,
      duplicate: false,
      sessionToken,
      routedToProvider: false,
      fallbackToLocal: true,
      providerStatus: "UNAVAILABLE",
    };
  } finally {
    inFlightTurnIds.delete(effectiveTurnId);
  }
}

export function buildCallzenTurnPayload(conversationOutput, userInput = "") {
  const ctx = conversationOutput?.updatedTripContext || conversationOutput || {};
  return {
    connected: false,
    mode: CALLZEN_ADAPTER_STATUS,
    payload: {
      input: userInput,
      responseText: conversationOutput?.responseText || "",
      spokenSummary: conversationOutput?.spokenSummary || conversationOutput?.responseText || "",
      detectedIntent: conversationOutput?.detectedIntent || ctx?.lastIntent || null,
      extractedEntities: conversationOutput?.extractedEntities || {},
      currentStage: conversationOutput?.currentStage ?? ctx?.stage ?? null,
      nextQuestion: conversationOutput?.nextQuestion || null,
      completionStatus: conversationOutput?.completionStatus || "in_progress",
      humanHandoffRequired: Boolean(conversationOutput?.humanHandoffRequired),
      recommendationStatus: conversationOutput?.recommendationStatus || null,
      budgetCompatibility: conversationOutput?.budgetCompatibility || null,
      catalogRetrievalRequirement: conversationOutput?.catalogRetrievalRequirement || null,
      bookingWorkflowStage: conversationOutput?.bookingWorkflowStage ?? ctx?.bookingWorkflowStage ?? null,
      selectedPackageId: ctx?.selectedPackageId ?? null,
      selectedPackageSlug: ctx?.selectedPackageSlug ?? null,
      selectedDepartureId: ctx?.selectedDepartureId ?? null,
      submissionType: conversationOutput?.submissionType ?? ctx?.submissionType ?? null,
      submissionStatus: conversationOutput?.submissionStatus || "idle",
      enquiryReference: conversationOutput?.enquiryReference ?? ctx?.enquiryReference ?? null,
      bookingReference: conversationOutput?.bookingReference ?? ctx?.bookingReference ?? null,
      customerConfirmationRequired: Boolean(conversationOutput?.customerConfirmationRequired),
      context: {
        tripType: ctx?.tripType || null,
        destinationPreference: ctx?.destinationPreference || null,
        preferredDestination: ctx?.preferredDestination || null,
        travelDates: ctx?.travelDates || null,
        tripDuration: ctx?.tripDuration || null,
        durationDays: ctx?.durationDays ?? null,
        adultsCount: ctx?.adultsCount ?? null,
        childrenCount: ctx?.childrenCount ?? null,
        travellersCount: ctx?.travellersCount ?? null,
        travelGroup: ctx?.travelGroup || null,
        travelBudget: ctx?.travelBudget || null,
        budgetPaise: ctx?.budgetPaise ?? null,
        preferredExperiences: ctx?.preferredExperiences || [],
        customerRequirements: ctx?.customerRequirements || "",
        stage: ctx?.stage || null,
      },
    },
  };
}

export async function sendCallzenDemoTurn() {
  return {
    connected: false,
    mode: CALLZEN_ADAPTER_STATUS,
  };
}
