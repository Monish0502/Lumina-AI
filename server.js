import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  POSITIVE_QUOTES,
  SLOGANS,
  formatDateKey,
  getDailyContent,
  getGreetingForDate
} from "./lib/content.js";
import { createStore } from "./lib/store.js";
import { generateBuiltinReply } from "./lib/ai-engine.js";
import { buildProjectZip } from "./lib/zip.js";
import { buildStandaloneHtml } from "./lib/standalone.js";
import { loadDotEnv } from "./lib/env.js";

const GITHUB_RELEASES_URL = "https://github.com/Monish0502/Lumina-AI/releases/latest";

function findLocalApk(rootDir = __dirname) {
  const candidates = [
    path.join(rootDir, "downloads", "Lumina-AI.apk"),
    path.join(rootDir, "android", "app", "build", "outputs", "apk", "debug", "Lumina-AI.apk"),
    path.join(rootDir, "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk"),
    path.join(rootDir, "android", "app", "build", "outputs", "apk", "release", "app-release.apk")
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".apk": "application/vnd.android.package-archive",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

async function readJsonBody(req, limitBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function callExternalProvider({
  provider,
  apiKey,
  model,
  message,
  history,
  username,
  persona,
  fetchFn = fetch
}) {
  const systemPrompt = `You are Lumina, a warm, insightful, and mindful AI companion (like Gemini and ChatGPT combined with gentle emotional intelligence). Address the user as "${username}" naturally when appropriate. Current mode: ${persona}. Respond cleanly in Markdown.`;

  if (provider === "gemini") {
    const targetModel = (model || process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const contents = [
      ...history.slice(-12).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      })),
      { role: "user", parts: [{ text: message }] }
    ];
    const response = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents
      })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || `Gemini API error (${response.status})`);
    }
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") ||
      "I received an empty response from Gemini.";
    return { text, model: targetModel };
  }

  if (provider === "openai") {
    const targetModel = (model || "gpt-4o-mini").trim();
    const response = await fetchFn("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: targetModel,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-12).map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content
          })),
          { role: "user", content: message }
        ]
      })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || `OpenAI API error (${response.status})`);
    }
    const text = data?.choices?.[0]?.message?.content || "I received an empty response from OpenAI.";
    return { text, model: targetModel };
  }

  return null;
}

