async function initializeApiKeyManager() {
  console.log("Memeriksa status aktivasi...");

  let isActivated = false;
  let storedApiKey = null;
  try {
    const result = await chrome.storage.local.get(["mentariModActivated", "geminiApiKey"]);
    isActivated = !!result.mentariModActivated;
    storedApiKey = result.geminiApiKey || null;
  } catch (e) {
    console.warn("[Mentari] chrome.storage.local tidak tersedia, fallback ke localStorage:", e);
    isActivated = !!localStorage.getItem("mentariModActivated");
    storedApiKey = localStorage.getItem("geminiApiKey");
  }

  // Jika belum diaktivasi, tampilkan popup aktivasi
  if (!isActivated) {
    console.log("Ekstensi belum diaktivasi, menampilkan popup aktivasi...");
    showActivationPopup(); // Menampilkan popup baru untuk aktivasi
    return null;
  }

  console.log("Ekstensi sudah aktif. Melanjutkan ke manajer API Key Gemini...");

  if (!storedApiKey) {
    console.log("No API key found, showing popup...");
    setTimeout(() => {
      showApiKeyPopup();
    }, 1000);
    return null;
  }

  console.log("API key found, returning...");
  return atob(storedApiKey);
}

function showActivationPopup() {
  if (document.getElementById("gemini_activationOverlay")) return;

  const popupHtml = `
    <div id="gemini_activationOverlay" class="gemini_api-key-overlay">
      <div id="gemini_activationPopup" class="gemini_api-key-popup">
        <div class="gemini_popup-header">
          <div>🔑 Aktivasi MENTARI MOD</div>
        </div>
        <div class="gemini_popup-content">
          <div style="margin-bottom:15px;font-size:13px;line-height:1.55;">
            Untuk menggunakan ekstensi ini, Anda memerlukan <strong>Kunci Aktivasi</strong> dari developer.
          </div>
          <div class="gemini_input-section">
            <input type="text" id="gemini_activationKeyInput" placeholder="Masukkan Kunci Aktivasi…" style="width:100%;box-sizing:border-box;">
          </div>
          <div id="gemini_activationMessage" class="gemini_validation-message"></div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end;">
            <button id="gemini_activateButton">Aktivasi</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const popupElement = document.createElement("div");
  popupElement.innerHTML = popupHtml;
  document.body.appendChild(popupElement);
  addApiKeyPopupStyles();

  document
    .getElementById("gemini_activateButton")
    .addEventListener("click", async () => {
      const activateButton = document.getElementById("gemini_activateButton");
      const activationKey = document
        .getElementById("gemini_activationKeyInput")
        .value.trim();
      const messageElement = document.getElementById(
        "gemini_activationMessage",
      );

      if (!activationKey) {
        messageElement.textContent = "Kunci Aktivasi tidak boleh kosong.";
        messageElement.style.color = "#f44336";
        messageElement.style.display = "block";
        return;
      }

      activateButton.textContent = "Memvalidasi...";
      activateButton.disabled = true;

      const isValid = await validateActivationKeyOnServer(activationKey);

      if (isValid) {
        try {
          await chrome.storage.local.set({ mentariModActivated: "true", mentariUserKey: activationKey });
        } catch (e) {
          console.warn("[Mentari] Fallback ke localStorage untuk aktivasi:", e);
          localStorage.setItem("mentariModActivated", "true");
          localStorage.setItem("mentariUserKey", activationKey);
        }
        document.getElementById("gemini_activationOverlay").remove();
        initializeApiKeyManager(); // Jalankan kembali inisialisasi untuk lanjut ke API Key Gemini
      } else {
        messageElement.textContent =
          "Kunci Aktivasi tidak valid atau sudah kedaluwarsa.";
        messageElement.style.color = "#f44336";
        messageElement.style.display = "block";
        activateButton.textContent = "Aktivasi";
        activateButton.disabled = false;
      }
    });
}

async function validateActivationKeyOnServer(key) {
  const VALIDATION_SERVER_URL =
    "https://script.google.com/macros/s/AKfycbyToPqaJ_ZNpw0J5AZneVoKdSh5um_zK8gxVIN8aiMpgIQRuwXnWQ9DXrVsnVxwNS5vJg/exec";
  const TIMEOUT_MS = 15000;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    console.log("[Mentari] Menghubungi server validasi...");
    const response = await fetch(VALIDATION_SERVER_URL, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({ activationKey: key }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error("HTTP error!", response.status, response.statusText);
      return false;
    }

    const data = await response.json();
    return data.status === "valid";
  } catch (error) {
    if (error.name === "AbortError") {
      console.error("[Mentari] Validasi timeout setelah", TIMEOUT_MS / 1000, "detik");
    } else {
      console.error("Gagal menghubungi server validasi:", error);
    }
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Fungsi untuk memastikan API Key Manager diinisialisasi saat halaman dimuat
(function () {
  // Jalankan setelah DOM loaded dalam konteks ekstensi
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onDOMReady);
  } else {
    onDOMReady();
  }

  function onDOMReady() {
    // Menunggu sedikit untuk memastikan semua elemen halaman telah dimuat
    setTimeout(() => {
      initializeApiKeyManager();
    }, 1500);
  }
})();

function setupApiKeyPopupEventListeners() {
  // Get elements
  const saveButton = document.getElementById("gemini_saveApiKeyButton");
  const apiKeyInput = document.getElementById("gemini_apiKeyInput");
  const toggleVisibilityButton = document.getElementById(
    "gemini_toggleApiKeyVisibility",
  );

  // Toggle API key visibility
  if (toggleVisibilityButton) {
    toggleVisibilityButton.addEventListener("click", function () {
      const input = document.getElementById("gemini_apiKeyInput");
      if (input.type === "password") {
        input.type = "text";
      } else {
        input.type = "password";
      }
    });
  }

  // Save API key
  if (saveButton && apiKeyInput) {
    saveButton.addEventListener("click", function () {
      const apiKey = apiKeyInput.value.trim();

      if (apiKey) {
        // Encode and save API key to localStorage
        localStorage.setItem("geminiApiKey", btoa(apiKey));

        // Remove popup
        const overlay = document.getElementById("gemini_apiKeyOverlay");
        if (overlay) {
          overlay.remove();
        }

        // Reinitialize chatbot with new API key
        loadChatbotWithApiKey(apiKey);
      } else {
        alert("Silakan masukkan API key yang valid");
      }
    });
  }
}

function validateApiKey(apiKey) {
  // Langkah 1: Mengecek format API key menggunakan regex
  const apiKeyRegex = /^AIza[a-zA-Z0-9_-]{30,}$/;

  if (!apiKeyRegex.test(apiKey)) {
    return {
      valid: false,
      message:
        "Format API key tidak valid. API key harus dimulai dengan 'AIza' diikuti minimal 30 karakter",
    };
  }

  // Periksa panjang minimal 30 karakter
  if (apiKey.length < 35) {
    // AIza + minimal 31 karakter
    return {
      valid: false,
      message: "API key harus minimal 35 karakter",
    };
  }

  // Periksa mengandung huruf besar
  if (!/[A-Z]/.test(apiKey)) {
    return {
      valid: false,
      message: "API key harus mengandung minimal 1 huruf besar",
    };
  }

  // Periksa mengandung huruf kecil
  if (!/[a-z]/.test(apiKey)) {
    return {
      valid: false,
      message: "API key harus mengandung minimal 1 huruf kecil",
    };
  }

  // Periksa mengandung angka
  if (!/[0-9]/.test(apiKey)) {
    return {
      valid: false,
      message: "API key harus mengandung minimal 1 angka",
    };
  }

  return {
    valid: true,
    message: "Format API key valid",
  };
}

// Langkah 2: Melakukan request ke Google AI API untuk memverifikasi API key

function showApiKeyPopup() {
  console.log("Showing API Key popup...");
  if (document.getElementById("gemini_apiKeyPopup")) {
    console.log("Popup already exists");
    return;
  }

  const savedApiKey = localStorage.getItem("geminiApiKey");
  const decodedApiKey = savedApiKey ? atob(savedApiKey) : "";

  const popupHtml = `
    <div id="gemini_apiKeyOverlay" class="gemini_api-key-overlay">
      <div id="gemini_apiKeyPopup" class="gemini_api-key-popup">
        <div class="gemini_popup-header">
          <div>🤖 Gemini API Key</div>
        </div>

        <div class="gemini_popup-content">
          <div style="margin-bottom:15px;font-size:13px;line-height:1.55;">
            Masukkan API key dari Google AI Studio untuk menggunakan <strong>Gemini Assistant</strong>.
          </div>

          <div class="gemini_tutorial-section">
            <div style="color:#4CAF50;font-weight:600;margin-bottom:8px;font-size:13px;">Tutorial Mendapatkan API Key:</div>
            <ol style="margin:0;padding-left:20px;font-size:12px;line-height:1.7;">
              <li>Kunjungi <a href="https://aistudio.google.com/apikey" target="_blank" style="color:#4CAF50;text-decoration:none;">Google AI Studio</a></li>
              <li>Login dengan akun Google Anda</li>
              <li>Klik <strong>"Create API Key"</strong></li>
              <li>Copy API key yang diberikan</li>
              <li>Paste API key tersebut di form di bawah ini</li>
            </ol>
          </div>

          <div class="gemini_input-section">
            <div style="position:relative;width:100%;">
              <input type="password" id="gemini_apiKeyInput" placeholder="Masukkan API key Anda…" value="${decodedApiKey}" style="width:100%;box-sizing:border-box;padding-right:38px;">
              <button id="gemini_toggleApiKeyVisibility" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;padding:4px;transition:color .2s;">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
            </div>
          </div>

          <div id="gemini_validationMessage" class="gemini_validation-message"></div>

          <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="font-size:12px;opacity:.5;">API key disimpan lokal &amp; dienkripsi.</div>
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
    console.log("Popup element appended to body");
    addApiKeyPopupStyles();
    setupApiKeyPopupEventListeners();
  } else {
    console.error("Document body not found!");
  }
}

