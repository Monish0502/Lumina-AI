/**
 * Curated motivational slogans, positive quotes, daily buddy check-in prompts,
 * and dynamic time-of-day greeting helpers for Lumina AI.
 */

export const SLOGANS = [
  "Small steps every day build extraordinary tomorrows.",
  "Clarity begins the moment you pause and breathe.",
  "Your calm mind is your greatest superpower.",
  "Progress quietly, shine brightly, stay kind to yourself.",
  "Every sunrise is a fresh canvas—paint it with intention.",
  "Consistency beats intensity; gentle effort compounds daily.",
  "Peace is not the absence of noise, it is the mastery of focus.",
  "Turn curiosity into momentum and doubts into stepping stones.",
  "Protect your energy, nourish your mind, trust your journey.",
  "Great ideas grow in calm spaces.",
  "Today is a gift—unwrap it with gratitude and courage.",
  "Be proud of how far you have come while walking toward who you are becoming."
];

export const POSITIVE_QUOTES = [
  {
    text: "Happiness is not something ready-made. It comes from your own actions.",
    author: "Dalai Lama",
    tag: "Mindfulness"
  },
  {
    text: "Almost everything will work again if you unplug it for a few minutes, including you.",
    author: "Anne Lamott",
    tag: "Rest"
  },
  {
    text: "You are never too old to set another goal or to dream a new dream.",
    author: "C.S. Lewis",
    tag: "Growth"
  },
  {
    text: "Keep your face always toward the sunshine—and shadows will fall behind you.",
    author: "Walt Whitman",
    tag: "Positivity"
  },
  {
    text: "Within you, there is a stillness and a sanctuary to which you can retreat at any time.",
    author: "Hermann Hesse",
    tag: "Calm"
  },
  {
    text: "Do what you can, with what you have, where you are.",
    author: "Theodore Roosevelt",
    tag: "Action"
  },
  {
    text: "Believe you can and you're halfway there.",
    author: "Theodore Roosevelt",
    tag: "Confidence"
  },
  {
    text: "Start where you are. Use what you have. Do what you can.",
    author: "Arthur Ashe",
    tag: "Courage"
  },
  {
    text: "The present moment is filled with joy and happiness. If you are attentive, you will see it.",
    author: "Thich Nhat Hanh",
    tag: "Presence"
  },
  {
    text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.",
    author: "Ralph Waldo Emerson",
    tag: "Strength"
  },
  {
    text: "Act as if what you do makes a difference. It does.",
    author: "William James",
    tag: "Purpose"
  },
  {
    text: "Slow down and everything you are chasing will come around and catch you.",
    author: "John De Paola",
    tag: "Serenity"
  },
  {
    text: "Success is the sum of small efforts, repeated day in and day out.",
    author: "Robert Collier",
    tag: "Persistence"
  },
  {
    text: "A calm sea does not make a skilled sailor, yet every storm passes into stillness.",
    author: "Lumina Reflection",
    tag: "Resilience"
  }
];

export const DAILY_BUDDY_PROMPTS = [
  "Hey buddy, how is your day going? Have a nice day ahead! ✨",
  "Hey buddy! Hope you're having a nice day so far—how is your day going right now?",
  "Hey buddy, just checking in on you! How is your day going? Wishing you a bright and peaceful day!",
  "Hey buddy! Have a nice day today! How is your energy feeling—ready to create, learn, or unwind?",
  "Hey buddy, it's awesome to see you! How is your day going? Take a deep breath and have a wonderful day!",
  "Hey buddy! Sending good vibes your way—how is your day going, and what's on your mind today?"
];

/**
 * Determine time-of-day greeting details for a given Date.
 * Ensures Good Morning (05:00-11:59), Good Afternoon (12:00-16:59),
 * and Good Evening (17:00-04:59) with helpful contextual subtitle.
 */
export function getGreetingForDate(date = new Date(), username = "Friend") {
  const hour = date.getHours();
  const safeName = (username || "Friend").trim() || "Friend";

  let period = "evening";
  let salutation = "Good Evening";
  let icon = "moon";
  let subNote = "Winding down or creating under the stars — take a peaceful breath.";

  if (hour >= 5 && hour < 12) {
    period = "morning";
    salutation = "Good Morning";
    icon = "sunrise";
    subNote = "A fresh sunrise and endless possibilities await you today.";
  } else if (hour >= 12 && hour < 17) {
    period = "afternoon";
    salutation = "Good Afternoon";
    icon = "sun";
    subNote = "Keep your momentum gentle and steady through the afternoon.";
  } else if (hour >= 17 && hour < 22) {
    period = "evening";
    salutation = "Good Evening";
    icon = "sunset";
    subNote = "Time to reflect, recharge, and enjoy calm company.";
  }

  return {
    period,
    salutation,
    headline: `${salutation}, ${safeName}`,
    icon,
    subNote
  };
}

/**
 * Deterministic daily index plus optional offset for manual refresh.
 */
export function getDailyContent(date = new Date(), offset = 0) {
  const daySeed =
    date.getFullYear() * 10000 +
    (date.getMonth() + 1) * 100 +
    date.getDate();

  const sloganIndex = Math.abs(daySeed + offset) % SLOGANS.length;
  const quoteIndex = Math.abs(daySeed * 3 + offset) % POSITIVE_QUOTES.length;
  const buddyIndex = Math.abs(daySeed * 7 + offset) % DAILY_BUDDY_PROMPTS.length;

  return {
    dateKey: formatDateKey(date),
    slogan: SLOGANS[sloganIndex],
    quote: POSITIVE_QUOTES[quoteIndex],
    buddyQuestion: DAILY_BUDDY_PROMPTS[buddyIndex]
  };
}

export function formatDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
