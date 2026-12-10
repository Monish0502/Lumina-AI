import test from "node:test";
import assert from "node:assert/strict";
import { getDailyContent, getGreetingForDate } from "../lib/content.js";
import { evaluateSafeMath, generateBuiltinReply } from "../lib/ai-engine.js";

test("getGreetingForDate returns correct time-of-day salutation with username", () => {
  const morning = getGreetingForDate(new Date(2026, 5, 10, 8, 30), "Alex");
  assert.equal(morning.headline, "Good Morning, Alex");
  assert.equal(morning.period, "morning");

  const afternoon = getGreetingForDate(new Date(2026, 5, 10, 14, 15), "Alex");
  assert.equal(afternoon.headline, "Good Afternoon, Alex");
  assert.equal(afternoon.period, "afternoon");

  const evening = getGreetingForDate(new Date(2026, 5, 10, 21, 45), "Alex");
  assert.equal(evening.headline, "Good Evening, Alex");
  assert.equal(evening.period, "evening");
});

test("getDailyContent supplies motivational slogan, positive quote, and buddy check-in", () => {
  const day0 = getDailyContent(new Date(2026, 11, 10, 22, 0), 0);
  const day1 = getDailyContent(new Date(2026, 11, 10, 22, 0), 1);

  assert.ok(day0.slogan.length > 10);
  assert.ok(day0.quote.text.length > 10);
  assert.ok(day0.quote.author.length > 1);
  assert.match(day0.buddyQuestion.toLowerCase(), /buddy/);
  assert.notEqual(day0.slogan, day1.slogan);
});

test("evaluateSafeMath calculates arithmetic safely and rejects non-math input", () => {
  assert.equal(evaluateSafeMath("(12 + 8) * 3"), 60);
  assert.equal(evaluateSafeMath("2^5 - 2"), 30);
  assert.equal(evaluateSafeMath("process.exit(1)"), null);
});

test("generateBuiltinReply responds contextually to moods, music, games, and math", () => {
  const fixedDate = new Date(2026, 11, 10, 22, 0);

  const stressReply = generateBuiltinReply({
    message: "I am feeling stressed today",
    username: "Sam",
    now: fixedDate
  });
  assert.match(stressReply.text, /Sam/);
  assert.ok(stressReply.actions?.some((a) => a.type === "open_game"));

  const musicReply = generateBuiltinReply({
    message: "play relaxing music",
    username: "Sam",
    now: fixedDate
  });
  assert.ok(musicReply.actions?.some((a) => a.type === "open_music"));

  const mathReply = generateBuiltinReply({
    message: "calculate 25 * 4 + 10",
    username: "Sam",
    now: fixedDate
  });
  assert.match(mathReply.text, /110/);
});
