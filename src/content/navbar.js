;(function () {
  'use strict'

  // ─── Inject styles ──────────────────────────────────────────────────────────
  const style = document.createElement('style')
  style.id = 'mentari-navbar-style'
  style.textContent = `
    /* Hide the floating toggle buttons – keep expanded panels intact */
    #geminiChatbotToggle {
      display: none !important;
    }
    #token-runner-popup.collapsed {
      display: none !important;
    }

    /* Navbar icon container */
    #mentari-navbar-icons {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-right: 6px;
      flex-shrink: 0;
    }

    /* Each icon button */
    .mentari-nav-btn {
      width: 36px;
      height: 36px;
      padding: 0;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      overflow: hidden;
      transition: background 0.2s ease, transform 0.2s ease,
        box-shadow 0.2s ease;
      position: relative;
    }

    .mentari-nav-btn:hover {
      background: rgba(255, 255, 255, 0.18);
      border-color: rgba(255, 255, 255, 0.35);
      transform: scale(1.08);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
    }

    .mentari-nav-btn img {
      width: 24px;
      height: 24px;
      object-fit: contain;
      border-radius: 50%;
      display: block;
      pointer-events: none;
    }

    /* Tooltip */
    .mentari-nav-btn::after {
      content: attr(data-tooltip);
      position: absolute;
      bottom: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%);
      background: rgba(18, 18, 18, 0.9);
      color: #f0f0f0;
      font-size: 11px;
      white-space: nowrap;
      padding: 4px 8px;
      border-radius: 6px;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.15s ease;
      z-index: 100000;
    }

    .mentari-nav-btn:hover::after {
      opacity: 1;
    }

    /* Responsive adjustments */
    @media (max-width: 600px) {
      #mentari-navbar-icons {
        gap: 4px;
        margin-right: 4px;
      }
      .mentari-nav-btn {
        width: 30px;
        height: 30px;
      }
      .mentari-nav-btn img {
        width: 20px;
        height: 20px;
      }
    }
  `
  document.head.appendChild(style)

  // ─── Build icon buttons ──────────────────────────────────────────────────────

  function makeNavBtn(imgSrc, altText, tooltip, onClick) {
    const btn = document.createElement('button')
    btn.className = 'mentari-nav-btn'
    btn.setAttribute('data-tooltip', tooltip)
    btn.setAttribute('aria-label', tooltip)
    btn.setAttribute('type', 'button')

    const img = document.createElement('img')
    img.src = imgSrc
    img.alt = altText
    btn.appendChild(img)

    btn.addEventListener('click', function (e) {
      e.stopPropagation()
      onClick(e)
    })

    return btn
  }

  function createContainer() {
    const container = document.createElement('div')
    container.id = 'mentari-navbar-icons'

    // ── Mentari MOD (token tracker) ──
    const tokenBtn = makeNavBtn(
      'https://github.com/tonybaloney/vscode-pets/blob/main/media/zappy/yellow_idle_8fps.gif?raw=true',
      'Mentari MOD',
      'MENTARI MOD',
      function () {
        if (typeof window.toggleTokenPopup === 'function') {
          window.toggleTokenPopup()
        }
      }
    )

    // ── Gemini Assistant ──
    const geminiBtn = makeNavBtn(
      'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Telegram-Animated-Emojis/main/Smileys/Robot.webp',
      'Gemini',
      'Gemini Assistant',
      function () {
        const chatInterface = document.getElementById('geminiChatbot')
        if (chatInterface) {
          const isVisible = chatInterface.style.display !== 'none'
          chatInterface.style.display = isVisible ? 'none' : 'flex'
        } else {
          // Chatbot not yet created – trigger the hidden toggle to initialise it
          const toggle = document.getElementById('geminiChatbotToggle')
          if (toggle) {
            // Temporarily override display so the click handler sees it
            const prev = toggle.style.display
            toggle.style.setProperty('display', 'flex')
            toggle.click()
            toggle.style.display = prev || ''
          }
        }
      }
    )

    container.appendChild(tokenBtn)
    container.appendChild(geminiBtn)
    return container
  }

  // ─── Inject into navbar ──────────────────────────────────────────────────────

  /**
   * Try to locate the navbar toolbar and insert the icon container before the
   * rightmost interactive element (user avatar / profile button).
   * Returns true when injection succeeds.
   */
  function injectNavbarIcons() {
    if (document.getElementById('mentari-navbar-icons')) return true

    // Ordered list of selectors for the MUI toolbar / nav container
    const toolbarSelectors = [
      'header .MuiToolbar-root',
      '.MuiAppBar-root .MuiToolbar-root',
      'header [role="toolbar"]',
      'header',
      'nav',
    ]

    let toolbar = null
    for (const sel of toolbarSelectors) {
      toolbar = document.querySelector(sel)
      if (toolbar) break
    }

    if (!toolbar) return false

    const container = createContainer()

    // Prefer to insert just before the last button/avatar in the toolbar so the
    // icons land next to the profile section.
    const buttons = toolbar.querySelectorAll(
      'button, [role="button"], a[href*="profile"], a[href*="akun"]'
    )

    if (buttons.length > 0) {
      const lastBtn = buttons[buttons.length - 1]
      // Walk up until we find a direct child of `toolbar`
      let anchor = lastBtn
      while (anchor.parentElement && anchor.parentElement !== toolbar) {
        anchor = anchor.parentElement
      }
      toolbar.insertBefore(container, anchor)
    } else {
      toolbar.appendChild(container)
    }

    return true
  }

  // ─── Wait for the navbar via MutationObserver ────────────────────────────────

  function waitForNavbar() {
    // Try immediately first
    if (injectNavbarIcons()) return

    const observer = new MutationObserver(function (_mutations, obs) {
      if (injectNavbarIcons()) {
        obs.disconnect()
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })

    // Safety net: stop after 30 s to avoid memory leaks on unexpected pages
    setTimeout(function () {
      observer.disconnect()
    }, 30000)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForNavbar)
  } else {
    waitForNavbar()
  }
})()
