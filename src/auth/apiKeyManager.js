function sendBgMessage(message) {
  return new Promise((resolve) => {
    if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.sendMessage) {
      resolve({ ok: false, error: "Extension runtime tidak tersedia." });
      return;
    }
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { ok: false, error: "Tidak ada respons dari background." });
    });
  });
}

(function cleanupLegacyLocalStorage() {
  try {
    localStorage.removeItem("mentariModActivated");
    localStorage.removeItem("mentariUserKey");
    localStorage.removeItem("geminiApiKey");
  } catch {}
})();

async function initializeApiKeyManager() {
  const session = await sendBgMessage({ type: "MM_CHECK_SESSION" });

  if (!session.ok) {
    showActivationPopup(session.code === "UPDATE_REQUIRED" ? session.message : null);
    return false;
  }

  const keyStatus = await sendBgMessage({ type: "MM_GET_GEMINI_KEY_STATUS" });
  if (!keyStatus.ok || !keyStatus.hasKey) {
    setTimeout(() => {
      showApiKeyPopup();
    }, 800);
    return false;
  }

  if (typeof createChatbotInterface === "function") {
    createChatbotInterface();
  }
  return true;
}

function showActivationPopup(initialMessage = null) {
  if (document.getElementById("gemini_activationOverlay")) return;

  const popupHtml = `
    <div id="gemini_activationOverlay" class="gemini_api-key-overlay">
      <div id="gemini_activationPopup" class="gemini_api-key-popup">
        <div class="gemini_popup-header">
          <div>🔑 Aktivasi MENTARI MOD</div>
        </div>
        <div class="gemini_popup-content">
          <div style="margin-bottom:15px;font-size:13px;line-height:1.55;">
            Untuk menggunakan ekstensi ini, Anda memerlukan <strong>Kunci Aktivasi</strong> yang valid dari developer.
          </div>
          <div class="gemini_input-section">
            <input type="text" id="gemini_activationKeyInput" placeholder="Masukkan Kunci Aktivasi…" autocomplete="off" style="width:100%;box-sizing:border-box;">
          </div>
          <div id="gemini_activationMessage" class="gemini_validation-message"></div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end;">
            <button id="gemini_activateButton">Aktivasi</button>
          </div>
          <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08);text-align:center;">
            <div style="font-size:12px;color:rgba(255,255,255,.55);margin-bottom:10px;">
              Belum punya kunci aktivasi? Hubungi developer:
            </div>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
              <a href="https://instagram.com/nando_fiingerstyle" target="_blank" rel="noopener noreferrer" class="mm-social-btn mm-ig">Instagram</a>
              <a href="https://t.me/Savarez77" target="_blank" rel="noopener noreferrer" class="mm-social-btn mm-tg">Telegram</a>
              <a href="https://github.com/AnandaAnugrahHandyanto" target="_blank" rel="noopener noreferrer" class="mm-social-btn mm-gh">GitHub</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const popupElement = document.createElement("div");
  popupElement.innerHTML = popupHtml;
  document.body.appendChild(popupElement);
  addApiKeyPopupStyles();

  const messageElement = document.getElementById("gemini_activationMessage");
  if (initialMessage && messageElement) {
    messageElement.textContent = initialMessage;
    messageElement.style.color = "#f44336";
    messageElement.style.display = "block";
  }

  document
    .getElementById("gemini_activateButton")
    .addEventListener("click", async () => {
      const activateButton = document.getElementById("gemini_activateButton");
      const activationKey = document
        .getElementById("gemini_activationKeyInput")
        .value.trim();

      if (!activationKey) {
        messageElement.textContent = "Kunci Aktivasi tidak boleh kosong.";
        messageElement.style.color = "#f44336";
        messageElement.style.display = "block";
        return;
      }

      activateButton.textContent = "Memvalidasi...";
      activateButton.disabled = true;

      const result = await sendBgMessage({
        type: "MM_ACTIVATE",
        activationKey,
      });

      if (result.ok) {
        const overlay = document.getElementById("gemini_activationOverlay");
        if (overlay) overlay.remove();
        initializeApiKeyManager();
      } else {
        messageElement.textContent =
          result.message || "Kunci Aktivasi tidak valid atau sudah kedaluwarsa.";
        messageElement.style.color = "#f44336";
        messageElement.style.display = "block";
        activateButton.textContent = "Aktivasi";
        activateButton.disabled = false;
      }
    });
}

function validateApiKey(apiKey) {
  if (!apiKey || apiKey.length < 20) {
    return {
      valid: false,
      message: "API key terlalu pendek (minimal 20 karakter).",
    };
  }

  if (/\s/.test(apiKey)) {
    return {
      valid: false,
      message: "API key tidak boleh mengandung spasi.",
    };
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(apiKey)) {
    return {
      valid: false,
      message: "Format API key mengandung karakter yang tidak valid.",
    };
  }

  return {
    valid: true,
    message: "Format API key valid",
  };
}

function showApiKeyPopup() {
  if (document.getElementById("gemini_apiKeyPopup")) return;

  const popupHtml = `
    <div id="gemini_apiKeyOverlay" class="gemini_api-key-overlay">
      <div id="gemini_apiKeyPopup" class="gemini_api-key-popup">
        <div class="gemini_popup-header">
          <div>🤖 Gemini API Key (BYOK)</div>
        </div>

        <div class="gemini_popup-content">
          <div style="margin-bottom:15px;font-size:13px;line-height:1.55;">
            Masukkan API key pribadi Anda dari Google AI Studio untuk menggunakan <strong>Gemini Assistant</strong>.
          </div>

          <div class="gemini_tutorial-section">
            <div style="color:#4CAF50;font-weight:600;margin-bottom:8px;font-size:13px;">Tutorial Mendapatkan API Key:</div>
            <ol style="margin:0;padding-left:20px;font-size:12px;line-height:1.7;">
              <li>Kunjungi <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:#4CAF50;text-decoration:none;">Google AI Studio</a></li>
              <li>Login dengan akun Google Anda</li>
              <li>Klik <strong>"Create API Key"</strong></li>
              <li>Copy API key yang diberikan</li>
              <li>Paste API key tersebut di form di bawah ini</li>
            </ol>
          </div>

          <div class="gemini_input-section">
            <div style="position:relative;width:100%;">
              <input type="password" id="gemini_apiKeyInput" placeholder="Masukkan API key Anda…" autocomplete="off" style="width:100%;box-sizing:border-box;padding-right:38px;">
              <button id="gemini_toggleApiKeyVisibility" type="button" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;padding:4px;transition:color .2s;">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
            </div>
          </div>

          <div id="gemini_validationMessage" class="gemini_validation-message"></div>

          <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="font-size:12px;opacity:.5;">Disimpan aman di storage ekstensi (terisolasi dari halaman web).</div>
            <button id="gemini_saveApiKeyButton">Simpan</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const popupElement = document.createElement("div");
  popupElement.innerHTML = popupHtml;

  if (document.body) {
    document.body.appendChild(popupElement);
    addApiKeyPopupStyles();
    setupApiKeyPopupEventListeners();
  }
}

