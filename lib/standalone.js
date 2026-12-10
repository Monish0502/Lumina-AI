import fs from "node:fs";
import path from "node:path";

function stripModuleSyntax(source) {
  return source
    .replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^\s*export\s+(?=(async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, "");
}

function escapeScriptClose(code) {
  return code.replace(/<\/script>/gi, "<\\/script>");
}

/**
 * Bundles the entire Lumina AI frontend + built-in AI & daily content engine
 * into a single self-contained HTML file that runs offline via file:// or http://.
 */
export function buildStandaloneHtml(rootDir) {
  const html = fs.readFileSync(path.join(rootDir, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(rootDir, "public", "styles", "app.css"), "utf8");
  const svg = fs.readFileSync(path.join(rootDir, "public", "favicon.svg"), "utf8");
  const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;

  const parts = [
    fs.readFileSync(path.join(rootDir, "lib", "content.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "lib", "ai-engine.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "public", "js", "markdown.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "public", "js", "chat.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "public", "js", "music.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "public", "js", "games.js"), "utf8")
  ].map(stripModuleSyntax);

  const appCode = stripModuleSyntax(
    fs.readFileSync(path.join(rootDir, "public", "js", "app.js"), "utf8")
  );

  const offlineAdapter = `
  window.__LUMINA_STANDALONE_API__ = (() => {
    const KEY = "lumina_standalone_store_v1";
    const DEFAULTS = {
      profile: { username: "Friend", hasCustomizedName: false, theme: "dark", persona: "companion", provider: "lumina-builtin" },
      checkIns: [],
      savedQuotes: [],
      conversations: []
    };
    function load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            profile: { ...DEFAULTS.profile, ...(parsed.profile || {}) },
            checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
            savedQuotes: Array.isArray(parsed.savedQuotes) ? parsed.savedQuotes : [],
            conversations: Array.isArray(parsed.conversations) ? parsed.conversations : []
          };
        }
      } catch {}
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
    function save(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
    }
    function streakCount(checkIns, now = new Date()) {
      if (!checkIns.length) return 0;
      const dates = new Set(checkIns.map(c => c.dateKey));
      let streak = 0;
      const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (!dates.has(formatDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
      while (dates.has(formatDateKey(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
      return streak;
    }
    function uid() {
      return (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : ("id-" + Date.now() + "-" + Math.random().toString(16).slice(2));
    }
    return {
      async bootstrap(offset = 0) {
        const s = load();
        const now = new Date();
        const todayKey = formatDateKey(now);
        return {
          profile: s.profile,
          greeting: getGreetingForDate(now, s.profile.username),
          daily: getDailyContent(now, offset),
          todayCheckIn: s.checkIns.find(c => c.dateKey === todayKey) || null,
          streak: streakCount(s.checkIns, now),
          recentCheckIns: s.checkIns.slice(0, 14),
          savedQuotes: s.savedQuotes,
          conversations: s.conversations,
          allQuotes: POSITIVE_QUOTES,
          allSlogans: SLOGANS
        };
      },
      async updateProfile(patch) {
        const s = load();
        if (typeof patch.username === "string" && patch.username.trim()) {
          s.profile.username = patch.username.trim().slice(0, 40);
          s.profile.hasCustomizedName = true;
        }
        if (patch.theme === "dark" || patch.theme === "light") s.profile.theme = patch.theme;
        if (typeof patch.persona === "string") s.profile.persona = patch.persona;
        if (typeof patch.provider === "string") s.profile.provider = patch.provider;
        save(s);
        return { profile: s.profile, greeting: getGreetingForDate(new Date(), s.profile.username) };
      },
      async submitCheckIn(payload) {
        const s = load();
        const now = new Date();
        const dateKey = formatDateKey(now);
        const entry = { id: uid(), dateKey, mood: String(payload.mood || "okay"), note: String(payload.note || ""), createdAt: now.toISOString() };
        const idx = s.checkIns.findIndex(c => c.dateKey === dateKey);
        if (idx >= 0) s.checkIns[idx] = entry; else s.checkIns.unshift(entry);
        save(s);
        return { entry, streak: streakCount(s.checkIns, now) };
      },
      async toggleQuote(quote) {
        const s = load();
        const idx = s.savedQuotes.findIndex(q => q.text === quote.text);
        if (idx >= 0) s.savedQuotes.splice(idx, 1);
        else s.savedQuotes.unshift({ id: uid(), text: quote.text, author: quote.author || "Unknown", tag: quote.tag || "Inspiration" });
        save(s);
        return { savedQuotes: s.savedQuotes };
      },
      async sendChat(payload) {
        const s = load();
        const now = new Date();
        let conv = payload.conversationId ? s.conversations.find(c => c.id === payload.conversationId) : null;
        if (!conv) {
          conv = { id: uid(), title: String(payload.message).slice(0, 46), persona: payload.persona || "companion", createdAt: now.toISOString(), updatedAt: now.toISOString(), messages: [] };
          s.conversations.unshift(conv);
        }
        const reply = generateBuiltinReply({
          message: payload.message,
          history: conv.messages,
          username: s.profile.username,
          persona: payload.persona || s.profile.persona,
          now
        });
        conv.messages.push({ id: uid(), role: "user", content: payload.message, createdAt: now.toISOString() });
        const assistantMessage = { id: uid(), role: "assistant", content: reply.text, actions: reply.actions, createdAt: now.toISOString() };
        conv.messages.push(assistantMessage);
        conv.updatedAt = now.toISOString();
        s.conversations = [conv, ...s.conversations.filter(c => c.id !== conv.id)];
        save(s);
        return { conversation: conv, assistantMessage, usedProvider: "lumina-builtin" };
      },
      async deleteConversation(id) {
        const s = load();
        s.conversations = s.conversations.filter(c => c.id !== id);
        save(s);
        return { ok: true };
      }
    };
  })();
  `;

  const rawBundle = `(() => {\n"use strict";\n${parts.join("\n")}\n${offlineAdapter}\n${appCode}\n})();`;
  const bundledScript = escapeScriptClose(rawBundle).replace(/\/favicon\.svg/g, () => svgDataUri);

  let out = html;
  out = out.replace(/<link rel="icon"[^>]*>/i, () => `<link rel="icon" type="image/svg+xml" href="${svgDataUri}" />`);
  out = out.replace(/<link rel="manifest"[^>]*>/i, () => "");
  out = out.replace(/<link rel="stylesheet" href="\/styles\/app\.css" \/>/i, () => `<style>\n${css}\n</style>`);
  out = out.replace(/src="\/favicon\.svg"/g, () => `src="${svgDataUri}"`);
  out = out.replace(/<script type="module" src="\/js\/app\.js"><\/script>/i, () => `<script>\n${bundledScript}\n</script>`);

  return out;
}
