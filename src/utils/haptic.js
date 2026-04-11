(function () {
  "use strict";

  const HAPTIC_KEY = "mentari_haptic_enabled";
  const HAPTIC_MIN_INTERVAL_MS = 100;
  let lastHapticAt = 0;

  function isHapticEnabled() {
    const stored = localStorage.getItem(HAPTIC_KEY);
    return stored === null ? true : stored === "true";
  }

  function vibrate(pattern) {
    if (!isHapticEnabled()) return;
    if (!navigator.vibrate) return;
    const now = Date.now();
    if (now - lastHapticAt < HAPTIC_MIN_INTERVAL_MS) return;
    lastHapticAt = now;
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  }

  function resolveHapticType(el) {
    // Strong: destructive / critical actions
    if (
      el.matches(
        '#custom-confirm-ok, [id*="hapus"], [id*="delete"], .btn-danger, [data-action="delete"]',
      ) ||
      el.closest(
        '#custom-confirm-ok, [id*="hapus"], [id*="delete"], [data-action="delete"]',
      )
    )
      return "strong";

    // Medium: save / important primary actions
    if (
      el.matches(
        '#save-keys-btn, .MuiButton-containedPrimary, [id*="save"], [id*="submit"], [id*="confirm"]',
      ) ||
      el.closest("#save-keys-btn")
    )
      return "medium";

    // Light: all other interactive elements
    return "light";
  }

  function onDocumentClick(e) {
    const clickable = e.target.closest(
      'button, [role="button"], [role="tab"], [role="menuitem"], ' +
        'input[type="checkbox"], input[type="radio"], ' +
        "label.switch, .popup-toggle, .token-tab, .theme-btn, " +
        'a[href]:not([href="#"]):not([href=""])',
    );
    if (!clickable) return;

    switch (resolveHapticType(clickable)) {
      case "strong":
        vibrate([80, 50, 80]);
        break;
      case "medium":
        vibrate(60);
        break;
      default:
        vibrate(30);
        break;
    }
  }

  document.addEventListener("click", onDocumentClick, true);

  window.MentariHaptic = {
    light: () => vibrate(30),
    medium: () => vibrate(60),
    strong: () => vibrate([80, 50, 80]),
    isEnabled: isHapticEnabled,
    setEnabled: (v) =>
      localStorage.setItem(HAPTIC_KEY, Boolean(v) ? "true" : "false"),
  };
})();