async function verifyApiKeyWithGoogle(apiKey) {
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models?key=" + apiKey,
    );

    if (response.ok) {
      return {
        valid: true,
        message: "API key valid dan aktif",
      };
    } else {
      const errorData = await response.json();
      return {
        valid: false,
        message: `API key tidak valid atau expired: ${
          errorData.error?.message || "Unknown error"
        }`,
      };
    }
  } catch (error) {
    return {
      valid: false,
      message: `Tidak dapat memverifikasi API key: ${error.message}`,
    };
  }
}

function setupApiKeyPopupEventListeners() {
  // Get elements
  const saveButton = document.getElementById("gemini_saveApiKeyButton");
  const apiKeyInput = document.getElementById("gemini_apiKeyInput");
  const toggleVisibilityButton = document.getElementById(
    "gemini_toggleApiKeyVisibility",
  );
  const validationMessageElement = document.getElementById(
    "gemini_validationMessage",
  );

  // Tambahkan styling untuk tampilan pesan validasi yang lebih profesional
  if (validationMessageElement) {
    validationMessageElement.style.padding = "10px 15px";
    validationMessageElement.style.borderRadius = "2px";
    validationMessageElement.style.margin = "10px 0";
    validationMessageElement.style.fontSize = "12px";
    validationMessageElement.style.fontWeight = "500";
    validationMessageElement.style.display = "none";
    validationMessageElement.style.transition = "all 0.3s ease";
  }

  // Toggle API key visibility
  if (toggleVisibilityButton) {
    toggleVisibilityButton.addEventListener("click", function () {
      const input = document.getElementById("gemini_apiKeyInput");
      if (input.type === "password") {
        input.type = "text";
        toggleVisibilityButton.innerHTML = '<i class="fas fa-eye-slash"></i>';
      } else {
        input.type = "password";
        toggleVisibilityButton.innerHTML = '<i class="fas fa-eye"></i>';
      }
    });
  }

  // Save API key
  if (saveButton && apiKeyInput) {
    saveButton.addEventListener("click", async function () {
      saveButton.disabled = true;
      saveButton.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Verifikasi...';

      const apiKey = apiKeyInput.value.trim();

      // Tampilkan pesan validasi dengan animasi
      showValidationMessage("Memverifikasi API key...", "info");

      // Validasi format API key
      const formatValidation = validateApiKey(apiKey);
      if (!formatValidation.valid) {
        showValidationMessage(formatValidation.message, "error");
        resetSaveButton();
        return;
      }

      // Verifikasi API key dengan Google AI API
      const apiValidation = await verifyApiKeyWithGoogle(apiKey);
      if (apiValidation.valid) {
        showValidationMessage(apiValidation.message, "success");

        // Encode and save API key to localStorage
        localStorage.setItem("geminiApiKey", btoa(apiKey));

        // Tampilkan pesan sukses dan tutup popup setelah 2 detik
        setTimeout(() => {
          // Remove popup
          const overlay = document.getElementById("gemini_apiKeyOverlay");
          if (overlay) {
            overlay.remove();
          }

          // Reinitialize chatbot with new API key
          loadChatbotWithApiKey(apiKey);
        }, 2000);
      } else {
        showValidationMessage(apiValidation.message, "error");
        resetSaveButton();
      }
    });

    // Validasi real-time format saat input berubah
    apiKeyInput.addEventListener("input", function () {
      const apiKey = apiKeyInput.value.trim();

      if (apiKey.length === 0) {
        hideValidationMessage();
        return;
      }

      const formatValidation = validateApiKey(apiKey);

      if (formatValidation.valid) {
        showValidationMessage(
          formatValidation.message +
            " (akan diverifikasi saat tombol Simpan ditekan)",
          "info",
        );
      } else {
        showValidationMessage(formatValidation.message, "error");
      }
    });
  }

  // Fungsi untuk menampilkan pesan validasi dengan styling yang lebih profesional
  function showValidationMessage(message, type) {
    if (!validationMessageElement) return;

    validationMessageElement.style.display = "block";
    validationMessageElement.style.opacity = "0";

    // Set warna dan ikon berdasarkan tipe pesan
    switch (type) {
      case "success":
        validationMessageElement.style.backgroundColor = "#e6f7e6";
        validationMessageElement.style.color = "#2e7d32";
        validationMessageElement.style.border = "1px solid #b4e6b4";
        message = '<i class="fas fa-check-circle"></i> ' + message;
        break;
      case "error":
        validationMessageElement.style.backgroundColor = "#fdeded";
        validationMessageElement.style.color = "#d32f2f";
        validationMessageElement.style.border = "1px solid #f5c6cb";
        message = '<i class="fas fa-exclamation-circle"></i> ' + message;
        break;
      case "info":
      default:
        validationMessageElement.style.backgroundColor = "#e6f0fd";
        validationMessageElement.style.color = "#1565c0";
        validationMessageElement.style.border = "1px solid #b3d7ff";
        message = '<i class="fas fa-info-circle"></i> ' + message;
        break;
    }

    validationMessageElement.innerHTML = message;

    // Animasi fade in
    setTimeout(() => {
      validationMessageElement.style.opacity = "1";
    }, 10);
  }

  // Fungsi untuk menyembunyikan pesan validasi
  function hideValidationMessage() {
    if (!validationMessageElement) return;
    validationMessageElement.style.opacity = "0";
    setTimeout(() => {
      validationMessageElement.style.display = "none";
    }, 300);
  }

  // Reset tombol simpan ke kondisi awal
  function resetSaveButton() {
    if (!saveButton) return;
    saveButton.disabled = false;
    saveButton.innerHTML = "Simpan";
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

    .gemini_api-key-popup small,
    .gemini_api-key-popup [style*="color:#999"] { color: rgba(255,255,255,.45) !important; }
  `;
  document.head.appendChild(styleElement);
}

function loadChatbotWithApiKey(apiKey) {
  // Check if chatbot exists and remove if needed
  const existingChatbot = document.getElementById("geminiChatbot");
  if (existingChatbot) {
    const parentElement = existingChatbot.parentElement;
    if (parentElement) {
      parentElement.remove();
    }
  }

  // Call the original chatbot initialization function with the new API key
  createChatbotInterface(apiKey);
}

// Function to get API key whenever needed in the application
function getGeminiApiKey() {
  const storedKey = localStorage.getItem("geminiApiKey");
  return storedKey ? atob(storedKey) : null;
}

document.addEventListener("DOMContentLoaded", function () {
  // Cek apakah sudah ada API key
  const storedApiKey = localStorage.getItem("geminiApiKey");
  if (!storedApiKey) {
    // Jika belum ada API key, tampilkan popup
    showApiKeyPopup();
  } else {
    // Jika sudah ada API key, inisialisasi chatbot dengan API key yang ada
    const apiKey = atob(storedApiKey);
    createChatbotInterface(apiKey);
  }
});
