/**
 * Phase 4A Real Microphone Integration Foundation Service.
 * Uses browser MediaDevices API + read-only Web Audio AnalyserNode for local input level feedback.
 * Privacy & Security Guarantees:
 * - Never auto-activates on mount or login; requires explicit user interaction.
 * - Never records, saves, or uploads audio buffers/streams.
 * - Releases all MediaStreamTracks & AudioContext immediately on stop, end, or unmount.
 */

export const MIC_STATES = {
  READY: "ready",
  REQUESTING: "requesting",
  LISTENING: "listening",
  MUTED: "muted",
  ERROR: "error",
  ENDED: "ended",
};

export const MIC_PERMISSION_STATES = {
  UNKNOWN: "unknown",
  PROMPT: "prompt",
  GRANTED: "granted",
  DENIED: "denied",
  UNSUPPORTED: "unsupported",
  UNAVAILABLE: "unavailable",
};

export function isMicrophoneApiSupported() {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return false;
  }
  return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
}

export async function queryMicrophonePermissionState() {
  if (!isMicrophoneApiSupported()) {
    return MIC_PERMISSION_STATES.UNSUPPORTED;
  }
  try {
    if (navigator.permissions && typeof navigator.permissions.query === "function") {
      const status = await navigator.permissions.query({ name: "microphone" });
      if (status?.state === "granted") return MIC_PERMISSION_STATES.GRANTED;
      if (status?.state === "denied") return MIC_PERMISSION_STATES.DENIED;
      if (status?.state === "prompt") return MIC_PERMISSION_STATES.PROMPT;
    }
  } catch {
    // Firefox / Safari may not support Permissions API for 'microphone'
  }
  return MIC_PERMISSION_STATES.UNKNOWN;
}

export function classifyMicrophoneError(err) {
  const name = err?.name || "";
  const message = String(err?.message || "").toLowerCase();

  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError" ||
    message.includes("permission denied") ||
    message.includes("not allowed")
  ) {
    return {
      permissionState: MIC_PERMISSION_STATES.DENIED,
      code: "PERMISSION_DENIED",
      message:
        "Microphone access was denied. Allow microphone permission in your browser site settings and tap the microphone button to try again.",
    };
  }

  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    message.includes("requested device not found") ||
    message.includes("no audio")
  ) {
    return {
      permissionState: MIC_PERMISSION_STATES.UNAVAILABLE,
      code: "DEVICE_UNAVAILABLE",
      message:
        "No active microphone was found on this device. Connect a microphone or headset and tap the microphone to retry.",
    };
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      permissionState: MIC_PERMISSION_STATES.UNAVAILABLE,
      code: "DEVICE_BUSY",
      message:
        "Your microphone could not be opened because another app or browser tab may be using it.",
    };
  }

  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return {
      permissionState: MIC_PERMISSION_STATES.UNAVAILABLE,
      code: "CONSTRAINT_ERROR",
      message: "Microphone hardware constraints were not supported on this device.",
    };
  }

  return {
    permissionState: MIC_PERMISSION_STATES.UNAVAILABLE,
    code: "MICROPHONE_ERROR",
    message: err?.message || "Unable to access the microphone. Check browser permissions and try again.",
  };
}

export function hasLiveAudioTrack(stream) {
  if (!stream || typeof stream.getAudioTracks !== "function") return false;
  return stream.getAudioTracks().some((t) => t.readyState === "live");
}

export function stopMediaStreamTracks(stream) {
  if (!stream) return;
  try {
    const tracks = typeof stream.getTracks === "function" ? stream.getTracks() : [];
    for (const track of tracks) {
      try {
        track.onended = null;
        track.stop();
      } catch {
        // ignore track stop failures during cleanup
      }
    }
  } catch {
    // ignore cleanup errors
  }
}

export function setMediaStreamMuted(stream, muted) {
  if (!stream || typeof stream.getAudioTracks !== "function") return false;
  const tracks = stream.getAudioTracks();
  if (tracks.length === 0) return false;
  for (const track of tracks) {
    track.enabled = !muted;
  }
  return true;
}

export async function checkAudioInputDeviceAvailable() {
  if (!isMicrophoneApiSupported()) return false;
  try {
    if (typeof navigator.mediaDevices.enumerateDevices === "function") {
      const devices = await navigator.mediaDevices.enumerateDevices();
      // If labels aren't visible yet (before permission), browsers still list audioinput kinds if hardware exists
      return devices.some((d) => d.kind === "audioinput");
    }
  } catch {
    // Fall back to true so getUserMedia handles the concrete outcome
  }
  return true;
}

export function createAudioLevelMonitor(stream, onLevelChange) {
  if (typeof window === "undefined" || !stream) {
    return () => {};
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return () => {};
  }

  let audioCtx = null;
  let source = null;
  let analyser = null;
  let rafId = null;
  let stopped = false;

  try {
    audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      audioCtx.resume().catch(() => {});
    }
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (stopped) return;
      const tracks = stream.getAudioTracks();
      const anyEnabled = tracks.some((t) => t.readyState === "live" && t.enabled);
      if (!anyEnabled) {
        onLevelChange?.(0);
      } else {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          sum += data[i];
        }
        const avg = sum / (data.length || 1);
        const normalized = Math.min(1, Math.max(0, avg / 95));
        onLevelChange?.(normalized);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  } catch {
    return () => {};
  }

  return () => {
    stopped = true;
    if (rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
    }
    try {
      source?.disconnect();
    } catch {
      // ignore disconnect errors
    }
    try {
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
    } catch {
      // ignore close errors
    }
    onLevelChange?.(0);
  };
}
