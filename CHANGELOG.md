# Changelog

## [6.9] - 11 April 2026

### Added

- **Haptic Feedback**: Added subtle vibration feedback for all interactive elements (buttons, tabs, toggles, navigation items, cards) using the Web Vibration API.
  - Light (30 ms) for standard taps
  - Medium (60 ms) for important/primary actions (save, submit)
  - Strong (80–50–80 ms pulse) for critical/destructive actions (delete, confirm)
- **Haptic Feedback Toggle** in Settings → Pengaturan Fitur: users can enable or disable haptic feedback at any time. The setting is persisted in `localStorage` and defaults to **enabled**.
- New utility module `src/utils/haptic.js` loaded as a content script on all supported pages; exposes `window.MentariHaptic` for programmatic use.
