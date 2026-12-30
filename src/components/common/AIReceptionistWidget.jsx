import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import avatarImg from "../../assets/images/ai-receptionist-avatar.jpg";
import { WHATSAPP_NUMBER } from "../../config/api";
import useAuth from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";
import { formatINR } from "../../utils/formatter";
import {
  completeInterestsSelection,
  createInitialTripContext,
} from "../../services/travelAssistantEngine";
import { loadBookingResumeFromSession } from "../../services/bookingWorkflowEngine";
import {
  dispatchTurnThroughBackendIfConfigured,
  endBackendConciergeSession,
  fetchProviderIntegrationStatus,
} from "../../services/callzen.adapter";
import {
  MIC_PERMISSION_STATES,
  MIC_STATES,
  checkAudioInputDeviceAvailable,
  classifyMicrophoneError,
  createAudioLevelMonitor,
  hasLiveAudioTrack,
  isMicrophoneApiSupported,
  queryMicrophonePermissionState,
  setMediaStreamMuted,
  stopMediaStreamTracks,
} from "../../services/microphoneService";
import {
  DESTINATION_FALLBACK_IMAGE,
  PACKAGE_FALLBACK_IMAGE,
  resolveImageUrl,
  whatsappLink,
} from "../../utils/helper";
import AIReceptionistEntrance from "./AIReceptionistEntrance";
import AIReceptionistLiveConversation from "./AIReceptionistLiveConversation";
import AIReceptionistVoiceView from "./AIReceptionistVoiceView";
import {
  QUICK_SUGGESTIONS,
  WELCOME_BUBBLE_GREETING,
  createInitialMessages,
  formatMessageTime,
  getPageGuidance,
  resolveAssistantConversationTurn,
  runSmartRecommendations,
} from "./receptionistDemoData";
import styles from "./AIReceptionistWidget.module.css";
import stageStyles from "./AIReceptionistStage.module.css";

const WELCOME_SEEN_STORAGE_PREFIX = "rv_ai_receptionist_welcome_seen";

function getWelcomeSeenKey(user) {
  if (!user?.role) return `${WELCOME_SEEN_STORAGE_PREFIX}:guest`;
  return `${WELCOME_SEEN_STORAGE_PREFIX}:${user.role}:${user.id ?? "anon"}`;
}

function isAuthPath(pathname) {
  return (
    pathname === "/login" ||
    pathname === "/admin/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/forgot-password/")
  );
}

function isAdminDashboardPath(pathname) {
  return (pathname === "/admin" || pathname.startsWith("/admin/")) && pathname !== "/admin/login";
}

function isCustomerFacingPath(pathname) {
  if (pathname === "/" || pathname === "/home") return true;
  if (pathname === "/destinations" || pathname.startsWith("/destinations/")) return true;
  if (pathname === "/packages" || pathname.startsWith("/packages/")) return true;
  if (pathname === "/group-tours" || pathname.startsWith("/group-tours/")) return true;
  if (
    pathname === "/wishlist" ||
    pathname === "/about" ||
    pathname === "/company" ||
    pathname === "/contact" ||
    pathname === "/portal"
  ) {
    return true;
  }
  return false;
}

const VOICE_STATUS_LABELS = {
  ready: "Ready to Talk",
  requesting: "Requesting Permission",
  listening: "Listening",
  muted: "Muted",
  ended: "Ended",
  error: "Error",
};

function scrollTargetIntoView(sectionId) {
  if (!sectionId || typeof document === "undefined") return;
  const el = document.getElementById(sectionId);
  if (!el) return;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
}

