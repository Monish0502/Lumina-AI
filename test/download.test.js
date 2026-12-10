import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createAppServer } from "../server.js";

test("Download endpoints serve valid ZIP archive and valid standalone offline HTML", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lumina-dl-test-"));
  const server = createAppServer({ storePath: path.join(tmpDir, "store.json") });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Test PWA manifest
  const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
  assert.equal(manifestRes.status, 200);
  const manifest = await manifestRes.json();
  assert.equal(manifest.short_name, "Lumina AI");

  // 2. Test ZIP download
  const zipRes = await fetch(`${baseUrl}/api/download/zip`);
  assert.equal(zipRes.status, 200);
  assert.equal(zipRes.headers.get("content-type"), "application/zip");
  assert.match(zipRes.headers.get("content-disposition") || "", /Lumina-AI\.zip/);
  const zipBuf = Buffer.from(await zipRes.arrayBuffer());
  // ZIP local file header magic PK\x03\x04
  assert.equal(zipBuf.subarray(0, 4).toString("hex"), "504b0304");
  assert.ok(zipBuf.includes(Buffer.from("Lumina-AI/server.js")));
  assert.ok(zipBuf.includes(Buffer.from("Lumina-AI/Start-Lumina.bat")));

  // 3. Test Standalone HTML download & script syntax check
  const htmlRes = await fetch(`${baseUrl}/api/download/standalone`);
  assert.equal(htmlRes.status, 200);
  assert.match(htmlRes.headers.get("content-disposition") || "", /Lumina-AI-Standalone\.html/);
  const standalone = await htmlRes.text();
  assert.doesNotMatch(standalone, /\/favicon\.svg/);
  assert.match(standalone, /window\.__LUMINA_STANDALONE_API__/);

  const scriptMatch = standalone.match(/<script>\n([\s\S]*?)\n<\/script>/);
  assert.ok(scriptMatch, "Standalone HTML should contain bundled inline script");
  // Compile JS in VM to confirm zero syntax errors
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]));
});