function setupApiKeyPopupEventListeners() {
  const saveButton = document.getElementById("gemini_saveApiKeyButton");
  const apiKeyInput = document.getElementById("gemini_apiKeyInput");
  const toggleVisibilityButton = document.getElementById("gemini_toggleApiKeyVisibility");
  const validationMessageElement = document.getElementById("gemini_validationMessage");

  if (validationMessageElement) {
    validationMessageElement.style.padding = "10px 15px";
    validationMessageElement.style.borderRadius = "2px";
    validationMessageElement.style.margin = "10px 0";
    validationMessageElement.style.fontSize = "12px";
    validationMessageElement.style.fontWeight = "500";
    validationMessageElement.style.display = "none";
    validationMessageElement.style.transition = "all 0.3s ease";
  }

  if (toggleVisibilityButton && apiKeyInput) {
    toggleVisibilityButton.addEventListener("click", function () {
      apiKeyInput.type = apiKeyInput.type === "password" ? "text" : "password";
    });
  }

  function showValidationMessage(message, type) {
    if (!validationMessageElement) return;
    validationMessageElement.style.display = "block";
    validationMessageElement.style.opacity = "0";

    if (type === "success") {
      validationMessageElement.style.backgroundColor = "#e6f7e6";
      validationMessageElement.style.color = "#2e7d32";
      validationMessageElement.style.border = "1px solid #b4e6b4";
    } else if (type === "error") {
      validationMessageElement.style.backgroundColor = "#fdeded";
      validationMessageElement.style.color = "#d32f2f";
      validationMessageElement.style.border = "1px solid #f5c6cb";
    } else {
      validationMessageElement.style.backgroundColor = "#e6f0fd";
      validationMessageElement.style.color = "#1565c0";
      validationMessageElement.style.border = "1px solid #b3d7ff";
    }

    validationMessageElement.textContent = message;
    setTimeout(() => {
      validationMessageElement.style.opacity = "1";
    }, 10);
  }

  function hideValidationMessage() {
    if (!validationMessageElement) return;
    validationMessageElement.style.opacity = "0";
    setTimeout(() => {
      validationMessageElement.style.display = "none";
    }, 300);
  }

  function resetSaveButton() {
    if (!saveButton) return;
    saveButton.disabled = false;
    saveButton.textContent = "Simpan";
  }

  if (saveButton && apiKeyInput) {
    saveButton.addEventListener("click", async function () {
      saveButton.disabled = true;
      saveButton.textContent = "Verifikasi...";

      const apiKey = apiKeyInput.value.trim();
      showValidationMessage("Memverifikasi API key melalui server...", "info");

      const formatValidation = validateApiKey(apiKey);
      if (!formatValidation.valid) {
        showValidationMessage(formatValidation.message, "error");
        resetSaveButton();
        return;
      }

      const apiValidation = await sendBgMessage({
        type: "MM_SAVE_GEMINI_KEY",
        apiKey,
      });

      if (apiValidation.ok) {
        showValidationMessage(apiValidation.message || "API key valid dan disimpan.", "success");
        setTimeout(() => {
          const overlay = document.getElementById("gemini_apiKeyOverlay");
          if (overlay) overlay.remove();
          loadChatbotWithApiKey();
        }, 1200);
      } else {
        showValidationMessage(apiValidation.message || "Gagal memverifikasi API key.", "error");
        resetSaveButton();
        if (apiValidation.code === "UNAUTHORIZED" || apiValidation.code === "LICENSE_REVOKED") {
          const overlay = document.getElementById("gemini_apiKeyOverlay");
          if (overlay) overlay.remove();
          showActivationPopup(apiValidation.message);
        }
      }
    });

    apiKeyInput.addEventListener("input", function () {
      const apiKey = apiKeyInput.value.trim();
      if (apiKey.length === 0) {
        hideValidationMessage();
        return;
      }
      const formatValidation = validateApiKey(apiKey);
      if (formatValidation.valid) {
        showValidationMessage(
          formatValidation.message + " (akan diverifikasi saat tombol Simpan ditekan)",
          "info",
        );
      } else {
        showValidationMessage(formatValidation.message, "error");
      }
    });
  }
}