export default function AIReceptionistWidget() {
  const { isStaff, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState("voice");
  const [mobileVoiceTab, setMobileVoiceTab] = useState("voice");
  const [voiceState, setVoiceState] = useState(MIC_STATES.READY);
  const [micPermission, setMicPermission] = useState(MIC_PERMISSION_STATES.UNKNOWN);
  const [micError, setMicError] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [isMicActive, setIsMicActive] = useState(false);
  const [providerStatus, setProviderStatus] = useState({
    provider: "callzen",
    enabled: false,
    integration_ready: false,
    connection_status: "NOT_CONFIGURED",
  });
  const isCallzenVoiceConfigured = Boolean(
    providerStatus?.enabled &&
      providerStatus?.integration_ready &&
      providerStatus?.connection_status === "CONNECTED"
  );
  const [lastHeardPrompt, setLastHeardPrompt] = useState("");
  const [imgError, setImgError] = useState(false);
  const [avatarLanded, setAvatarLanded] = useState(false);
  const [showGuestLoginPrompt, setShowGuestLoginPrompt] = useState(false);

  const isCustomerPath = isCustomerFacingPath(location.pathname);
  const isAdminPath = isAdminDashboardPath(location.pathname);
  const isOnAuthRoute = isAuthPath(location.pathname);

  const isAuthenticatedCustomer = Boolean(isAuthenticated && !isStaff);
  const isSuperAdmin = Boolean(isAuthenticated && user?.role === ROLES.SUPER_ADMIN);
  const isSuperAdminOnAdmin = Boolean(isSuperAdmin && isAdminPath);
  const isSuperAdminOnWebsite = Boolean(isSuperAdmin && isCustomerPath);
  const isAuthenticatedAssistant = Boolean(
    (isAuthenticatedCustomer && isCustomerPath) || isSuperAdminOnAdmin || isSuperAdminOnWebsite
  );
  const canShowEntrance = Boolean(
    ((isAuthenticatedCustomer && isCustomerPath) || isSuperAdminOnWebsite) &&
      location.pathname !== "/"
  );
  const welcomeSeenKey = getWelcomeSeenKey(user);
  const sessionIdentityKey = isAuthenticated ? `${user?.role || "USER"}:${user?.id ?? "anon"}` : "GUEST";

  const [entranceStage, setEntranceStage] = useState(() => {
    if (!canShowEntrance) return "done";
    try {
      const seen = window.sessionStorage.getItem(welcomeSeenKey) === "1";
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seen || reduced) return "done";
      return "greeting";
    } catch {
      return "done";
    }
  });

  const [showWelcome, setShowWelcome] = useState(() => {
    if (!canShowEntrance) return false;
    try {
      const seen = window.sessionStorage.getItem(welcomeSeenKey) === "1";
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return !seen && reduced;
    } catch {
      return false;
    }
  });

  const [hasUnreadNotification, setHasUnreadNotification] = useState(() => {
    if (!canShowEntrance) return false;
    try {
      return window.sessionStorage.getItem(welcomeSeenKey) !== "1";
    } catch {
      return true;
    }
  });

  const [text, setText] = useState("");
  const [inputError, setInputError] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [tripContext, setTripContext] = useState(() => createInitialTripContext());
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [msgs, setMsgs] = useState(() =>
    createInitialMessages({ whatsappNumber: WHATSAPP_NUMBER, isAuthenticated })
  );

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const dockTimersRef = useRef([]);
  const dockCompleteTimerRef = useRef(null);
  const endTimerRef = useRef(null);
  const initialPathnameRef = useRef(location.pathname);
  const resumedAfterLoginRef = useRef(false);
  const micStreamRef = useRef(null);
  const micRequestPromiseRef = useRef(null);
  const stopLevelMonitorRef = useRef(null);
  const deviceChangeHandlerRef = useRef(null);
  const micMountedRef = useRef(true);
  const micRequestGenRef = useRef(0);
  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const shouldRender =
    !isOnAuthRoute &&
    ((isCustomerPath && (!isStaff || isSuperAdmin)) || (isAdminPath && isSuperAdmin));
  const shouldRenderRef = useRef(shouldRender);
  shouldRenderRef.current = shouldRender;
  const backendSessionTokenRef = useRef(null);
  const voiceExchangeBusyRef = useRef(false);
  const prevSessionIdentityRef = useRef(sessionIdentityKey);
  const prevAuthAssistantRef = useRef(isAuthenticatedAssistant);
  const welcomeTriggeredForSessionRef = useRef(false);

  const currentGuidance = getPageGuidance(location.pathname, isAuthenticated);

  const detachMicDeviceListener = () => {
    if (
      deviceChangeHandlerRef.current &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.removeEventListener
    ) {
      navigator.mediaDevices.removeEventListener("devicechange", deviceChangeHandlerRef.current);
    }
    deviceChangeHandlerRef.current = null;
  };

  const releaseMicrophoneSession = ({ nextState = MIC_STATES.READY, keepError = false } = {}) => {
    // Invalidate any in-flight getUserMedia request so late resolutions stop immediately
    micRequestGenRef.current += 1;
    micRequestPromiseRef.current = null;
    if (stopLevelMonitorRef.current) {
      stopLevelMonitorRef.current();
      stopLevelMonitorRef.current = null;
    }
    setMicLevel(0);
    detachMicDeviceListener();
    if (micStreamRef.current) {
      stopMediaStreamTracks(micStreamRef.current);
      micStreamRef.current = null;
    }
    setIsMicActive(false);
    voiceStateRef.current = nextState;
    setVoiceState(nextState);
    if (!keepError) {
      setMicError("");
    }
  };

  const startOrResumeMicrophone = async () => {
    if (!isCallzenVoiceConfigured) {
      releaseMicrophoneSession({ nextState: MIC_STATES.READY });
      return;
    }
    if (micStreamRef.current && hasLiveAudioTrack(micStreamRef.current)) {
      setMediaStreamMuted(micStreamRef.current, false);
      setIsMicActive(true);
      setMicError("");
      voiceStateRef.current = MIC_STATES.LISTENING;
      setVoiceState(MIC_STATES.LISTENING);
      return;
    }

    if (
      micRequestPromiseRef.current &&
      micRequestPromiseRef.current.gen === micRequestGenRef.current
    ) {
      return;
    }

    if (!isMicrophoneApiSupported()) {
      setMicPermission(MIC_PERMISSION_STATES.UNSUPPORTED);
      setMicError(
        "This browser or context does not support real-time microphone capture. Use HTTPS or localhost in a modern browser, or switch to Text Fallback."
      );
      setVoiceState(MIC_STATES.ERROR);
      return;
    }

    micRequestGenRef.current += 1;
    const myGen = micRequestGenRef.current;

    const isRequestStillValid = () =>
      Boolean(
        micMountedRef.current &&
          shouldRenderRef.current &&
          isOpenRef.current &&
          modeRef.current === "voice" &&
          micRequestGenRef.current === myGen &&
          voiceStateRef.current !== MIC_STATES.ENDED
      );

    setMicError("");
    voiceStateRef.current = MIC_STATES.REQUESTING;
    setVoiceState(MIC_STATES.REQUESTING);

    const requestPromise = (async () => {
      try {
        const hasDevice = await checkAudioInputDeviceAvailable();
        if (!isRequestStillValid()) {
          return;
        }
        if (!hasDevice) {
          setMicPermission(MIC_PERMISSION_STATES.UNAVAILABLE);
          setMicError(
            "No microphone input device was detected. Connect a microphone and tap again to retry."
          );
          setVoiceState(MIC_STATES.ERROR);
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        // Clean up immediately if request was invalidated, widget unmounted/minimized/ended, or switched to Text Fallback
        if (!isRequestStillValid()) {
          stopMediaStreamTracks(stream);
          return;
        }

        // Prevent accidental parallel streams if one somehow exists
        if (micStreamRef.current && micStreamRef.current !== stream) {
          stopMediaStreamTracks(micStreamRef.current);
        }

        micStreamRef.current = stream;
        setMicPermission(MIC_PERMISSION_STATES.GRANTED);
        setIsMicActive(true);
        setMicError("");
        voiceStateRef.current = MIC_STATES.LISTENING;
        setVoiceState(MIC_STATES.LISTENING);

        stopLevelMonitorRef.current?.();
        stopLevelMonitorRef.current = createAudioLevelMonitor(stream, (lvl) => {
          setMicLevel(lvl);
        });

        const handleTrackUnexpectedStop = () => {
          if (!micMountedRef.current || micStreamRef.current !== stream) return;
          setMicError(
            "Microphone stream ended or device was disconnected. Reconnect your microphone and tap to retry."
          );
          releaseMicrophoneSession({ nextState: MIC_STATES.ERROR, keepError: true });
        };

        for (const track of stream.getAudioTracks()) {
          track.onended = handleTrackUnexpectedStop;
        }

        detachMicDeviceListener();
        if (navigator.mediaDevices?.addEventListener) {
          const onDeviceChange = async () => {
            if (!micStreamRef.current || micStreamRef.current !== stream) return;
            const live = hasLiveAudioTrack(micStreamRef.current);
            const stillHasAudio = await checkAudioInputDeviceAvailable();
            if (!live || !stillHasAudio) {
              handleTrackUnexpectedStop();
            }
          };
          deviceChangeHandlerRef.current = onDeviceChange;
          navigator.mediaDevices.addEventListener("devicechange", onDeviceChange);
        }
      } catch (err) {
        if (!micMountedRef.current || micRequestGenRef.current !== myGen) {
          return;
        }
        const classified = classifyMicrophoneError(err);
        setMicPermission(classified.permissionState);
        setMicError(classified.message);
        releaseMicrophoneSession({ nextState: MIC_STATES.ERROR, keepError: true });
      } finally {
        if (micRequestPromiseRef.current?.gen === myGen) {
          micRequestPromiseRef.current = null;
        }
      }
    })();

    micRequestPromiseRef.current = { gen: myGen, promise: requestPromise };
    await requestPromise;
  };

  const handleToggleMicrophone = () => {
    if (!isCallzenVoiceConfigured) return;
    if (voiceState === MIC_STATES.REQUESTING) return;
    if (micStreamRef.current && hasLiveAudioTrack(micStreamRef.current)) {
      if (voiceState === MIC_STATES.MUTED) {
        setMediaStreamMuted(micStreamRef.current, false);
        setMicError("");
        setVoiceState(MIC_STATES.LISTENING);
      } else {
        releaseMicrophoneSession({ nextState: MIC_STATES.READY });
      }
      return;
    }
    startOrResumeMicrophone();
  };

  const handleToggleMicMute = () => {
    if (!isCallzenVoiceConfigured) return;
    if (voiceState === MIC_STATES.REQUESTING) return;
    if (micStreamRef.current && hasLiveAudioTrack(micStreamRef.current)) {
      const nextMuted = voiceState !== MIC_STATES.MUTED;
      setMediaStreamMuted(micStreamRef.current, nextMuted);
      if (nextMuted) {
        setMicLevel(0);
        setVoiceState(MIC_STATES.MUTED);
      } else {
        setVoiceState(MIC_STATES.LISTENING);
      }
      return;
    }
    setVoiceState(voiceState === MIC_STATES.MUTED ? MIC_STATES.READY : MIC_STATES.MUTED);
  };

  // Resume saved booking flow seamlessly after customer logs in
  useEffect(() => {
    if (!shouldRender || !isAuthenticated || !user || resumedAfterLoginRef.current) {
      return;
    }
    const saved = loadBookingResumeFromSession();
    if (!saved || !saved.pendingResumeAfterLogin || !saved.selectedPackageId) {
      return;
    }
    resumedAfterLoginRef.current = true;
    const restoredCtx = {
      ...createInitialTripContext(),
      ...saved,
      pendingResumeAfterLogin: false,
    };
    setTripContext(restoredCtx);
    setEntranceStage("done");
    setShowWelcome(false);
    setHasUnreadNotification(false);
    setMode("chat");
    setIsOpen(true);
    setIsTyping(true);
    resolveAssistantConversationTurn("__resume_booking_after_login__", {
      pathname: location.pathname,
      isAuthenticated: true,
      user,
      whatsappNumber: WHATSAPP_NUMBER,
      tripContext: restoredCtx,
    })
      .then((outcome) => {
        applyTurnOutcome(outcome.nextContext, outcome.reply, location.pathname);
      })
      .finally(() => {
        setIsTyping(false);
      });
  }, [shouldRender, isAuthenticated, user, location.pathname]);

  const markWelcomeSeen = () => {
    try {
      window.sessionStorage.setItem(welcomeSeenKey, "1");
    } catch {
      // ignore sessionStorage restrictions
    }
  };

  useEffect(() => {
    const prevIdentity = prevSessionIdentityRef.current;
    const wasAuthAssistant = prevAuthAssistantRef.current;
    prevSessionIdentityRef.current = sessionIdentityKey;
    prevAuthAssistantRef.current = isAuthenticatedAssistant;

    const sessionChanged = prevIdentity !== sessionIdentityKey;
    const loggedOutOrRevoked = wasAuthAssistant && !isAuthenticated;

    if (sessionChanged || loggedOutOrRevoked) {
      welcomeTriggeredForSessionRef.current = false;
      if (loggedOutOrRevoked && prevIdentity !== "GUEST") {
        try {
          window.sessionStorage.removeItem(`${WELCOME_SEEN_STORAGE_PREFIX}:${prevIdentity}`);
        } catch {
          // ignore sessionStorage restrictions
        }
      }
      backendSessionTokenRef.current = null;
      releaseMicrophoneSession({ nextState: MIC_STATES.READY });
      clearDockTimers();
      clearDockCompleteTimer();
      isOpenRef.current = false;
      setIsOpen(false);
      setShowGuestLoginPrompt(false);
      setEntranceStage("done");
      setShowWelcome(false);
      setHasUnreadNotification(false);
      setAvatarLanded(false);
      setIsTyping(false);
      setInputError("");
      setSelectedInterests([]);
      setLastHeardPrompt("");
      setTripContext(createInitialTripContext());
      setMsgs(createInitialMessages({ whatsappNumber: WHATSAPP_NUMBER, isAuthenticated }));
      resumedAfterLoginRef.current = false;
    }

    if (!canShowEntrance) {
      clearDockTimers();
      clearDockCompleteTimer();
      setEntranceStage("done");
      setShowWelcome(false);
      return;
    }

    setShowGuestLoginPrompt(false);
    if (!shouldRender) return;

    let seen = false;
    let reduced = false;
    try {
      seen = window.sessionStorage.getItem(welcomeSeenKey) === "1";
      reduced =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      seen = false;
    }

    if (!seen && !welcomeTriggeredForSessionRef.current) {
      welcomeTriggeredForSessionRef.current = true;
      initialPathnameRef.current = location.pathname;
      setHasUnreadNotification(true);
      if (reduced) {
        setEntranceStage("done");
        setShowWelcome(true);
      } else {
        setEntranceStage("greeting");
        setShowWelcome(false);
      }
    }
  }, [isAuthenticated, isAuthenticatedAssistant, canShowEntrance, sessionIdentityKey, welcomeSeenKey, shouldRender, location.pathname]);

  const clearDockTimers = () => {
    dockTimersRef.current.forEach((id) => window.clearTimeout(id));
    dockTimersRef.current = [];
  };

  const clearDockCompleteTimer = () => {
    if (dockCompleteTimerRef.current) {
      window.clearTimeout(dockCompleteTimerRef.current);
      dockCompleteTimerRef.current = null;
    }
  };

  const triggerDockTransformation = (targetOpenMode = null) => {
    clearDockTimers();
    clearDockCompleteTimer();
    markWelcomeSeen();
    setShowWelcome(false);

    if (targetOpenMode) {
      setEntranceStage("done");
      setHasUnreadNotification(false);
      setMode(targetOpenMode);
      setIsOpen(true);
      return;
    }

    setEntranceStage((prev) => (prev === "done" ? "done" : "docking"));
    dockCompleteTimerRef.current = window.setTimeout(() => {
      dockCompleteTimerRef.current = null;
      setEntranceStage("done");
      setAvatarLanded(true);
    }, 600);
  };

  useEffect(() => {
    if (!shouldRender) {
      clearDockTimers();
      clearDockCompleteTimer();
      return undefined;
    }

    if (entranceStage === "greeting") {
      if (location.pathname !== initialPathnameRef.current) {
        triggerDockTransformation(null);
        return undefined;
      }

      const seenMarkTimer = window.setTimeout(() => {
        markWelcomeSeen();
      }, 1200);
      const autoDockTimer = window.setTimeout(() => {
        triggerDockTransformation(null);
      }, 5800);
      dockTimersRef.current.push(seenMarkTimer, autoDockTimer);

      const handleEscape = (evt) => {
        if (evt.key === "Escape") {
          triggerDockTransformation(null);
        }
      };
      window.addEventListener("keydown", handleEscape);
      return () => {
        window.removeEventListener("keydown", handleEscape);
        clearDockTimers();
      };
    }

    if (showWelcome) {
      if (location.pathname !== initialPathnameRef.current) {
        markWelcomeSeen();
        setShowWelcome(false);
        return undefined;
      }
      const timer = window.setTimeout(() => {
        markWelcomeSeen();
      }, 1200);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [location.pathname, shouldRender, entranceStage, showWelcome]);

  // Passive permission status observer + real backend Callzen readiness check (never auto-requests capture)
  useEffect(() => {
    if (!isOpen || !shouldRender) return undefined;
    let active = true;
    let permObj = null;

    fetchProviderIntegrationStatus().then((st) => {
      if (active && st) setProviderStatus(st);
    });

    queryMicrophonePermissionState().then((perm) => {
      if (active) setMicPermission(perm);
    });

    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" })
        .then((status) => {
          if (!active || !status) return;
          permObj = status;
          status.onchange = () => {
            if (!active) return;
            const st = status.state;
            if (st === "denied") {
              setMicPermission(MIC_PERMISSION_STATES.DENIED);
              if (micStreamRef.current) {
                setMicError("Microphone permission was revoked in browser settings.");
                releaseMicrophoneSession({ nextState: MIC_STATES.ERROR, keepError: true });
              }
            } else if (st === "granted") {
              setMicPermission(MIC_PERMISSION_STATES.GRANTED);
            } else if (st === "prompt") {
              setMicPermission(MIC_PERMISSION_STATES.PROMPT);
            }
          };
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (permObj) permObj.onchange = null;
    };
  }, [isOpen, shouldRender]);

  // Release mic and invalidate pending permission requests when leaving customer routes
  useEffect(() => {
    if (!shouldRender && (micStreamRef.current || micRequestPromiseRef.current)) {
      releaseMicrophoneSession({ nextState: MIC_STATES.READY });
    }
  }, [shouldRender]);

  useEffect(() => {
    micMountedRef.current = true;
    return () => {
      micMountedRef.current = false;
      releaseMicrophoneSession({ nextState: MIC_STATES.READY });
      clearDockTimers();
      clearDockCompleteTimer();
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
      if (endTimerRef.current) {
        window.clearTimeout(endTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen && mode === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [msgs, isTyping, isOpen, mode]);

  // Prevent background page scroll while dedicated Live Voice stage is open
  useEffect(() => {
    if (!isOpen || !shouldRender) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) {
    return null;
  }

  const dismissWelcome = () => {
    markWelcomeSeen();
    setShowWelcome(false);
  };

  const openAssistant = (targetMode = null) => {
    if (!isAuthenticatedAssistant) {
      setShowGuestLoginPrompt(true);
      return;
    }
    clearDockTimers();
    markWelcomeSeen();
    setEntranceStage("done");
    setShowWelcome(false);
    setShowGuestLoginPrompt(false);
    setHasUnreadNotification(false);
    if (targetMode) {
      modeRef.current = targetMode;
      setMode(targetMode);
    }
    isOpenRef.current = true;
    setIsOpen(true);
  };

  const minimizeStage = () => {
    isOpenRef.current = false;
    releaseMicrophoneSession({ nextState: MIC_STATES.READY });
    setIsOpen(false);
    setInputError("");
  };

  const endConversationAndReturn = () => {
    const prevSession = backendSessionTokenRef.current;
    backendSessionTokenRef.current = null;
    if (prevSession) {
      endBackendConciergeSession(prevSession);
    }
    releaseMicrophoneSession({ nextState: MIC_STATES.READY });
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (endTimerRef.current) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
    setIsTyping(false);
    setInputError("");
    setSelectedInterests([]);
    setLastHeardPrompt("");
    setMicError("");
    setMode("voice");
    setTripContext(createInitialTripContext());
    setLastHeardPrompt("");
    setMsgs(createInitialMessages({ whatsappNumber: WHATSAPP_NUMBER, isAuthenticated }));
    setIsOpen(false);
  };

  const triggerEndConversation = () => {
    releaseMicrophoneSession({ nextState: MIC_STATES.ENDED });
    if (mode !== "voice") {
      endConversationAndReturn();
      return;
    }
    if (endTimerRef.current) {
      window.clearTimeout(endTimerRef.current);
    }
    setVoiceState(MIC_STATES.ENDED);
    endTimerRef.current = window.setTimeout(() => {
      endConversationAndReturn();
    }, 520);
  };

  const toggleFromAvatar = () => {
    if (!isAuthenticatedAssistant) {
      setShowGuestLoginPrompt((prev) => !prev);
      return;
    }
    if (isOpen) {
      minimizeStage();
      return;
    }
    // Restores preserved mode/conversation (defaults to dedicated voice-first stage)
    openAssistant();
  };

  const handleGuestLoginRedirect = () => {
    setShowGuestLoginPrompt(false);
    const returnTo =
      location.pathname === "/"
        ? "/home"
        : `${location.pathname}${location.search || ""}`;
    navigate("/login", { state: { from: returnTo } });
  };

  const handleActionSelect = (action, minimizeAfterRoute = false) => {
    if (!action) return;
    if (action.prompt) {
      submitChatPrompt(action.prompt);
      return;
    }
    if (action.to) {
      const targetBasePath = action.to.split("?")[0];
      const currentFullPath = `${location.pathname}${location.search}`;
      if (currentFullPath !== action.to && (location.pathname !== targetBasePath || action.to.includes("?"))) {
        navigate(
          action.to,
          action.loginFrom ? { state: { from: action.loginFrom } } : undefined
        );
        if (minimizeAfterRoute || action.to === "/login") {
          setIsOpen(false);
        }
      }
    }
    if (action.sectionId) {
      if (minimizeAfterRoute) {
        setIsOpen(false);
      }
      window.setTimeout(() => scrollTargetIntoView(action.sectionId), 160);
    }
  };

  const handleClearConversation = () => {
    const prevSession = backendSessionTokenRef.current;
    backendSessionTokenRef.current = null;
    if (prevSession) {
      endBackendConciergeSession(prevSession);
    }
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTyping(false);
    setInputError("");
    setSelectedInterests([]);
    setTripContext(createInitialTripContext());
    setLastHeardPrompt("");
    setMsgs(createInitialMessages({ whatsappNumber: WHATSAPP_NUMBER, isAuthenticated }));
  };

  const applyTurnOutcome = (nextContext, reply, activePath) => {
    setTripContext(nextContext);
    if (nextContext.stage !== "experiences") {
      setSelectedInterests(nextContext.preferredExperiences || []);
    }
    setMsgs((prev) => [...prev, reply]);

    if (reply.navigateTo?.path && reply.navigateTo.path !== activePath) {
      navigate(reply.navigateTo.path);
      if (reply.navigateTo.sectionId) {
        window.setTimeout(() => scrollTargetIntoView(reply.navigateTo.sectionId), 180);
      }
    } else if (reply.navigateTo?.sectionId) {
      scrollTargetIntoView(reply.navigateTo.sectionId);
    }
  };

  const submitChatPrompt = (rawPrompt, displayLabel = null) => {
    const cleaned = rawPrompt.trim();
    if (!cleaned || isTyping) {
      if (!cleaned) {
        setInputError("Please enter a travel question or choose an option below.");
      }
      return;
    }

    setInputError("");
    const userMsg = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: "user",
      text: displayLabel || cleaned,
      timestamp: formatMessageTime(),
    };
    setMsgs((prev) => [...prev, userMsg]);
    setIsTyping(true);

    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }

    const activePath = location.pathname;
    const latestCtx = tripContext;
    const turnId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    typingTimerRef.current = window.setTimeout(async () => {
      try {
        const [bridgeRes, outcome] = await Promise.all([
          dispatchTurnThroughBackendIfConfigured({
            sessionToken: backendSessionTokenRef.current,
            userInput: cleaned,
            channel: "chat",
            turnId,
            contextSummary: {
              pathname: activePath,
              trip_type: latestCtx?.tripType || null,
              selected_package_slug: latestCtx?.selectedPackageSlug || null,
              last_intent: latestCtx?.lastIntent || null,
            },
          }),
          resolveAssistantConversationTurn(cleaned, {
            pathname: activePath,
            isAuthenticated,
            user,
            whatsappNumber: WHATSAPP_NUMBER,
            tripContext: latestCtx,
          }),
        ]);
        if (bridgeRes?.sessionToken) {
          backendSessionTokenRef.current = bridgeRes.sessionToken;
        }
        if (bridgeRes?.providerStatus) {
          setProviderStatus((prev) => ({
            ...prev,
            connection_status: bridgeRes.providerStatus,
          }));
        }
        applyTurnOutcome(outcome.nextContext, outcome.reply, activePath);
      } finally {
        setIsTyping(false);
        typingTimerRef.current = null;
      }
    }, 320);
  };

  const toggleInterestOption = (interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleConfirmInterests = () => {
    if (isTyping || selectedInterests.length === 0) return;
    const summaryText = selectedInterests.join(", ");
    setInputError("");
    const userMsg = {
      id: `usr-int-${Date.now()}`,
      from: "user",
      text: summaryText,
      timestamp: formatMessageTime(),
    };
    setMsgs((prev) => [...prev, userMsg]);
    setIsTyping(true);

    const activePath = location.pathname;
    const latestCtx = tripContext;
    typingTimerRef.current = window.setTimeout(async () => {
      try {
        const { nextContext, response } = completeInterestsSelection(selectedInterests, latestCtx);
        const rec = await runSmartRecommendations({
          ctx: { ...nextContext, lastRecommendationQuery: "Plan My Trip" },
          needDestinations: true,
          needPackages: true,
          needDepartures: nextContext.tripType === "Group Tour",
          offset: 0,
          sortMode: nextContext.sortPreference || "recommended",
          baseText: response.text,
        });
        const updatedCtx = {
          ...nextContext,
          lastRecommendationQuery: "Plan My Trip",
          lastRecommendedPackages: rec.matchedPackages.map((r) => r.pkg),
        };
        const reply = {
          id: `bot-sum-${Date.now()}`,
          from: "bot",
          timestamp: formatMessageTime(),
          ...response,
          text: rec.text || response.text,
          spokenSummary: rec.spokenSummary || response.text,
          liveDestinations: rec.matchedDestinations,
          liveRankedPackages: rec.matchedPackages,
          liveDepartures: rec.matchedDepartures,
          budgetAnalysis: rec.budgetCompatibility,
          followUpPills: rec.followUpPills,
          catalogError: rec.catalogError,
          authExpired: rec.authExpired,
          emptyNote: rec.emptyNote,
        };
        applyTurnOutcome(updatedCtx, reply, activePath);
      } finally {
        setIsTyping(false);
        typingTimerRef.current = null;
      }
    }, 320);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (isTyping) return;
    const trimmed = text.trim();
    if (!trimmed) {
      setInputError("Please enter a travel question or choose an option below.");
      return;
    }
    setText("");
    submitChatPrompt(trimmed);
  };

  const handleVoiceExchange = async (promptText) => {
    const cleaned = String(promptText || "").trim();
    if (!cleaned || voiceExchangeBusyRef.current) return;
    voiceExchangeBusyRef.current = true;
    const turnId = `voice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const userMsg = {
      id: `usr-voice-${Date.now()}`,
      from: "user",
      text: cleaned,
      timestamp: formatMessageTime(),
    };
    const activePath = location.pathname;
    const latestCtx = tripContext;
    try {
      const [bridgeRes, outcome] = await Promise.all([
        dispatchTurnThroughBackendIfConfigured({
          sessionToken: backendSessionTokenRef.current,
          userInput: cleaned,
          channel: "voice",
          turnId,
          contextSummary: {
            pathname: activePath,
            trip_type: latestCtx?.tripType || null,
            selected_package_slug: latestCtx?.selectedPackageSlug || null,
            last_intent: latestCtx?.lastIntent || null,
          },
        }),
        resolveAssistantConversationTurn(cleaned, {
          pathname: activePath,
          isAuthenticated,
          user,
          whatsappNumber: WHATSAPP_NUMBER,
          tripContext: latestCtx,
        }),
      ]);
      if (bridgeRes?.sessionToken) {
        backendSessionTokenRef.current = bridgeRes.sessionToken;
      }
      if (bridgeRes?.providerStatus) {
        setProviderStatus((prev) => ({
          ...prev,
          connection_status: bridgeRes.providerStatus,
        }));
      }
      setTripContext(outcome.nextContext);
      setMsgs((prev) => [...prev, userMsg, outcome.reply]);

      if (outcome.reply.navigateTo?.path && outcome.reply.navigateTo.path !== activePath) {
        navigate(outcome.reply.navigateTo.path);
      }
    } finally {
      voiceExchangeBusyRef.current = false;
    }
  };

  const handleStageKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      minimizeStage();
    }
  };

  const waHref = WHATSAPP_NUMBER
    ? whatsappLink(
        WHATSAPP_NUMBER,
        `Hi Roamy Vibes, I need help planning a trip. (${location.pathname})`
      )
    : "";

  const lastBotMsg = [...msgs].reverse().find((m) => m.from === "bot") || null;
  const lastMsgId = msgs[msgs.length - 1]?.id;

  return (
    <>
      {canShowEntrance && (
        <AIReceptionistEntrance
          stage={entranceStage}
          onDock={() => triggerDockTransformation(null)}
          onStartVoice={() => openAssistant("voice")}
          onOpenChat={() => openAssistant("chat")}
        />
      )}

      {isOpen && isAuthenticatedAssistant && (
        <div
          className={stageStyles.stageBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Roamy Vibes Live Voice Assistant"
          onKeyDown={handleStageKeyDown}
          onClick={(e) => {
            if (e.target === e.currentTarget) minimizeStage();
          }}
        >
          <section
            className={`${stageStyles.conciergeStage} ${
              mode === "voice" ? stageStyles.conciergeStageSplit : ""
            }`}
          >
            <header className={stageStyles.stageHeader}>
              <div className={stageStyles.brandIdentity}>
                <div className={stageStyles.brandMarkPill} aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
                  </svg>
                </div>
                <div className={stageStyles.brandTitleWrap}>
                  <strong className={stageStyles.brandTitle}>
                    Roamy Vibes Virtual Concierge
                  </strong>
                  <span className={stageStyles.brandSubRow}>
                    <span className={stageStyles.liveDot} aria-hidden="true" />
                    <span>
                      {mode === "voice"
                        ? `${VOICE_STATUS_LABELS[voiceState] || "Ready to Talk"}`
                        : "Text Fallback"}{" "}
                      · {currentGuidance.title}
                    </span>
                  </span>
                </div>
              </div>

              <div className={stageStyles.headerControls}>
                <button
                  type="button"
                  className={stageStyles.modeSwitchBtn}
                  onClick={() => {
                    const nextMode = mode === "voice" ? "chat" : "voice";
                    modeRef.current = nextMode;
                    if (nextMode === "chat") {
                      releaseMicrophoneSession({ nextState: MIC_STATES.READY });
                    } else {
                      setMobileVoiceTab("voice");
                    }
                    setMode(nextMode);
                  }}
                  aria-label={mode === "voice" ? "Switch to Chat" : "Return to voice assistant"}
                  title={mode === "voice" ? "Switch to Chat" : "Return to Live Voice"}
                >
                  <span className={stageStyles.btnLabelFull}>
                    {mode === "voice" ? "Switch to Chat" : "← Live Voice"}
                  </span>
                  <span className={stageStyles.btnLabelCompact} aria-hidden="true">
                    {mode === "voice" ? "Chat" : "Voice"}
                  </span>
                </button>
                {mode === "chat" && (
                  <button
                    type="button"
                    className={stageStyles.headerActionBtn}
                    onClick={handleClearConversation}
                    aria-label="Clear conversation"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  className={stageStyles.headerActionBtn}
                  onClick={minimizeStage}
                  aria-label="Minimize assistant"
                >
                  <span className={stageStyles.btnLabelFull}>Minimize</span>
                  <span className={stageStyles.btnLabelCompact} aria-hidden="true">—</span>
                </button>
                <button
                  type="button"
                  className={stageStyles.headerDangerBtn}
                  onClick={triggerEndConversation}
                  aria-label="End conversation"
                >
                  End
                </button>
              </div>
            </header>

            {mode === "voice" && (
              <div className={stageStyles.mobileTabSwitcher} role="tablist" aria-label="Concierge view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileVoiceTab === "voice"}
                  className={`${stageStyles.mobileTabBtn} ${
                    mobileVoiceTab === "voice" ? stageStyles.mobileTabBtnActive : ""
                  }`}
                  onClick={() => setMobileVoiceTab("voice")}
                >
                  Voice
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileVoiceTab === "chat"}
                  className={`${stageStyles.mobileTabBtn} ${
                    mobileVoiceTab === "chat" ? stageStyles.mobileTabBtnActive : ""
                  }`}
                  onClick={() => setMobileVoiceTab("chat")}
                >
                  Live Conversation {msgs.length > 0 ? `(${msgs.length})` : ""}
                </button>
              </div>
            )}

            {mode === "voice" ? (
              <div className={stageStyles.voiceSplitGrid}>
                <div
                  className={`${stageStyles.voiceLeftPane} ${
                    mobileVoiceTab !== "voice" ? stageStyles.mobilePaneHidden : ""
                  }`}
                >
                  <AIReceptionistVoiceView
                    voiceState={voiceState}
                    micPermission={micPermission}
                    micError={micError}
                    micLevel={micLevel}
                    isMicActive={isMicActive}
                    isProviderConfigured={isCallzenVoiceConfigured}
                    providerStatus={providerStatus}
                    onToggleMic={handleToggleMicrophone}
                    onToggleMute={handleToggleMicMute}
                    onStopMic={() => releaseMicrophoneSession({ nextState: MIC_STATES.READY })}
                    onSwitchToTextChat={() => setMode("chat")}
                    lastHeardPrompt={lastHeardPrompt}
                    onLastHeardPromptChange={setLastHeardPrompt}
                    imgError={imgError}
                    onImgError={() => setImgError(true)}
                    onVoiceExchange={handleVoiceExchange}
                    onActionSelect={(action) => handleActionSelect(action, true)}
                    lastBotMessage={lastBotMsg}
                  />
                </div>
                <div
                  className={`${stageStyles.liveConvPaneWrap} ${
                    mobileVoiceTab !== "chat" ? stageStyles.mobilePaneHidden : ""
                  }`}
                >
                  <AIReceptionistLiveConversation
                    messages={msgs}
                    isTyping={isTyping}
                    isProviderConfigured={isCallzenVoiceConfigured}
                    providerStatus={providerStatus}
                    onClear={handleClearConversation}
                    onActionSelect={(action) => handleActionSelect(action, true)}
                  />
                </div>
              </div>
            ) : (
              <div className={stageStyles.textFallbackWrap}>
                <div className={styles.pageContextStrip}>
                  <span className={styles.pageContextLabel}>
                    Viewing: <strong>{currentGuidance.title}</strong> (Voice-first fallback mode)
                  </span>
                  <button
                    type="button"
                    className={styles.pageGuideTrigger}
                    disabled={isTyping}
                    onClick={() => submitChatPrompt("Guide me on this page", "Guide This Page")}
                  >
                    Guide This Page
                  </button>
                </div>

                <div className={styles.chatMessages} role="log" aria-live="polite">
                  {msgs.map((msg) => {
                    const isLatestMsg = msg.id === lastMsgId;
                    const stepPrompt = msg.stepPrompt;
                    const actionList = msg.summaryActions || msg.actions;

                    return (
                      <div
                        key={msg.id}
                        className={`${styles.msgRow} ${msg.from === "user" ? styles.msgRowUser : ""}`}
                      >
                        <div
                          className={`${styles.msgBubble} ${
                            msg.from === "user" ? styles.msgBubbleUser : ""
                          }`}
                        >
                          <div>{msg.text}</div>

                          {isLatestMsg && stepPrompt && (
                            <div className={styles.stepOptionsWrap}>
                              <div className={styles.stepOptionsGrid}>
                                {stepPrompt.options.map((option) => {
                                  const isSelected = stepPrompt.multiSelect
                                    ? selectedInterests.includes(option)
                                    : false;
                                  return (
                                    <button
                                      key={option}
                                      type="button"
                                      disabled={isTyping}
                                      className={`${styles.stepOptionBtn} ${
                                        isSelected ? styles.stepOptionBtnSelected : ""
                                      }`}
                                      onClick={() =>
                                        stepPrompt.multiSelect
                                          ? toggleInterestOption(option)
                                          : submitChatPrompt(option)
                                      }
                                      aria-pressed={stepPrompt.multiSelect ? isSelected : undefined}
                                    >
                                      {option}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className={styles.stepControlRow}>
                                <div className={styles.stepNavActions}>
                                  {stepPrompt.canBack && (
                                    <button
                                      type="button"
                                      className={styles.stepBackBtn}
                                      disabled={isTyping}
                                      onClick={() => submitChatPrompt("__back__", "Go Back")}
                                    >
                                      ← Back
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className={styles.stepBackBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("__restart__", "Restart Planning")}
                                  >
                                    ↺ Restart
                                  </button>
                                </div>

                                {stepPrompt.multiSelect && (
                                  <button
                                    type="button"
                                    className={styles.stepContinueBtn}
                                    disabled={isTyping || selectedInterests.length === 0}
                                    onClick={handleConfirmInterests}
                                  >
                                    Continue ({selectedInterests.length}) →
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {msg.summary && (
                            <div className={styles.summaryCard}>
                              <div className={styles.summaryTitle}>Trip Preference Summary</div>
                              <ul className={styles.summaryList}>
                                <li className={styles.summaryRow}>
                                  <span className={styles.summaryKey}>Travel Type:</span>
                                  <span className={styles.summaryVal}>{msg.summary.travelType}</span>
                                </li>
                                <li className={styles.summaryRow}>
                                  <span className={styles.summaryKey}>Destination:</span>
                                  <span className={styles.summaryVal}>{msg.summary.destination}</span>
                                </li>
                                <li className={styles.summaryRow}>
                                  <span className={styles.summaryKey}>Duration:</span>
                                  <span className={styles.summaryVal}>{msg.summary.duration}</span>
                                </li>
                                <li className={styles.summaryRow}>
                                  <span className={styles.summaryKey}>Travel Group:</span>
                                  <span className={styles.summaryVal}>{msg.summary.travelGroup}</span>
                                </li>
                                {msg.summary.budget && (
                                  <li className={styles.summaryRow}>
                                    <span className={styles.summaryKey}>Budget:</span>
                                    <span className={styles.summaryVal}>{msg.summary.budget}</span>
                                  </li>
                                )}
                                {msg.summary.dates && (
                                  <li className={styles.summaryRow}>
                                    <span className={styles.summaryKey}>Travel Dates:</span>
                                    <span className={styles.summaryVal}>{msg.summary.dates}</span>
                                  </li>
                                )}
                                {msg.summary.requirements && (
                                  <li className={styles.summaryRow}>
                                    <span className={styles.summaryKey}>Preferences:</span>
                                    <span className={styles.summaryVal}>{msg.summary.requirements}</span>
                                  </li>
                                )}
                                <li className={styles.summaryRow}>
                                  <span className={styles.summaryKey}>Interests:</span>
                                  <span className={styles.summaryVal}>{msg.summary.interests}</span>
                                </li>
                              </ul>
                              <p className={styles.summaryDisclaimer}>
                                Preference summary only — not a confirmed booking or price quote.
                              </p>
                            </div>
                          )}

                          {msg.catalogError && (
                            <div className={styles.liveCatalogNotice} role="status">
                              <span>
                                Unable to load live catalog data right now ({msg.catalogError}).
                              </span>
                              <button
                                type="button"
                                className={styles.retrySmallBtn}
                                disabled={isTyping}
                                onClick={() => submitChatPrompt("__retry__", "Retry")}
                              >
                                Retry
                              </button>
                            </div>
                          )}

                          {msg.emptyNote && !msg.catalogError && (
                            <div className={styles.liveCatalogNotice}>{msg.emptyNote}</div>
                          )}

                          {msg.liveDestinations?.length > 0 && (
                            <div className={styles.liveCatalogGrid}>
                              {msg.liveDestinations.map((dest) => (
                                <button
                                  key={`${msg.id}-dest-${dest.id || dest.slug}`}
                                  type="button"
                                  className={styles.liveCatalogCard}
                                  onClick={() =>
                                    handleActionSelect(
                                      { to: dest.routePath || `/destinations/${dest.slug}` },
                                      true
                                    )
                                  }
                                >
                                  <img
                                    src={
                                      resolveImageUrl(dest.image_url || dest.banner_url) ||
                                      DESTINATION_FALLBACK_IMAGE
                                    }
                                    alt={dest.name}
                                    className={styles.liveCardThumb}
                                    onError={(e) => {
                                      e.currentTarget.src = DESTINATION_FALLBACK_IMAGE;
                                    }}
                                  />
                                  <div className={styles.liveCardBody}>
                                    <span className={styles.liveCardEyebrow}>
                                      {dest.relevantCategory || dest.type || "Destination"}
                                    </span>
                                    <span className={styles.liveCardTitle}>{dest.name}</span>
                                    {dest.description && (
                                      <span className={styles.liveCardDesc}>
                                        {dest.description.length > 78
                                          ? `${dest.description.slice(0, 75)}...`
                                          : dest.description}
                                      </span>
                                    )}
                                    <span className={styles.liveCardMeta}>
                                      {dest.package_count > 0
                                        ? `${dest.package_count} package${dest.package_count === 1 ? "" : "s"}${
                                            dest.min_price ? ` · From ${formatINR(dest.min_price)}/person` : ""
                                          }`
                                        : "Explore Destination →"}
                                    </span>
                                    {dest.matchReasons?.[0] && (
                                      <span className={styles.liveCardReason}>
                                        ✓ {dest.matchReasons[0]}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}

                          {msg.liveRankedPackages?.length > 0 && (
                            <div className={styles.liveCatalogGrid}>
                              {msg.liveRankedPackages.map((ranked) => {
                                const pkg = ranked.pkg || ranked;
                                const destLabel = pkg.destination?.name || pkg.region?.name || "";
                                return (
                                  <div
                                    key={`${msg.id}-pkg-${pkg.id || pkg.slug}`}
                                    className={styles.liveCatalogCard}
                                  >
                                    <img
                                      src={resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE}
                                      alt={pkg.title}
                                      className={styles.liveCardThumb}
                                      onError={(e) => {
                                        e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                                      }}
                                    />
                                    <div className={styles.liveCardBody}>
                                      <span className={styles.liveCardEyebrow}>
                                        {destLabel ? `${destLabel} · ` : ""}
                                        {pkg.duration_days}D/{pkg.duration_nights}N
                                        {pkg.category ? ` · ${pkg.category}` : ""}
                                      </span>
                                      <span className={styles.liveCardTitle}>{pkg.title}</span>
                                      {ranked.perPersonPaise ? (
                                        <span className={styles.liveCardMeta}>
                                          {formatINR(ranked.perPersonPaise)} / person
                                        </span>
                                      ) : (
                                        <span className={styles.liveCardMeta}>Check package tariff</span>
                                      )}
                                      {ranked.estimatedAdultsSubtotalPaise && (
                                        <span className={styles.liveCardSubMeta}>
                                          Est. base ({msg.budgetAnalysis?.adultCount || 2} adults):{" "}
                                          {formatINR(ranked.estimatedAdultsSubtotalPaise)} (excl. taxes)
                                        </span>
                                      )}
                                      {ranked.budgetStatus === "within_budget" && (
                                        <span className={styles.liveCardReason}>✓ Fits your budget</span>
                                      )}
                                      {ranked.budgetStatus === "near_budget" && (
                                        <span className={styles.liveCardWarn}>
                                          ▲ ~{formatINR(ranked.overBudgetPerPersonPaise)}/person above target
                                        </span>
                                      )}
                                      {ranked.budgetStatus === "exceeds_budget" && (
                                        <span className={styles.liveCardWarn}>
                                          ▲ Exceeds stated budget
                                          {ranked.overBudgetPerPersonPaise
                                            ? ` (+${formatINR(ranked.overBudgetPerPersonPaise)}/person)`
                                            : ""}
                                        </span>
                                      )}
                                      {ranked.matchReasons?.[0] && (
                                        <span className={styles.liveCardDesc}>
                                          {ranked.matchReasons.slice(0, 2).join(" · ")}
                                        </span>
                                      )}
                                      {pkg.highlights?.length > 0 && (
                                        <span className={styles.liveCardSubMeta}>
                                          Highlights: {pkg.highlights.slice(0, 2).join(", ")}
                                        </span>
                                      )}
                                      <div className={styles.liveCardBtnRow}>
                                        <button
                                          type="button"
                                          className={styles.liveCardActionBtn}
                                          disabled={isTyping}
                                          onClick={() =>
                                            submitChatPrompt(
                                              `__select_package__:${pkg.slug}`,
                                              `Select ${pkg.title}`
                                            )
                                          }
                                        >
                                          Select Package
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.liveCardSecondaryBtn}
                                          onClick={() =>
                                            handleActionSelect({ to: `/packages/${pkg.slug}` }, true)
                                          }
                                        >
                                          View →
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {msg.liveDepartures?.length > 0 && (
                            <div className={styles.liveCatalogGrid}>
                              {msg.liveDepartures.map((item) => {
                                const dep = item.departure || item;
                                const pricePaise = dep.price_from || dep.price;
                                return (
                                  <div
                                    key={`${msg.id}-dep-${dep.id}`}
                                    className={styles.liveCatalogCard}
                                  >
                                    <img
                                      src={
                                        resolveImageUrl(dep.package?.cover_image) ||
                                        PACKAGE_FALLBACK_IMAGE
                                      }
                                      alt={dep.package?.title || "Group Departure"}
                                      className={styles.liveCardThumb}
                                      onError={(e) => {
                                        e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                                      }}
                                    />
                                    <div className={styles.liveCardBody}>
                                      <span className={styles.liveCardEyebrow}>
                                        {dep.start_date} · {dep.departure_city || dep.city || "Group Tour"}
                                      </span>
                                      <span className={styles.liveCardTitle}>
                                        {dep.package?.title || "Group Departure"}
                                      </span>
                                      {dep.package?.duration_days && (
                                        <span className={styles.liveCardSubMeta}>
                                          Duration: {dep.package.duration_days}D/{dep.package.duration_nights}N
                                        </span>
                                      )}
                                      <span className={styles.liveCardMeta}>
                                        {pricePaise ? `${formatINR(pricePaise)} / person` : "Group departure"}
                                        {typeof dep.seats_left === "number" ? ` · ${dep.seats_left} seats left` : ""}
                                      </span>
                                      {item.matchReasons?.[0] && (
                                        <span className={styles.liveCardReason}>
                                          ✓ {item.matchReasons[0]}
                                        </span>
                                      )}
                                      <div className={styles.liveCardBtnRow}>
                                        <button
                                          type="button"
                                          className={styles.liveCardActionBtn}
                                          disabled={isTyping}
                                          onClick={() =>
                                            submitChatPrompt(
                                              `__select_departure__:${dep.id}`,
                                              `Select ${dep.start_date} departure`
                                            )
                                          }
                                        >
                                          Select Departure
                                        </button>
                                        <button
                                          type="button"
                                          className={styles.liveCardSecondaryBtn}
                                          onClick={() =>
                                            handleActionSelect(
                                              {
                                                to: dep.package?.slug
                                                  ? `/packages/${dep.package.slug}?departure=${dep.id}`
                                                  : "/group-tours",
                                              },
                                              true
                                            )
                                          }
                                        >
                                          Details →
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {msg.selectedPackageCard && !msg.bookingReview && (
                            <div className={styles.selectedPkgCard}>
                              <div className={styles.reviewHeader}>
                                <span className={styles.reviewModeBadge}>Selected Package</span>
                                {msg.selectedPackageCard.category && (
                                  <span className={styles.liveCardEyebrow}>
                                    {msg.selectedPackageCard.category}
                                  </span>
                                )}
                              </div>
                              <p className={styles.comparisonColTitle}>{msg.selectedPackageCard.title}</p>
                              <div className={styles.reviewGrid}>
                                {msg.selectedPackageCard.destinationName && (
                                  <span>Destination: <strong>{msg.selectedPackageCard.destinationName}</strong></span>
                                )}
                                {msg.selectedPackageCard.durationDays && (
                                  <span>
                                    Duration: <strong>{msg.selectedPackageCard.durationDays}D/{msg.selectedPackageCard.durationNights}N</strong>
                                  </span>
                                )}
                                {msg.selectedPackageCard.basePricePaise && (
                                  <span>
                                    Published Tariff: <strong>{formatINR(msg.selectedPackageCard.basePricePaise)} / person</strong>
                                  </span>
                                )}
                                {msg.selectedDepartureCard && (
                                  <span>
                                    Departure: <strong>{msg.selectedDepartureCard.startDate}</strong> ({msg.selectedDepartureCard.departureCity || "Group"})
                                    {typeof msg.selectedDepartureCard.seatsLeft === "number"
                                      ? ` · ${msg.selectedDepartureCard.seatsLeft} seats left`
                                      : ""}
                                  </span>
                                )}
                              </div>
                              {msg.selectedPackageCard.highlights?.length > 0 && (
                                <p className={styles.liveCardSubMeta}>
                                  Highlights: {msg.selectedPackageCard.highlights.join(" · ")}
                                </p>
                              )}
                              {isLatestMsg && !msg.submissionResult && (
                                <div className={styles.reviewActionsRow}>
                                  <button
                                    type="button"
                                    className={styles.confirmPrimaryBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("__start_booking__", "Book this package")}
                                  >
                                    Book Package
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.liveCardSecondaryBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("__start_enquiry__", "Submit Enquiry")}
                                  >
                                    Submit Enquiry
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {msg.validationErrors && Object.keys(msg.validationErrors).length > 0 && (
                            <div className={styles.validationAlert} role="alert">
                              {Object.values(msg.validationErrors).map((errLine) => (
                                <div key={errLine}>⚠ {errLine}</div>
                              ))}
                            </div>
                          )}

                          {msg.bookingReview && (
                            <div className={styles.reviewCard}>
                              <div className={styles.reviewHeader}>
                                <span className={styles.reviewModeBadge}>
                                  {msg.bookingReview.mode === "booking"
                                    ? "Booking Review (Authenticated)"
                                    : "Travel Enquiry Review"}
                                </span>
                                {msg.bookingReview.requiresAuth && (
                                  <span className={styles.liveCardWarn}>Sign-in required to submit booking</span>
                                )}
                              </div>
                              <div className={styles.reviewGrid}>
                                {msg.bookingReview.packageInfo && (
                                  <>
                                    <span>Package: <strong>{msg.bookingReview.packageInfo.title}</strong></span>
                                    {msg.bookingReview.packageInfo.destinationName && (
                                      <span>Destination: <strong>{msg.bookingReview.packageInfo.destinationName}</strong></span>
                                    )}
                                    <span>
                                      Duration: <strong>{msg.bookingReview.packageInfo.durationDays}D/{msg.bookingReview.packageInfo.durationNights}N</strong>
                                    </span>
                                  </>
                                )}
                                {msg.bookingReview.departureInfo && (
                                  <span>
                                    Group Departure: <strong>{msg.bookingReview.departureInfo.startDate}</strong>
                                    {msg.bookingReview.departureInfo.departureCity
                                      ? ` (${msg.bookingReview.departureInfo.departureCity})`
                                      : ""}
                                    {typeof msg.bookingReview.departureInfo.seatsLeft === "number"
                                      ? ` · ${msg.bookingReview.departureInfo.seatsLeft} seats left`
                                      : ""}
                                  </span>
                                )}
                                <span>
                                  Travel Date: <strong>{msg.bookingReview.travellerDetails?.travelDate}</strong>
                                </span>
                                <span>
                                  Travellers: <strong>
                                    {msg.bookingReview.travellerDetails?.adults || 2} adult(s)
                                    {msg.bookingReview.travellerDetails?.children > 0
                                      ? `, ${msg.bookingReview.travellerDetails.children} child(ren)`
                                      : ""}
                                  </strong>
                                </span>
                                <span>
                                  Contact: <strong>{msg.bookingReview.travellerDetails?.name}</strong> ·{" "}
                                  {msg.bookingReview.travellerDetails?.phone}
                                  {msg.bookingReview.travellerDetails?.email
                                    ? ` · ${msg.bookingReview.travellerDetails.email}`
                                    : ""}
                                </span>
                                <span>
                                  Special Requirements: <strong>{msg.bookingReview.travellerDetails?.specialRequirements || "None"}</strong>
                                </span>
                              </div>

                              {msg.bookingReview.quote ? (
                                <div className={styles.reviewQuoteBox}>
                                  <div>
                                    Base Subtotal: <strong>{formatINR(msg.bookingReview.quote.subtotal)}</strong>
                                  </div>
                                  {msg.bookingReview.quote.gst > 0 && (
                                    <div>
                                      GST ({msg.bookingReview.quote.gst_percent}%):{" "}
                                      <strong>{formatINR(msg.bookingReview.quote.gst)}</strong>
                                    </div>
                                  )}
                                  {msg.bookingReview.quote.tcs > 0 && (
                                    <div>
                                      TCS ({msg.bookingReview.quote.tcs_percent}%):{" "}
                                      <strong>{formatINR(msg.bookingReview.quote.tcs)}</strong>
                                    </div>
                                  )}
                                  <div className={styles.reviewQuoteTotal}>
                                    Total Payable: <strong>{formatINR(msg.bookingReview.quote.total)}</strong>
                                    {msg.bookingReview.quote.advance > 0 &&
                                      ` (Advance due: ${formatINR(msg.bookingReview.quote.advance)})`}
                                  </div>
                                </div>
                              ) : msg.bookingReview.packageInfo?.basePricePaise ? (
                                <p className={styles.liveCardSubMeta}>
                                  Published base rate: {formatINR(msg.bookingReview.packageInfo.basePricePaise)} / person (excluding taxes).
                                </p>
                              ) : null}

                              {msg.bookingReview.seatIssue && (
                                <p className={styles.liveCardWarn}>⚠ {msg.bookingReview.seatIssue}</p>
                              )}

                              {isLatestMsg && !msg.bookingReview.requiresAuth && !msg.bookingReview.seatIssue && (
                                <div className={styles.reviewActionsRow}>
                                  <button
                                    type="button"
                                    className={styles.confirmPrimaryBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("__confirm_submit__", "Confirm & Submit")}
                                  >
                                    Confirm & Submit
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.liveCardSecondaryBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("Modify Details")}
                                  >
                                    Modify Details
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.confirmDangerBtn}
                                    disabled={isTyping}
                                    onClick={() => submitChatPrompt("__cancel_booking__", "Cancel")}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {msg.submissionResult && (
                            <div
                              className={`${styles.submissionCard} ${
                                msg.submissionResult.error ? styles.submissionError : styles.submissionSuccess
                              }`}
                              role="status"
                            >
                              {msg.submissionResult.error ? (
                                <>
                                  <strong>Submission Failed</strong>
                                  <span>{msg.submissionResult.error}</span>
                                </>
                              ) : msg.submissionResult.type === "booking" ? (
                                <>
                                  <strong>Booking Request Created</strong>
                                  <span>
                                    Reference: <strong>{msg.submissionResult.reference}</strong> (ID #{msg.submissionResult.id})
                                  </span>
                                  <span>
                                    Backend Status: <strong>{msg.submissionResult.status}</strong> · Total:{" "}
                                    <strong>{formatINR(msg.submissionResult.total_amount)}</strong>
                                  </span>
                                </>
                              ) : (
                                <>
                                  <strong>Travel Enquiry Submitted</strong>
                                  <span>
                                    Enquiry Reference: <strong>{msg.submissionResult.reference}</strong> · Status:{" "}
                                    <strong>{msg.submissionResult.status || "NEW"}</strong>
                                  </span>
                                  <span className={styles.liveCardSubMeta}>
                                    Consultation request recorded (not a confirmed booking).
                                  </span>
                                </>
                              )}
                            </div>
                          )}

                          {msg.comparison?.items?.length >= 2 && (
                            <div className={styles.comparisonCard}>
                              {msg.comparison.insight && (
                                <p className={styles.comparisonInsight}>{msg.comparison.insight}</p>
                              )}
                              <div className={styles.comparisonGrid}>
                                {msg.comparison.items.map((item) => (
                                  <div key={`${msg.id}-cmp-${item.slug}`} className={styles.comparisonCol}>
                                    <span className={styles.comparisonColTitle}>{item.title}</span>
                                    {item.destination && <span>Destination: {item.destination}</span>}
                                    <span>Duration: {item.duration}</span>
                                    <span>Tariff: {item.priceFormatted}</span>
                                    {item.category && <span>Category: {item.category}</span>}
                                    {item.highlights && (
                                      <span>
                                        Highlights:{" "}
                                        {Array.isArray(item.highlights)
                                          ? item.highlights.join(", ")
                                          : item.highlights}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className={styles.liveCardActionBtn}
                                      onClick={() =>
                                        handleActionSelect({ to: `/packages/${item.slug}` }, true)
                                      }
                                    >
                                      View Package →
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {isLatestMsg && msg.followUpPills?.length > 0 && (
                            <div className={styles.followUpRow} aria-label="Recommendation follow-up actions">
                              {msg.followUpPills.map((pill) => (
                                <button
                                  key={`${msg.id}-fu-${pill}`}
                                  type="button"
                                  className={styles.stepPillBtn}
                                  disabled={isTyping}
                                  onClick={() => submitChatPrompt(pill)}
                                >
                                  {pill}
                                </button>
                              ))}
                            </div>
                          )}

                          {(actionList?.length > 0 ||
                            msg.canModify ||
                            msg.canRestart ||
                            (msg.includeWhatsapp && waHref)) && (
                            <div className={styles.navActionGrid}>
                              {actionList?.map((action) => (
                                <button
                                  key={`${msg.id}-${action.label}-${action.to || action.sectionId || action.prompt}`}
                                  type="button"
                                  className={styles.navActionBtn}
                                  onClick={() => handleActionSelect(action, true)}
                                >
                                  <span className={styles.navActionTitle}>{action.label} →</span>
                                  {action.subtitle && (
                                    <span className={styles.navActionSub}>{action.subtitle}</span>
                                  )}
                                </button>
                              ))}

                              {isLatestMsg && msg.canModify && (
                                <button
                                  type="button"
                                  className={styles.navActionBtn}
                                  onClick={() => submitChatPrompt("__back__", "Modify Preferences")}
                                >
                                  <span className={styles.navActionTitle}>Modify Preferences</span>
                                  <span className={styles.navActionSub}>Edit previous choices</span>
                                </button>
                              )}

                              {isLatestMsg && msg.canRestart && (
                                <button
                                  type="button"
                                  className={styles.navActionBtn}
                                  onClick={() => submitChatPrompt("__restart__", "Restart Planning")}
                                >
                                  <span className={styles.navActionTitle}>Restart Planning ↺</span>
                                  <span className={styles.navActionSub}>Start a new trip plan</span>
                                </button>
                              )}

                              {msg.includeWhatsapp && waHref && (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={styles.navActionBtn}
                                >
                                  <span className={styles.navActionTitle}>WhatsApp Concierge ↗</span>
                                  <span className={styles.navActionSub}>Direct messaging</span>
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                        <span className={styles.msgMeta}>{msg.timestamp}</span>
                      </div>
                    );
                  })}

                  {isTyping && (
                    <div className={styles.msgRow} aria-label="Assistant is typing">
                      <div className={styles.typingBubble}>
                        <span className={styles.typingDot} />
                        <span className={styles.typingDot} />
                        <span className={styles.typingDot} />
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                <div className={styles.quickActionsBar} aria-label="Quick travel actions">
                  {QUICK_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className={styles.quickChipBtn}
                      disabled={isTyping}
                      onClick={() => submitChatPrompt(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>

                {inputError && (
                  <div className={styles.inputValidationMsg} role="alert">
                    {inputError}
                  </div>
                )}

                <form onSubmit={handleSend} className={styles.chatForm} noValidate>
                  <input
                    type="text"
                    className={styles.chatInput}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (inputError) setInputError("");
                    }}
                    placeholder="Type destination, days, or 'Plan My Trip'..."
                    maxLength={400}
                    aria-label="Message Roamy Vibes AI Assistant"
                  />
                  <button
                    type="button"
                    className={styles.voiceModeFooterBtn}
                    onClick={() => setMode("voice")}
                    aria-label="Return to Live Voice Assistant"
                  >
                    Voice
                  </button>
                  <button type="submit" className={styles.sendBtn} disabled={isTyping} aria-label="Send message">
                    Send
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}

      {!isOpen && (
        <aside
          className={`${styles.widgetRoot} ${
            WHATSAPP_NUMBER && location.pathname !== "/" && !isAdminPath ? styles.widgetRootWithWhatsapp : ""
          }`}
          aria-label="Roamy Vibes AI Concierge Trigger"
        >
          <div
            className={`${styles.avatarDock} ${
              entranceStage === "greeting" ? styles.avatarDockHidden : ""
            }`}
          >
            {!isAuthenticatedAssistant && showGuestLoginPrompt && (
              <div
                className={styles.welcomeBubble}
                role="dialog"
                aria-label="Login required for AI Travel Assistant"
              >
                <div className={styles.welcomeHeader}>
                  <span className={styles.welcomeStatusTag}>
                    <span className={styles.waveIndicator} aria-hidden="true">
                      <span className={styles.waveBar} />
                      <span className={styles.waveBar} />
                      <span className={styles.waveBar} />
                    </span>
                    <span>AI Travel Assistant</span>
                  </span>
                  <button
                    type="button"
                    className={styles.closeBubbleBtn}
                    onClick={() => setShowGuestLoginPrompt(false)}
                    aria-label="Close login prompt"
                  >
                    ×
                  </button>
                </div>

                <p className={styles.welcomeText}>
                  Hi! I&apos;m your Roamy Vibes AI Travel Assistant. Please log in to start your personalized travel conversation.
                </p>

                <button
                  type="button"
                  className={styles.openAssistantBtn}
                  onClick={handleGuestLoginRedirect}
                >
                  <span>Login to Continue</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {canShowEntrance && showWelcome && (
              <div className={styles.welcomeBubble} role="status" aria-live="polite">
                <div className={styles.welcomeHeader}>
                  <span className={styles.welcomeStatusTag}>
                    <span className={styles.waveIndicator} aria-hidden="true">
                      <span className={styles.waveBar} />
                      <span className={styles.waveBar} />
                      <span className={styles.waveBar} />
                    </span>
                    <span>AI Voice Concierge</span>
                  </span>
                  <button
                    type="button"
                    className={styles.closeBubbleBtn}
                    onClick={dismissWelcome}
                    aria-label="Close welcome bubble"
                  >
                    ×
                  </button>
                </div>

                <p className={styles.welcomeText}>{WELCOME_BUBBLE_GREETING}</p>

                <button
                  type="button"
                  className={styles.openAssistantBtn}
                  onClick={() => openAssistant("voice")}
                >
                  <span>Start Voice Assistant</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            <button
              type="button"
              className={`${styles.avatarButton} ${
                avatarLanded ? styles.avatarLandingPulse : ""
              }`}
              onClick={toggleFromAvatar}
              aria-label="Open Roamy Vibes Live Voice Assistant"
              aria-expanded={isOpen}
            >
              <span className={styles.avatarFrame}>
                {!imgError ? (
                  <img
                    src={avatarImg}
                    alt="Roamy Vibes AI Female Concierge"
                    className={styles.avatarImage}
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className={styles.avatarFallbackIcon}
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                )}
              </span>

              <span className={styles.onlineDot} title="Online" aria-hidden="true" />
              {hasUnreadNotification && (
                <span className={styles.notificationBadge} aria-label="1 new greeting">
                  1
                </span>
              )}
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
