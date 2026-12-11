import { createChatController, getLocalGreeting } from "./chat.js";
import { createMusicStudio } from "./music.js";
import { createGamesStudio } from "./games.js";

const api = window.__LUMINA_STANDALONE_API__ || {
  async request(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  },
  bootstrap(offset = 0) {
    return this.request(`/api/bootstrap?offset=${offset}`);
  },
  updateProfile(patch) {
    return this.request("/api/profile", {
      method: "POST",
      body: JSON.stringify(patch)
    });
  },
  submitCheckIn(payload) {
    return this.request("/api/checkin", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  toggleQuote(quote) {
    return this.request("/api/quotes/toggle", {
      method: "POST",
      body: JSON.stringify(quote)
    });
  },
  sendChat(payload) {
    return this.request("/api/chat", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  deleteConversation(id) {
    return this.request(`/api/conversations/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
  },
  testGemini(payload) {
    return this.request("/api/test-gemini", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }
};

const state = {
  profile: {
    username: "Friend",
    hasCustomizedName: false,
    theme: "dark",
    persona: "companion",
    provider: "lumina-builtin"
  },
  serverHasGemini: false,
  hasLocalApk: false,
  githubReleasesUrl: "https://github.com/Monish0502/Lumina-AI/releases/latest",
  daily: null,
  todayCheckIn: null,
  streak: 0,
  recentCheckIns: [],
  savedQuotes: [],
  allQuotes: [],
  conversations: [],
  activeConversationId: null,
  inspirationOffset: 0,
  quoteFilter: "saved"
};

const els = {
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  sidebarCloseBtn: document.getElementById("sidebar-close-btn"),
  navItems: document.querySelectorAll(".nav-item[data-view]"),
  views: document.querySelectorAll(".view"),
  topbarGamesBtn: document.getElementById("topbar-games-btn"),
  topbarGreetingBtn: document.getElementById("topbar-greeting-btn"),
  topbarGreetingText: document.getElementById("topbar-greeting-text"),
  enginePill: document.getElementById("engine-pill"),
  personaSelect: document.getElementById("persona-select"),
  sidebarUsername: document.getElementById("sidebar-username"),
  sidebarAvatar: document.getElementById("sidebar-avatar"),
  sidebarStreak: document.getElementById("sidebar-streak"),
  heroStreakCount: document.getElementById("hero-streak-count"),
  greetingIcon: document.getElementById("greeting-icon"),
  greetingPeriodLabel: document.getElementById("greeting-period-label"),
  greetingHeadline: document.getElementById("greeting-headline"),
  greetingSubnote: document.getElementById("greeting-subnote"),
  inlineEditNameBtn: document.getElementById("inline-edit-name-btn"),
  inlineEditNameLabel: document.getElementById("inline-edit-name-label"),
  quickNameBar: document.getElementById("quick-name-bar"),
  quickNameInput: document.getElementById("quick-name-input"),
  quickNameDismiss: document.getElementById("quick-name-dismiss"),
  dailySloganText: document.getElementById("daily-slogan-text"),
  dailyQuoteTag: document.getElementById("daily-quote-tag"),
  dailyQuoteText: document.getElementById("daily-quote-text"),
  dailyQuoteAuthor: document.getElementById("daily-quote-author"),
  dailyBuddyPrompt: document.getElementById("daily-buddy-prompt"),
  refreshInspirationBtn: document.getElementById("refresh-inspiration-btn"),
  saveQuoteBtn: document.getElementById("save-quote-btn"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  themeIconSun: document.getElementById("theme-icon-sun"),
  themeIconMoon: document.getElementById("theme-icon-moon"),
  openProfileBtn: document.getElementById("open-profile-btn"),
  settingsModal: document.getElementById("settings-modal"),
  closeSettingsBtn: document.getElementById("close-settings-btn"),
  cancelSettingsBtn: document.getElementById("cancel-settings-btn"),
  settingsForm: document.getElementById("settings-form"),
  settingsUsername: document.getElementById("settings-username"),
  settingsTheme: document.getElementById("settings-theme"),
  settingsProvider: document.getElementById("settings-provider"),
  serverGeminiNote: document.getElementById("server-gemini-note"),
  externalKeyFields: document.getElementById("external-key-fields"),
  settingsApikey: document.getElementById("settings-apikey"),
  settingsModelPreset: document.getElementById("settings-model-preset"),
  settingsModel: document.getElementById("settings-model"),
  testGeminiBtn: document.getElementById("test-gemini-btn"),
  geminiTestStatus: document.getElementById("gemini-test-status"),
  toast: document.getElementById("toast"),
  wellnessStreakVal: document.getElementById("wellness-streak-val"),
  wellnessTodayMood: document.getElementById("wellness-today-mood"),
  wellnessTodayNote: document.getElementById("wellness-today-note"),
  wellnessSavedCount: document.getElementById("wellness-saved-count"),
  checkinHistoryList: document.getElementById("checkin-history-list"),
  quotesGallery: document.getElementById("quotes-gallery"),
  quoteFilterTabs: document.querySelectorAll(".filter-chip[data-quote-filter]"),
  wellnessNewQuoteBtn: document.getElementById("wellness-new-quote-btn"),
  openDownloadBtn: document.getElementById("open-download-btn"),
  downloadModal: document.getElementById("download-modal"),
  closeDownloadBtn: document.getElementById("close-download-btn"),
  downloadApkLink: document.getElementById("download-apk-link"),
  downloadApkDesc: document.getElementById("download-apk-desc"),
  pwaInstallBtn: document.getElementById("pwa-install-btn"),
  pwaInstallHint: document.getElementById("pwa-install-hint")
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 2600);
}

function switchView(viewName) {
  els.navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.view === viewName));
  els.views.forEach((v) => v.classList.toggle("active", v.id === `view-${viewName}`));
  closeMobileSidebar();
}

function openMobileSidebar() {
  els.sidebar.classList.add("open");
  els.sidebarBackdrop.classList.add("visible");
}

function closeMobileSidebar() {
  els.sidebar.classList.remove("open");
  els.sidebarBackdrop.classList.remove("visible");
}

function applyTheme(theme) {
  const clean = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", clean);
  els.themeIconSun.classList.toggle("hidden", clean === "dark");
  els.themeIconMoon.classList.toggle("hidden", clean === "light");
}

function renderGreetingAndProfile() {
  const greeting = getLocalGreeting(state.profile.username, new Date());
  els.greetingIcon.textContent = greeting.icon;
  els.greetingPeriodLabel.textContent = greeting.badge;
  els.greetingHeadline.textContent = greeting.headline;
  els.greetingSubnote.textContent = greeting.subNote;
  els.topbarGreetingText.textContent = greeting.headline;

  const displayName = state.profile.username || "Friend";
  els.sidebarUsername.textContent = displayName;
  els.sidebarAvatar.textContent = displayName.charAt(0).toUpperCase();

  const streakLabel = `${state.streak} day streak`;
  els.sidebarStreak.textContent = streakLabel;
  els.heroStreakCount.textContent = String(state.streak);

  els.personaSelect.value = state.profile.persona || "companion";
  const hasUserGemini =
    state.profile.provider === "gemini" && Boolean(localStorage.getItem("lumina_api_key"));
  const geminiLive = state.serverHasGemini || hasUserGemini;
  const providerNames = {
    "lumina-builtin": state.serverHasGemini ? "✨ Gemini AI" : "Smart Engine",
    gemini: "✨ Gemini AI",
    openai: "OpenAI API"
  };
  els.enginePill.textContent = providerNames[state.profile.provider] || "Smart Engine";
  els.enginePill.classList.toggle("gemini-active", geminiLive);

  els.inlineEditNameLabel.textContent = state.profile.hasCustomizedName
    ? "Edit Name"
    : "Personalize Name";

  const dismissed = sessionStorage.getItem("lumina_name_prompt_dismissed") === "1";
  els.quickNameBar.classList.toggle("hidden", state.profile.hasCustomizedName || dismissed);
}

function renderDailyInspiration() {
  if (!state.daily) return;
  els.dailySloganText.textContent = state.daily.slogan;
  els.dailyQuoteTag.textContent = state.daily.quote.tag || "Inspiration";
  els.dailyQuoteText.textContent = `“${state.daily.quote.text}”`;
  els.dailyQuoteAuthor.textContent = `— ${state.daily.quote.author}`;
  els.dailyBuddyPrompt.textContent = state.daily.buddyQuestion;

  const isSaved = state.savedQuotes.some((q) => q.text === state.daily.quote.text);
  els.saveQuoteBtn.classList.toggle("saved", isSaved);
  els.saveQuoteBtn.textContent = isSaved ? "♥ Saved" : "♡ Save";
}

function renderWellnessView(chatController) {
  els.wellnessStreakVal.textContent = `${state.streak} ${state.streak === 1 ? "Day" : "Days"}`;
  els.wellnessTodayMood.textContent = state.todayCheckIn?.mood || "Not logged yet";
  els.wellnessTodayNote.textContent = state.todayCheckIn
    ? `Checked in on ${state.todayCheckIn.dateKey}`
    : "Reply to today's check-in in AI Chat";
  els.wellnessSavedCount.textContent = String(state.savedQuotes.length);

  // Recent Check-Ins
  els.checkinHistoryList.innerHTML = "";
  if (!state.recentCheckIns.length) {
    els.checkinHistoryList.innerHTML =
      '<div class="history-item">No daily check-ins yet. Answer Lumina\'s daily buddy question in AI Chat!</div>';
  } else {
    for (const item of state.recentCheckIns) {
      const div = document.createElement("div");
      div.className = "history-item";
      div.innerHTML = `<strong>${item.mood}</strong> <span style="float:right;opacity:0.65;font-size:0.78rem;">${item.dateKey}</span>`;
      els.checkinHistoryList.appendChild(div);
    }
  }

  // Quotes Gallery
  const list = state.quoteFilter === "saved" ? state.savedQuotes : state.allQuotes;
  els.quotesGallery.innerHTML = "";
  if (!list.length) {
    els.quotesGallery.innerHTML =
      '<div class="quote-gallery-item">No saved quotes yet — click "♡ Save" on any quote or browse "All Curated Quotes"!</div>';
    return;
  }

  for (const q of list) {
    const isSaved = state.savedQuotes.some((sq) => sq.text === q.text);
    const card = document.createElement("div");
    card.className = "quote-gallery-item";
    card.innerHTML = `
      <p style="margin:0 0 6px;font-style:italic;">“${q.text}”</p>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <small style="opacity:0.75;">— ${q.author}</small>
        <div style="display:flex;gap:6px;">
          <button type="button" class="mini-action-btn ${isSaved ? "saved" : ""}" data-toggle-q>${isSaved ? "♥ Saved" : "♡ Save"}</button>
          <button type="button" class="mini-action-btn" data-ask-q>Reflect in Chat</button>
        </div>
      </div>
    `;
    card.querySelector("[data-toggle-q]").addEventListener("click", async () => {
      const res = await api.toggleQuote(q);
      state.savedQuotes = res.savedQuotes;
      renderDailyInspiration();
      renderWellnessView(chatController);
    });
    card.querySelector("[data-ask-q]").addEventListener("click", () => {
      switchView("chat");
      chatController.sendMessage(`Let's reflect on this quote: "${q.text}" — ${q.author}`);
    });
    els.quotesGallery.appendChild(card);
  }
}

function openSettingsModal() {
  els.settingsUsername.value = state.profile.username || "Friend";
  els.settingsTheme.value = state.profile.theme || "dark";
  els.settingsProvider.value = state.profile.provider || "lumina-builtin";
  els.settingsApikey.value = localStorage.getItem("lumina_api_key") || "";
  const savedModel = localStorage.getItem("lumina_model") || "gemini-2.5-flash";
  const presetOptions = [...els.settingsModelPreset.options].map((o) => o.value);
  if (presetOptions.includes(savedModel) && savedModel !== "custom") {
    els.settingsModelPreset.value = savedModel;
    els.settingsModel.classList.add("hidden");
  } else {
    els.settingsModelPreset.value = "custom";
    els.settingsModel.classList.remove("hidden");
  }
  els.settingsModel.value = savedModel;
  els.geminiTestStatus.textContent = "";
  els.geminiTestStatus.className = "gemini-test-status";
  els.serverGeminiNote.classList.toggle("hidden", !state.serverHasGemini);
  els.externalKeyFields.classList.toggle("hidden", els.settingsProvider.value === "lumina-builtin");
  els.settingsModal.classList.remove("hidden");
}

function closeSettingsModal() {
  els.settingsModal.classList.add("hidden");
}

async function init() {
  const musicStudio = createMusicStudio({
    onNavigateToMusic: () => switchView("music"),
    onToast: showToast
  });

  const gamesStudio = createGamesStudio();

  let chatController = null;

  async function refreshInspiration() {
    state.inspirationOffset += 1;
    const data = await api.bootstrap(state.inspirationOffset);
    state.daily = data.daily;
    renderDailyInspiration();
  }

  chatController = createChatController({
    state,
    api,
    onToast: showToast,
    onConversationUpdated: () => {
      renderGreetingAndProfile();
      renderWellnessView(chatController);
    },
    onAction: (action) => {
      if (action.type === "open_music") {
        if (action.trackId) musicStudio.playTrackById(action.trackId);
        switchView("music");
      } else if (action.type === "open_game") {
        switchView("games");
        if (action.gameId) gamesStudio.selectGame(action.gameId);
      } else if (action.type === "refresh_inspiration") {
        refreshInspiration();
      } else if (action.type === "switch_view") {
        switchView(action.view);
      }
    }
  });

  renderGreetingAndProfile();

  // Fetch initial state from backend
  const data = await api.bootstrap(0);
  state.profile = data.profile;
  state.serverHasGemini = Boolean(data.serverHasGemini);
  state.hasLocalApk = Boolean(data.hasLocalApk);
  if (data.githubReleasesUrl) state.githubReleasesUrl = data.githubReleasesUrl;
  state.daily = data.daily;
  state.todayCheckIn = data.todayCheckIn;
  state.streak = data.streak;
  state.recentCheckIns = data.recentCheckIns || [];
  state.savedQuotes = data.savedQuotes || [];
  state.allQuotes = data.allQuotes || [];
  state.conversations = data.conversations || [];

  if (els.downloadApkLink) {
    if (state.hasLocalApk) {
      els.downloadApkLink.href = "/api/download/apk";
      els.downloadApkLink.setAttribute("download", "Lumina-AI.apk");
      els.downloadApkLink.removeAttribute("target");
      els.downloadApkLink.textContent = "Download APK";
      els.downloadApkDesc.textContent =
        "Ready to install! Native Android APK with Gemini API, 4 Games & 6 Music Tracks.";
    } else {
      els.downloadApkLink.href = state.githubReleasesUrl;
      els.downloadApkLink.textContent = "Get APK (GitHub)";
    }
  }

  applyTheme(state.profile.theme);
  renderGreetingAndProfile();
  renderDailyInspiration();
  chatController.renderConversationsSidebar();
  chatController.renderActiveConversation();
  chatController.syncMoodUI();
  renderWellnessView(chatController);

  // Periodically refresh local time greeting in case clock crosses morning/afternoon/evening
  setInterval(renderGreetingAndProfile, 60 * 1000);

  // Navigation Events
  els.navItems.forEach((item) => {
    item.addEventListener("click", () => {
      switchView(item.dataset.view);
      if (item.dataset.view === "wellness") {
        renderWellnessView(chatController);
      }
    });
  });

  els.topbarGamesBtn.addEventListener("click", () => switchView("games"));
  els.topbarGreetingBtn.addEventListener("click", openSettingsModal);
  els.openProfileBtn.addEventListener("click", openSettingsModal);
  els.enginePill.addEventListener("click", openSettingsModal);

  els.mobileMenuBtn.addEventListener("click", openMobileSidebar);
  els.sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
  els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  // Quick Inline Name Form
  els.inlineEditNameBtn.addEventListener("click", () => {
    if (els.quickNameBar.classList.contains("hidden")) {
      els.quickNameBar.classList.remove("hidden");
      els.quickNameInput.value = state.profile.hasCustomizedName ? state.profile.username : "";
      els.quickNameInput.focus();
    } else {
      openSettingsModal();
    }
  });

  els.quickNameDismiss.addEventListener("click", () => {
    sessionStorage.setItem("lumina_name_prompt_dismissed", "1");
    els.quickNameBar.classList.add("hidden");
  });

  els.quickNameBar.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = els.quickNameInput.value.trim();
    if (!name) return;
    const res = await api.updateProfile({ username: name });
    state.profile = res.profile;
    els.quickNameBar.classList.add("hidden");
    renderGreetingAndProfile();
    showToast(`Nice to meet you, ${state.profile.username}! ✨`);
  });

  // Motivation & Quotes actions
  els.refreshInspirationBtn.addEventListener("click", async () => {
    await refreshInspiration();
    showToast("Fresh slogan & positive quote loaded ✨");
  });

  els.wellnessNewQuoteBtn.addEventListener("click", async () => {
    await refreshInspiration();
    showToast("Updated daily inspiration ✨");
  });

  els.saveQuoteBtn.addEventListener("click", async () => {
    if (!state.daily?.quote) return;
    const res = await api.toggleQuote(state.daily.quote);
    state.savedQuotes = res.savedQuotes;
    renderDailyInspiration();
    renderWellnessView(chatController);
    const isNowSaved = state.savedQuotes.some((q) => q.text === state.daily.quote.text);
    showToast(isNowSaved ? "Quote saved to your favorites ♥" : "Quote removed from favorites");
  });

  els.quoteFilterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.quoteFilter = tab.dataset.quoteFilter;
      els.quoteFilterTabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderWellnessView(chatController);
    });
  });

  // Theme Toggle
  els.themeToggleBtn.addEventListener("click", async () => {
    const next = state.profile.theme === "dark" ? "light" : "dark";
    state.profile.theme = next;
    applyTheme(next);
    await api.updateProfile({ theme: next });
  });

  // Settings Modal
  els.closeSettingsBtn.addEventListener("click", closeSettingsModal);
  els.cancelSettingsBtn.addEventListener("click", closeSettingsModal);
  els.settingsProvider.addEventListener("change", () => {
    els.externalKeyFields.classList.toggle("hidden", els.settingsProvider.value === "lumina-builtin");
    if (els.settingsProvider.value === "openai" && els.settingsModelPreset.value.startsWith("gemini")) {
      els.settingsModelPreset.value = "gpt-4o-mini";
      els.settingsModel.value = "gpt-4o-mini";
    } else if (els.settingsProvider.value === "gemini" && els.settingsModelPreset.value.startsWith("gpt")) {
      els.settingsModelPreset.value = "gemini-2.5-flash";
      els.settingsModel.value = "gemini-2.5-flash";
    }
  });

  els.settingsModelPreset.addEventListener("change", () => {
    const val = els.settingsModelPreset.value;
    if (val === "custom") {
      els.settingsModel.classList.remove("hidden");
      els.settingsModel.focus();
    } else {
      els.settingsModel.classList.add("hidden");
      els.settingsModel.value = val;
    }
  });

  els.testGeminiBtn.addEventListener("click", async () => {
    const apiKey = els.settingsApikey.value.trim();
    const model =
      els.settingsModelPreset.value === "custom"
        ? els.settingsModel.value.trim()
        : els.settingsModelPreset.value;
    els.geminiTestStatus.textContent = "Testing...";
    els.geminiTestStatus.className = "gemini-test-status";
    try {
      const res = await api.testGemini({ apiKey, model });
      els.geminiTestStatus.textContent = `✓ Connected (${res.model})`;
      els.geminiTestStatus.className = "gemini-test-status ok";
    } catch (err) {
      els.geminiTestStatus.textContent = `✕ ${err.message}`;
      els.geminiTestStatus.className = "gemini-test-status err";
    }
  });

  els.settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = els.settingsUsername.value.trim() || "Friend";
    const theme = els.settingsTheme.value;
    const provider = els.settingsProvider.value;
    const chosenModel =
      els.settingsModelPreset.value === "custom"
        ? els.settingsModel.value.trim()
        : els.settingsModelPreset.value;

    localStorage.setItem("lumina_api_key", els.settingsApikey.value.trim());
    localStorage.setItem("lumina_model", chosenModel);

    const res = await api.updateProfile({ username, theme, provider });
    state.profile = res.profile;
    applyTheme(state.profile.theme);
    renderGreetingAndProfile();
    closeSettingsModal();
    showToast("Preferences saved!");
  });

  // Download & PWA Install Modal
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    els.pwaInstallBtn.textContent = "Install Now";
  });

  if (location.protocol.startsWith("http") && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  if (window.__LUMINA_STANDALONE_API__ && els.openDownloadBtn) {
    els.openDownloadBtn.classList.add("hidden");
  }

  els.openDownloadBtn?.addEventListener("click", () => {
    closeMobileSidebar();
    els.downloadModal.classList.remove("hidden");
  });

  els.closeDownloadBtn?.addEventListener("click", () => {
    els.downloadModal.classList.add("hidden");
  });

  els.downloadModal?.addEventListener("click", (e) => {
    if (e.target === els.downloadModal) {
      els.downloadModal.classList.add("hidden");
    }
  });

  els.pwaInstallBtn?.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === "accepted") {
        showToast("Installing Lumina AI to your device! ✨");
        els.downloadModal.classList.add("hidden");
      }
      return;
    }
    els.pwaInstallHint.textContent =
      "In Chrome or Edge, click the Install App icon in the address bar (or Menu → Cast, save, and share → Install Lumina AI).";
    showToast("Use your browser's Install icon in the address bar");
  });
}

init().catch((err) => {
  console.error("Failed to initialize Lumina AI:", err);
});
