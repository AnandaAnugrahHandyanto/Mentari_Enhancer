(function () {
  'use strict';

  const WRAPPER_ID = 'mentari-navbar-actions';
  const STYLES_ID = 'mentari-navbar-styles';

  function injectStyles() {
    if (document.getElementById(STYLES_ID)) return;
    const style = document.createElement('style');
    style.id = STYLES_ID;
    style.textContent = `
      /* Hide token popup when collapsed — toggle has moved to the navbar */
      #token-runner-popup.collapsed {
        display: none !important;
      }

      /* Navbar actions wrapper */
      #${WRAPPER_ID} {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-right: 8px;
      }

      /* Override all floating / draggable styles for moved elements */
      #${WRAPPER_ID} .popup-toggle,
      #${WRAPPER_ID} #geminiChatbotToggle {
        position: static !important;
        top: auto !important;
        bottom: auto !important;
        left: auto !important;
        right: auto !important;
        z-index: auto !important;
        width: 40px !important;
        height: 40px !important;
        min-width: unset !important;
        padding: 0 !important;
        border-radius: 50% !important;
        align-items: center !important;
        justify-content: center !important;
        cursor: pointer !important;
        flex-shrink: 0;
        background-color: rgba(255, 255, 255, 0.1);
        border: none;
        transition: background-color 0.2s ease, transform 0.2s ease;
        transform: none !important;
      }

      #${WRAPPER_ID} .popup-toggle:hover,
      #${WRAPPER_ID} #geminiChatbotToggle:hover {
        background-color: rgba(255, 255, 255, 0.2) !important;
        transform: scale(1.08) !important;
      }

      /* Keep images contained inside the smaller button */
      #${WRAPPER_ID} .popup-toggle img,
      #${WRAPPER_ID} #geminiChatbotToggle img {
        width: 28px !important;
        height: 28px !important;
        pointer-events: none;
      }

      /* Hide tooltip and drag handle — not needed in the navbar */
      #${WRAPPER_ID} .tooltip,
      #${WRAPPER_ID} .drag-handle {
        display: none !important;
      }

      /* Glow indicator — keep but shrink */
      #${WRAPPER_ID} .glow-point {
        width: 8px !important;
        height: 8px !important;
        right: 3px !important;
        top: 3px !important;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Returns { header, avatar, parent } if the navbar right-section is ready,
   * otherwise returns null.
   */
  function getNavbarTarget() {
    const header = document.querySelector('header');
    if (!header) return null;
    const avatar = header.querySelector('.MuiAvatar-root');
    if (!avatar) return null;
    const parent = avatar.parentElement;
    if (!parent) return null;
    return { header, avatar, parent };
  }

  /**
   * Moves the two floating toggle buttons into a wrapper div that is inserted
   * before the avatar element in the navbar.
   * Returns true when both available buttons have been moved.
   */
  function moveButtonsToNavbar() {
    const target = getNavbarTarget();
    if (!target) return false;

    const { avatar, parent } = target;

    const popupToggle = document.querySelector('#token-runner-popup .popup-toggle');
    const geminiToggle = document.getElementById('geminiChatbotToggle');

    // Nothing to move yet
    if (!popupToggle && !geminiToggle) return false;

    // Create wrapper once
    let wrapper = document.getElementById(WRAPPER_ID);
    if (!wrapper) {
      wrapper = document.createElement('div');
      wrapper.id = WRAPPER_ID;
      parent.insertBefore(wrapper, avatar);
    }

    // Move token-runner popup toggle
    if (popupToggle && !wrapper.contains(popupToggle)) {
      wrapper.appendChild(popupToggle);
    }

    // Move Gemini chatbot toggle and disable its drag handler
    if (geminiToggle && !wrapper.contains(geminiToggle)) {
      // makeDraggableVertically sets onmousedown / ontouchstart on the element;
      // nulling them out here prevents unwanted dragging inside the navbar.
      geminiToggle.onmousedown = null;
      geminiToggle.ontouchstart = null;
      wrapper.appendChild(geminiToggle);
    }

    return true;
  }

  // Inject CSS as early as possible
  injectStyles();

  // Use MutationObserver so we react as soon as each element appears in the DOM
  const observer = new MutationObserver(function () {
    const target = getNavbarTarget();
    if (!target) return;

    const popupToggle = document.querySelector('#token-runner-popup .popup-toggle');
    const geminiToggle = document.getElementById('geminiChatbotToggle');
    if (!popupToggle && !geminiToggle) return;

    moveButtonsToNavbar();

    // Disconnect once both available buttons are in the navbar
    const wrapper = document.getElementById(WRAPPER_ID);
    if (
      wrapper &&
      (!popupToggle || wrapper.contains(popupToggle)) &&
      (!geminiToggle || wrapper.contains(geminiToggle))
    ) {
      observer.disconnect();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Also attempt immediately in case the DOM is already settled
  if (document.readyState !== 'loading') {
    moveButtonsToNavbar();
  }
})();
