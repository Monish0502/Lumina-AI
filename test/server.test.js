import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createAppServer } from "../server.js";

function createTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lumina-test-"));
  const storePath = path.join(tmpDir, "store.json");
  const fixedNow = () => new Date(2026, 11, 10, 22, 42);
  const server = createAppServer({ storePath, nowProvider: fixedNow });
  return { server, tmpDir };
}

test("Lumina API lifecycle: bootstrap, profile, check-in, quotes, and chat persistence", async (t) => {
  const { server, tmpDir } = createTestServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Health & HTML shell
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  const htmlRes = await fetch(`${baseUrl}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.match(html, /Lumina/);

  // 2. Bootstrap
  const bootRes = await fetch(`${baseUrl}/api/bootstrap`);
  assert.equal(bootRes.status, 200);
  const boot = await bootRes.json();
  assert.equal(boot.greeting.headline, "Good Evening, Friend");
  assert.ok(boot.daily.slogan);
  assert.ok(boot.daily.quote.text);
  assert.ok(boot.daily.buddyQuestion);

  // 3. Profile update
  const profRes = await fetch(`${baseUrl}/api/profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "Maya", theme: "light" })
  });
  const prof = await profRes.json();
  assert.equal(prof.profile.username, "Maya");
  assert.equal(prof.greeting.headline, "Good Evening, Maya");

  // 4. Daily Check-In
  const checkinRes = await fetch(`${baseUrl}/api/checkin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mood: "Feeling Great" })
  });
  const checkin = await checkinRes.json();
  assert.equal(checkin.streak, 1);
  assert.equal(checkin.entry.mood, "Feeling Great");
  assert.match(checkin.reply.text, /Maya/);

  // 5. Quote toggle
  const quoteRes = await fetch(`${baseUrl}/api/quotes/toggle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(boot.daily.quote)
  });
  const quoteData = await quoteRes.json();
  assert.equal(quoteData.savedQuotes.length, 1);

  // 6. Chat send, rename, delete
  const chatRes = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Motivate me today!" })
  });
  assert.equal(chatRes.status, 200);
  const chat = await chatRes.json();
  assert.equal(chat.conversation.messages.length, 2);
  assert.match(chat.assistantMessage.content, /Maya/);

  const convId = chat.conversation.id;
  const renameRes = await fetch(`${baseUrl}/api/conversations/${convId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Daily Motivation" })
  });
  const renamed = await renameRes.json();
  assert.equal(renamed.conversation.title, "Daily Motivation");

  const delRes = await fetch(`${baseUrl}/api/conversations/${convId}`, {
    method: "DELETE"
  });
  assert.equal(delRes.status, 200);
});
