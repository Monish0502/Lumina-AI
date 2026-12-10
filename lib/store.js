import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { formatDateKey } from "./content.js";

const DEFAULT_STORE = {
  profile: {
    username: "Friend",
    hasCustomizedName: false,
    theme: "dark",
    persona: "companion",
    provider: "lumina-builtin"
  },
  checkIns: [],
  savedQuotes: [],
  conversations: []
};

export function createStore(filePath = path.join(process.cwd(), "data", "store.json")) {
  let state = null;

  function ensureLoaded() {
    if (state) return state;
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf8");
        const parsed = JSON.parse(raw);
        state = {
          profile: { ...DEFAULT_STORE.profile, ...(parsed.profile || {}) },
          checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
          savedQuotes: Array.isArray(parsed.savedQuotes) ? parsed.savedQuotes : [],
          conversations: Array.isArray(parsed.conversations) ? parsed.conversations : []
        };
        return state;
      }
    } catch {
      // Fall back to fresh default store if file is unreadable or corrupt
    }
    state = structuredClone(DEFAULT_STORE);
    persist();
    return state;
  }

  function persist() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
  }

  function getState() {
    return ensureLoaded();
  }

  function updateProfile(patch) {
    const current = ensureLoaded();
    const cleanPatch = {};
    if (typeof patch.username === "string") {
      const trimmed = patch.username.trim().slice(0, 40);
      if (trimmed) {
        cleanPatch.username = trimmed;
        cleanPatch.hasCustomizedName = true;
      }
    }
    if (patch.theme === "dark" || patch.theme === "light") {
      cleanPatch.theme = patch.theme;
    }
    if (typeof patch.persona === "string" && patch.persona.trim()) {
      cleanPatch.persona = patch.persona.trim().slice(0, 40);
    }
    if (typeof patch.provider === "string" && patch.provider.trim()) {
      cleanPatch.provider = patch.provider.trim().slice(0, 40);
    }
    current.profile = { ...current.profile, ...cleanPatch };
    persist();
    return current.profile;
  }

  function recordCheckIn({ mood, note = "", date = new Date() }) {
    const current = ensureLoaded();
    const dateKey = formatDateKey(date);
    const entry = {
      id: crypto.randomUUID(),
      dateKey,
      mood: String(mood || "okay").slice(0, 40),
      note: String(note || "").slice(0, 500),
      createdAt: date.toISOString()
    };
    const existingIndex = current.checkIns.findIndex((item) => item.dateKey === dateKey);
    if (existingIndex >= 0) {
      current.checkIns[existingIndex] = entry;
    } else {
      current.checkIns.unshift(entry);
    }
    current.checkIns = current.checkIns
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 90);
    persist();
    return {
      entry,
      streak: computeStreak(current.checkIns, date)
    };
  }

  function computeStreak(checkIns, now = new Date()) {
    if (!checkIns.length) return 0;
    const dates = new Set(checkIns.map((c) => c.dateKey));
    let streak = 0;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // Allow streak to start from today or yesterday
    if (!dates.has(formatDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dates.has(formatDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function toggleSavedQuote(quote) {
    const current = ensureLoaded();
    const text = String(quote?.text || "").trim();
    const author = String(quote?.author || "Unknown").trim();
    if (!text) return current.savedQuotes;
    const idx = current.savedQuotes.findIndex((q) => q.text === text);
    if (idx >= 0) {
      current.savedQuotes.splice(idx, 1);
    } else {
      current.savedQuotes.unshift({
        id: crypto.randomUUID(),
        text,
        author,
        tag: String(quote?.tag || "Inspiration"),
        savedAt: new Date().toISOString()
      });
    }
    persist();
    return current.savedQuotes;
  }

  function listConversations() {
    const current = ensureLoaded();
    return current.conversations;
  }

  function createConversation({ title = "New Conversation", persona = "companion" } = {}) {
    const current = ensureLoaded();
    const conv = {
      id: crypto.randomUUID(),
      title: String(title).slice(0, 80),
      persona,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    current.conversations.unshift(conv);
    persist();
    return conv;
  }

  function getConversation(id) {
    const current = ensureLoaded();
    return current.conversations.find((c) => c.id === id) || null;
  }

  function appendMessages(conversationId, messages, newTitle = null) {
    const current = ensureLoaded();
    const conv = current.conversations.find((c) => c.id === conversationId);
    if (!conv) return null;
    for (const msg of messages) {
      conv.messages.push({
        id: msg.id || crypto.randomUUID(),
        role: msg.role,
        content: msg.content,
        actions: Array.isArray(msg.actions) ? msg.actions : undefined,
        createdAt: msg.createdAt || new Date().toISOString()
      });
    }
    if (newTitle && conv.title === "New Conversation") {
      conv.title = String(newTitle).slice(0, 60);
    }
    conv.updatedAt = new Date().toISOString();
    // Move updated conversation to top
    current.conversations = [
      conv,
      ...current.conversations.filter((c) => c.id !== conversationId)
    ];
    persist();
    return conv;
  }

  function renameConversation(id, title) {
    const current = ensureLoaded();
    const conv = current.conversations.find((c) => c.id === id);
    if (!conv) return null;
    conv.title = String(title || "Untitled Chat").trim().slice(0, 80) || "Untitled Chat";
    conv.updatedAt = new Date().toISOString();
    persist();
    return conv;
  }

  function deleteConversation(id) {
    const current = ensureLoaded();
    const before = current.conversations.length;
    current.conversations = current.conversations.filter((c) => c.id !== id);
    if (current.conversations.length !== before) {
      persist();
      return true;
    }
    return false;
  }

  return {
    getState,
    updateProfile,
    recordCheckIn,
    computeStreak: (now = new Date()) => computeStreak(ensureLoaded().checkIns, now),
    toggleSavedQuote,
    listConversations,
    createConversation,
    getConversation,
    appendMessages,
    renameConversation,
    deleteConversation
  };
}