function addApiKeyPopupStyles() {
  if (document.getElementById("mm-apikey-styles")) return;
  const styleElement = document.createElement("style");
  styleElement.id = "mm-apikey-styles";
  styleElement.textContent = `
    @keyframes mm-ak-overlayIn { from { opacity:0 } to { opacity:1 } }
    @keyframes mm-ak-cardIn    { from { opacity:0; transform:translateY(20px) scale(.97) } to { opacity:1; transform:translateY(0) scale(1) } }

    .gemini_api-key-overlay {
      position: fixed;
      inset: 0;
      background: rgba(5, 5, 12, 0.75);
      backdrop-filter: blur(14px) saturate(160%);
      -webkit-backdrop-filter: blur(14px) saturate(160%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000000;
      animation: mm-ak-overlayIn .3s ease;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    .gemini_api-key-popup {
      min-width: 320px;
      max-width: 440px;
      width: calc(100% - 48px);
      background: rgba(18, 18, 28, 0.90);
      backdrop-filter: blur(28px) saturate(180%);
      -webkit-backdrop-filter: blur(28px) saturate(180%);
      color: #f0f0f0;
      border-radius: 18px;
      box-shadow: 0 28px 70px rgba(0,0,0,.65),
                  0 0 0 1px rgba(255,255,255,.08),
                  inset 0 1px 0 rgba(255,255,255,.10);
      font-size: 13px;
      border: 1px solid rgba(255,255,255,.10);
      overflow: hidden;
      animation: mm-ak-cardIn .35s cubic-bezier(.22,1,.36,1);
      position: relative;
    }

    .gemini_api-key-popup::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse 150% 70% at 50% -10%, rgba(76,175,80,.12) 0%, transparent 60%);
      pointer-events: none;
    }

    .gemini_popup-header {
      padding: 16px 20px;
      background: rgba(255,255,255,.04);
      border-bottom: 1px solid rgba(255,255,255,.08);
      font-size: 15px;
      font-weight: 700;
    }

    .gemini_popup-content {
      padding: 18px 20px 20px;
    }

    .gemini_popup-content > div:first-child {
      color: rgba(255,255,255,.55) !important;
    }

    .gemini_tutorial-section {
      background: rgba(255,255,255,.04);
      border-radius: 10px;
      padding: 14px 16px;
      margin: 14px 0;
      border: 1px solid rgba(255,255,255,.08);
    }

    .gemini_input-section {
      margin: 14px 0;
    }

    .gemini_input-section input {
      width: 100% !important;
      padding: 10px 36px 10px 12px !important;
      background: rgba(0,0,0,.35) !important;
      border: 1px solid rgba(255,255,255,.12) !important;
      border-radius: 10px !important;
      color: #fff !important;
      font-size: 13px !important;
      box-sizing: border-box;
      transition: border-color .2s, box-shadow .2s;
    }

    .gemini_input-section input:focus {
      outline: none !important;
      border-color: #4CAF50 !important;
      box-shadow: 0 0 0 3px rgba(76,175,80,.20) !important;
    }

    .gemini_input-section button {
      color: rgba(255,255,255,.55) !important;
    }
    .gemini_input-section button:hover {
      color: #fff !important;
    }

    .gemini_validation-message {
      margin: 10px 0;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 12px;
      display: none;
      transition: all .3s ease;
    }

    #gemini_saveApiKeyButton, #gemini_activateButton {
      background: linear-gradient(135deg, #4CAF50, #2e7d32) !important;
      color: #fff !important;
      border: none !important;
      border-radius: 10px !important;
      padding: 10px 20px !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: transform .18s, box-shadow .18s !important;
      box-shadow: 0 4px 16px rgba(76,175,80,.35) !important;
    }

    #gemini_saveApiKeyButton:hover, #gemini_activateButton:hover {
      transform: translateY(-2px) !important;
      box-shadow: 0 8px 22px rgba(76,175,80,.45) !important;
    }

    #gemini_saveApiKeyButton:disabled, #gemini_activateButton:disabled {
      opacity: .65 !important;
      transform: none !important;
    }

    .gemini_tutorial-section a:hover {
      text-decoration: underline;
    }

    .mm-social-btn {
      display: inline-flex;
      align-items: center;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      color: #fff !important;
      text-decoration: none !important;
      transition: transform .15s, opacity .15s;
    }
    .mm-social-btn:hover { transform: translateY(-1px); opacity: .9; }
    .mm-wa { background: #25D366; }
    .mm-ig { background: linear-gradient(135deg, #f09433, #dc2743, #bc1888); }
    .mm-tg { background: #229ED9; }
    .mm-gh { background: #333; border: 1px solid rgba(255,255,255,.15); }
  `;
  document.head.appendChild(styleElement);
}

function loadChatbotWithApiKey() {
  const existingChatbot = document.getElementById("geminiChatbot");
  if (existingChatbot && existingChatbot.parentElement) {
    existingChatbot.parentElement.remove();
  }
  if (typeof createChatbotInterface === "function") {
    createChatbotInterface();
  }
}

(function () {
  function onDOMReady() {
    setTimeout(() => {
      initializeApiKeyManager();
    }, 1000);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onDOMReady);
  } else {
    onDOMReady();
  }
})();
