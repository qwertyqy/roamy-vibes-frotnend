const SCROLL_Y_KEY = "rv_return_scroll_y";
const FROM_LOGIN_KEY = "rv_return_from_login";
const RETURN_PATH_KEY = "rv_return_path";

export function saveReturnScrollForLogin() {
  try {
    sessionStorage.setItem(SCROLL_Y_KEY, String(Math.round(window.scrollY || 0)));
    sessionStorage.setItem(FROM_LOGIN_KEY, "1");
    sessionStorage.setItem(RETURN_PATH_KEY, window.location.pathname || "/");
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function getSavedReturnPath() {
  try {
    if (sessionStorage.getItem(FROM_LOGIN_KEY) === "1") {
      return sessionStorage.getItem(RETURN_PATH_KEY) || "/";
    }
  } catch {
    // Ignore storage errors
  }
  return "/";
}

export function consumeReturnScrollFromLogin() {
  try {
    if (sessionStorage.getItem(FROM_LOGIN_KEY) !== "1") return null;
    const raw = sessionStorage.getItem(SCROLL_Y_KEY);
    const y = Number(raw);
    sessionStorage.removeItem(SCROLL_Y_KEY);
    sessionStorage.removeItem(FROM_LOGIN_KEY);
    sessionStorage.removeItem(RETURN_PATH_KEY);
    return Number.isFinite(y) && y >= 0 ? y : null;
  } catch {
    return null;
  }
}
