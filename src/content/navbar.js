;(function () {
  'use strict'

  // ─── Styles ──────────────────────────────────────────────────────────────────
  const style = document.createElement('style')
  style.id = 'mentari-navbar-style'
  style.textContent = `
    /* ── Hide the now-empty collapsed token popup (trigger moved to navbar) ── */
    #token-runner-popup.collapsed {
      display: none !important;
    }

    /* ── Navbar icon container ──────────────────────────────────────────────── */
    #mentari-navbar-icons {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-right: 6px;
      flex-shrink: 0;
    }

    /* ── Reset the moved chatbot-toggle so it behaves as an inline nav item ─── */
    #mentari-navbar-icons .chatbot-toggle {
      position: static !important;
      bottom: auto !important;
      right: auto !important;
      top: auto !important;
      left: auto !important;
      width: 36px !important;
      height: 36px !important;
      border-radius: 50% !important;
      background: rgba(255, 255, 255, 0.08) !important;
      border: 1px solid rgba(255, 255, 255, 0.15) !important;
      backdrop-filter: blur(8px) !important;
      -webkit-backdrop-filter: blur(8px) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25) !important;
      cursor: pointer !important;
      flex-shrink: 0 !important;
      z-index: auto !important;
      transition: background 0.2s ease, transform 0.2s ease,
        box-shadow 0.2s ease !important;
      display: flex !important;
    }

    #mentari-navbar-icons .chatbot-toggle:hover {
      background: rgba(255, 255, 255, 0.18) !important;
      border-color: rgba(255, 255, 255, 0.35) !important;
      transform: scale(1.08) !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
    }

    #mentari-navbar-icons .chatbot-toggle img {
      width: 24px !important;
      height: 24px !important;
    }

    /* ── Reset the moved popup-toggle so it behaves as an inline nav item ─── */
    #mentari-navbar-icons .popup-toggle {
      position: static !important;
      top: auto !important;
      left: auto !important;
      width: 36px !important;
      height: 36px !important;
      border-radius: 50% !important;
      background: rgba(255, 255, 255, 0.08) !important;
      border: 1px solid rgba(255, 255, 255, 0.15) !important;
      backdrop-filter: blur(8px) !important;
      -webkit-backdrop-filter: blur(8px) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25) !important;
      cursor: pointer !important;
      z-index: auto !important;
      transition: background 0.2s ease, transform 0.2s ease,
        box-shadow 0.2s ease !important;
    }

    #mentari-navbar-icons .popup-toggle:hover {
      background: rgba(255, 255, 255, 0.18) !important;
      border-color: rgba(255, 255, 255, 0.35) !important;
      transform: scale(1.08) !important;
    }

    #mentari-navbar-icons .popup-toggle img {
      width: 24px !important;
      height: 24px !important;
    }

    /* ── Hide chatbot tooltip and drag handle when inside navbar ─────────── */
    #mentari-navbar-icons .tooltip,
    #mentari-navbar-icons .drag-handle {
      display: none !important;
    }

    /* ── Responsive ──────────────────────────────────────────────────────── */
    @media (max-width: 600px) {
      #mentari-navbar-icons {
        gap: 4px;
        margin-right: 4px;
      }

      #mentari-navbar-icons .chatbot-toggle,
      #mentari-navbar-icons .popup-toggle {
        width: 30px !important;
        height: 30px !important;
      }

      #mentari-navbar-icons .chatbot-toggle img,
      #mentari-navbar-icons .popup-toggle img {
        width: 20px !important;
        height: 20px !important;
      }
    }
  `
  document.head.appendChild(style)

  // ─── Find the AppBar toolbar and avatar anchor ────────────────────────────────
  /**
   * Returns { toolbar, anchor } where:
   *  - toolbar: the MUI toolbar element inside the fixed AppBar
   *  - anchor:  the direct child of toolbar that contains the user avatar,
   *             or null (icons are appended at the end)
   *
   * We explicitly require `.MuiAppBar-root` so we never accidentally match a
   * secondary `<header>` or toolbar inside the main content area.
   */
  function findAppBarTarget() {
    const appBar = document.querySelector('.MuiAppBar-root')
    if (!appBar) return null

    // Prefer the Toolbar inside the AppBar; fall back to the AppBar itself.
    const toolbar =
      appBar.querySelector('.MuiToolbar-root') ||
      appBar.querySelector('[role="toolbar"]') ||
      appBar

    // Locate the user avatar to use as an insertion anchor.
    const avatar = toolbar.querySelector('.MuiAvatar-root')
    let anchor = null

    if (avatar) {
      // Walk up until we find the direct child of toolbar that contains the avatar.
      anchor = avatar
      while (anchor.parentElement && anchor.parentElement !== toolbar) {
        anchor = anchor.parentElement
      }
    }

    return { toolbar, anchor }
  }

  // ─── Move floating elements into the navbar ───────────────────────────────────
  function moveFloatingElements() {
    // Bail if already done.
    if (document.getElementById('mentari-navbar-icons')) return true

    // Require both the AppBar AND at least one floating element to be present.
    const target = findAppBarTarget()
    if (!target) return false

    const geminiToggle = document.getElementById('geminiChatbotToggle')
    const tokenPopup = document.getElementById('token-runner-popup')
    const tokenToggle = tokenPopup
      ? tokenPopup.querySelector('.popup-toggle')
      : null

    if (!geminiToggle && !tokenToggle) return false

    const { toolbar, anchor } = target

    // Build the wrapper container.
    const navContainer = document.createElement('div')
    navContainer.id = 'mentari-navbar-icons'

    // Move .popup-toggle (MENTARI MOD) first so it appears leftmost of the two.
    // Moving only the inner toggle keeps #token-runner-popup in the body so its
    // expanded panel continues to work with position:fixed as before.
    if (tokenToggle) {
      navContainer.appendChild(tokenToggle)
    }

    // Move #geminiChatbotToggle (Gemini) — all its event listeners travel with it.
    if (geminiToggle) {
      // Ensure the element is visible now that it lives in the navbar.
      geminiToggle.style.removeProperty('display')
      navContainer.appendChild(geminiToggle)
    }

    // Insert the container before the avatar anchor (or at the end of the toolbar).
    toolbar.insertBefore(navContainer, anchor)

    return true
  }

  // ─── Wait for DOM via MutationObserver ────────────────────────────────────────
  function waitForElements() {
    if (moveFloatingElements()) return

    const observer = new MutationObserver(function (_mutations, obs) {
      if (moveFloatingElements()) {
        obs.disconnect()
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })

    // Safety net: disconnect after 30 s to avoid leaks on unexpected pages.
    const OBSERVER_TIMEOUT_MS = 30000
    setTimeout(function () {
      observer.disconnect()
    }, OBSERVER_TIMEOUT_MS)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForElements)
  } else {
    waitForElements()
  }
})()