export function createAppServer({
  storePath,
  publicDir = DEFAULT_PUBLIC_DIR,
  nowProvider = () => new Date(),
  fetchFn = fetch,
  geminiApiKey = process.env.GEMINI_API_KEY || ""
} = {}) {
  const store = createStore(storePath);

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = reqUrl.pathname;

      if (pathname === "/api/health" && req.method === "GET") {
        return sendJson(res, 200, { ok: true, app: "Lumina AI" });
      }

      if (pathname === "/api/download/zip" && req.method === "GET") {
        const zipBuf = buildProjectZip(__dirname);
        res.writeHead(200, {
          "Content-Type": "application/zip",
          "Content-Disposition": 'attachment; filename="Lumina-AI.zip"',
          "Content-Length": String(zipBuf.length),
          "Cache-Control": "no-store"
        });
        res.end(zipBuf);
        return;
      }

      if (pathname === "/api/download/standalone" && req.method === "GET") {
        const standaloneHtml = buildStandaloneHtml(__dirname);
        const buf = Buffer.from(standaloneHtml, "utf8");
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": 'attachment; filename="Lumina-AI-Standalone.html"',
          "Content-Length": String(buf.length),
          "Cache-Control": "no-store"
        });
        res.end(buf);
        return;
      }

      if (pathname === "/api/download/apk" && req.method === "GET") {
        const apkPath = findLocalApk(__dirname);
        if (!apkPath) {
          return sendJson(res, 404, {
            error: "Android APK has not been compiled locally yet. Build on GitHub Actions or open android/ in Android Studio.",
            releasesUrl: GITHUB_RELEASES_URL
          });
        }
        const apkBuf = fs.readFileSync(apkPath);
        res.writeHead(200, {
          "Content-Type": "application/vnd.android.package-archive",
          "Content-Disposition": 'attachment; filename="Lumina-AI.apk"',
          "Content-Length": String(apkBuf.length),
          "Cache-Control": "no-store"
        });
        res.end(apkBuf);
        return;
      }

      if (pathname === "/api/test-gemini" && req.method === "POST") {
        const body = await readJsonBody(req);
        const keyToUse = String(body.apiKey || geminiApiKey || "").trim();
        const modelToUse = String(body.model || process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
        if (!keyToUse) {
          return sendJson(res, 400, { ok: false, error: "Please enter a Gemini API key first." });
        }
        try {
          const result = await callExternalProvider({
            provider: "gemini",
            apiKey: keyToUse,
            model: modelToUse,
            message: "Reply briefly with: Lumina Gemini connected.",
            history: [],
            username: "Friend",
            persona: "companion",
            fetchFn
          });
          return sendJson(res, 200, { ok: true, model: result.model, preview: result.text.slice(0, 80) });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message || "Gemini connection failed" });
        }
      }

      if (pathname === "/api/bootstrap" && req.method === "GET") {
        const offset = Number.parseInt(reqUrl.searchParams.get("offset") || "0", 10) || 0;
        const now = nowProvider();
        const state = store.getState();
        const todayKey = formatDateKey(now);
        const todayCheckIn = state.checkIns.find((c) => c.dateKey === todayKey) || null;
        return sendJson(res, 200, {
          profile: state.profile,
          greeting: getGreetingForDate(now, state.profile.username),
          daily: getDailyContent(now, offset),
          todayCheckIn,
          streak: store.computeStreak(now),
          recentCheckIns: state.checkIns.slice(0, 14),
          savedQuotes: state.savedQuotes,
          conversations: state.conversations,
          allQuotes: POSITIVE_QUOTES,
          allSlogans: SLOGANS,
          serverHasGemini: Boolean(geminiApiKey),
          hasLocalApk: Boolean(findLocalApk(__dirname)),
          githubReleasesUrl: GITHUB_RELEASES_URL
        });
      }

      if (pathname === "/api/profile" && req.method === "POST") {
        const body = await readJsonBody(req);
        const profile = store.updateProfile(body);
        const greeting = getGreetingForDate(nowProvider(), profile.username);
        return sendJson(res, 200, { profile, greeting });
      }

      if (pathname === "/api/checkin" && req.method === "POST") {
        const body = await readJsonBody(req);
        const now = nowProvider();
        const mood = String(body.mood || "okay").trim();
        const note = String(body.note || "").trim();
        const { entry, streak } = store.recordCheckIn({ mood, note, date: now });
        const state = store.getState();
        const replyPrompt = note ? `${mood}: ${note}` : mood;
        const reply = generateBuiltinReply({
          message: replyPrompt,
          username: state.profile.username,
          persona: "coach",
          now
        });
        return sendJson(res, 200, { entry, streak, reply });
      }

      if (pathname === "/api/quotes/toggle" && req.method === "POST") {
        const body = await readJsonBody(req);
        const savedQuotes = store.toggleSavedQuote(body);
        return sendJson(res, 200, { savedQuotes });
      }

      if (pathname === "/api/conversations" && req.method === "GET") {
        return sendJson(res, 200, { conversations: store.listConversations() });
      }

      if (pathname === "/api/conversations" && req.method === "POST") {
        const body = await readJsonBody(req);
        const state = store.getState();
        const conv = store.createConversation({
          title: body.title || "New Conversation",
          persona: body.persona || state.profile.persona
        });
        return sendJson(res, 201, { conversation: conv });
      }

      const convMatch = pathname.match(/^\/api\/conversations\/([^/]+)$/);
      if (convMatch) {
        const id = decodeURIComponent(convMatch[1]);
        if (req.method === "PATCH") {
          const body = await readJsonBody(req);
          const updated = store.renameConversation(id, body.title);
          if (!updated) return sendJson(res, 404, { error: "Conversation not found" });
          return sendJson(res, 200, { conversation: updated });
        }
        if (req.method === "DELETE") {
          const ok = store.deleteConversation(id);
          if (!ok) return sendJson(res, 404, { error: "Conversation not found" });
          return sendJson(res, 200, { ok: true });
        }
      }

      if (pathname === "/api/chat" && req.method === "POST") {
        const body = await readJsonBody(req);
        const message = String(body.message || "").trim();
        if (!message) {
          return sendJson(res, 400, { error: "Message cannot be empty" });
        }

        const state = store.getState();
        const persona = String(body.persona || state.profile.persona || "companion");
        const configuredServerGemini = String(geminiApiKey || "").trim();
        const requestedProvider = String(body.provider || state.profile.provider || "lumina-builtin");
        const provider =
          requestedProvider === "lumina-builtin" && configuredServerGemini
            ? "gemini"
            : requestedProvider;
        const apiKey = String(body.apiKey || (provider === "gemini" ? configuredServerGemini : "")).trim();
        const model = String(body.model || "").trim();

        let conv = body.conversationId ? store.getConversation(body.conversationId) : null;
        if (!conv) {
          conv = store.createConversation({
            title: message.slice(0, 46),
            persona
          });
        }

        const now = nowProvider();
        let reply = null;
        let usedProvider = "lumina-builtin";
        let warning = null;

        if ((provider === "gemini" || provider === "openai") && apiKey) {
          try {
            const external = await callExternalProvider({
              provider,
              apiKey,
              model,
              message,
              history: conv.messages,
              username: state.profile.username,
              persona,
              fetchFn
            });
            if (external) {
              reply = { text: external.text };
              usedProvider = provider;
            }
          } catch (err) {
            warning = `${provider.toUpperCase()} fallback: ${err.message}`;
          }
        }

        if (!reply) {
          reply = generateBuiltinReply({
            message,
            history: conv.messages,
            username: state.profile.username,
            persona,
            now
          });
        }

        const updatedConv = store.appendMessages(
          conv.id,
          [
            { role: "user", content: message },
            { role: "assistant", content: reply.text, actions: reply.actions }
          ],
          message.slice(0, 46)
        );

        const assistantMessage = updatedConv.messages[updatedConv.messages.length - 1];
        return sendJson(res, 200, {
          conversation: updatedConv,
          assistantMessage,
          usedProvider,
          warning
        });
      }

      // Static file serving
      if (req.method === "GET" || req.method === "HEAD") {
        const cleanPath = pathname === "/" ? "/index.html" : pathname;
        const resolved = path.resolve(publicDir, `.${cleanPath}`);
        if (!resolved.startsWith(path.resolve(publicDir))) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        let targetFile = resolved;
        if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
          targetFile = path.join(publicDir, "index.html");
        }
        const ext = path.extname(targetFile).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        const content = fs.readFileSync(targetFile);
        res.writeHead(200, { "Content-Type": contentType });
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(content);
        }
        return;
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      sendJson(res, 500, { error: err.message || "Internal server error" });
    }
  });

  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  loadDotEnv();
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const server = createAppServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Lumina AI server running at http://127.0.0.1:${port}`);
  });
}
