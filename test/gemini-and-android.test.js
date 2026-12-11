import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { loadDotEnv } from "../lib/env.js";
import { createAppServer } from "../server.js";

test("loadDotEnv parses KEY=VALUE lines safely", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lumina-env-"));
  const envFile = path.join(tmpDir, ".env");
  fs.writeFileSync(
    envFile,
    '# comment\nTEST_LUMINA_KEY="abc-123"\nTEST_LUMINA_MODEL=gemini-2.5-flash\n',
    "utf8"
  );
  const parsed = loadDotEnv(envFile);
  assert.equal(parsed.TEST_LUMINA_KEY, "abc-123");
  assert.equal(parsed.TEST_LUMINA_MODEL, "gemini-2.5-flash");
  delete process.env.TEST_LUMINA_KEY;
  delete process.env.TEST_LUMINA_MODEL;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Gemini API integration: test-gemini, chat forwarding, and APK endpoint", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lumina-gemini-test-"));
  let capturedUrl = "";
  const mockFetch = async (url, init) => {
    capturedUrl = String(url);
    const body = JSON.parse(init.body || "{}");
    const prompt = body?.contents?.slice(-1)?.[0]?.parts?.[0]?.text || "";
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [{ text: `Gemini mock reply for: ${prompt}` }]
              }
            }
          ]
        };
      }
    };
  };

  const server = createAppServer({
    storePath: path.join(tmpDir, "store.json"),
    fetchFn: mockFetch,
    geminiApiKey: "AIza-mock-server-key"
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Bootstrap reports serverHasGemini = true
  const boot = await (await fetch(`${baseUrl}/api/bootstrap`)).json();
  assert.equal(boot.serverHasGemini, true);
  assert.match(boot.githubReleasesUrl, /github\.com\/Monish0502\/Lumina-AI/);

  // 2. Test-Gemini endpoint validates via Gemini URL
  const testRes = await fetch(`${baseUrl}/api/test-gemini`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gemini-2.5-flash" })
  });
  assert.equal(testRes.status, 200);
  const testJson = await testRes.json();
  assert.equal(testJson.ok, true);
  assert.match(capturedUrl, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-flash:generateContent/);

  // 3. Chat uses Gemini automatically when serverHasGemini is true
  const chatRes = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Hello Gemini" })
  });
  const chatJson = await chatRes.json();
  assert.equal(chatJson.usedProvider, "gemini");
  assert.match(chatJson.assistantMessage.content, /Gemini mock reply for: Hello Gemini/);

  // 4. APK download endpoint returns JSON guidance when not locally compiled
  const apkRes = await fetch(`${baseUrl}/api/download/apk`);
  assert.equal(apkRes.status, 404);
  const apkJson = await apkRes.json();
  assert.match(apkJson.releasesUrl, /releases\/latest/);
});

test("Android synced asset index.html exists and compiles cleanly", () => {
  const assetPath = path.join(process.cwd(), "android", "app", "src", "main", "assets", "index.html");
  assert.equal(fs.existsSync(assetPath), true, "Run npm run sync:android before testing");
  const html = fs.readFileSync(assetPath, "utf8");
  const scriptMatch = html.match(/<script>\n([\s\S]*?)\n<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]));
  assert.match(html, /generativelanguage\.googleapis\.com/);
});
