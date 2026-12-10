import { POSITIVE_QUOTES, SLOGANS, getGreetingForDate } from "./content.js";

/**
 * Safe recursive-descent math expression evaluator (supports +, -, *, /, %, ^, parentheses).
 * Never uses eval or Function().
 */
export function evaluateSafeMath(expr) {
  const cleaned = expr.replace(/\s+/g, "");
  if (!cleaned || !/^[0-9+\-*/().%^]+$/.test(cleaned)) {
    return null;
  }

  let pos = 0;

  function peek() {
    return cleaned[pos];
  }

  function consume() {
    return cleaned[pos++];
  }

  function parseExpression() {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const right = parsePower();
      if ((op === "/" || op === "%") && right === 0) {
        throw new Error("Division by zero");
      }
      if (op === "*") left *= right;
      else if (op === "/") left /= right;
      else left %= right;
    }
    return left;
  }

  function parsePower() {
    const base = parseFactor();
    if (peek() === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseFactor() {
    if (peek() === "+") {
      consume();
      return parseFactor();
    }
    if (peek() === "-") {
      consume();
      return -parseFactor();
    }
    if (peek() === "(") {
      consume();
      const value = parseExpression();
      if (consume() !== ")") {
        throw new Error("Mismatched parentheses");
      }
      return value;
    }
    const start = pos;
    let seenDot = false;
    while (pos < cleaned.length) {
      const ch = cleaned[pos];
      if (ch >= "0" && ch <= "9") {
        pos++;
      } else if (ch === "." && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (start === pos) {
      throw new Error("Unexpected token");
    }
    return Number(cleaned.slice(start, pos));
  }

  try {
    const result = parseExpression();
    if (pos !== cleaned.length || !Number.isFinite(result)) {
      return null;
    }
    return Number.isInteger(result) ? result : Number(result.toFixed(6));
  } catch {
    return null;
  }
}

/**
 * Generates thoughtful, structured, Gemini/ChatGPT-style responses using Lumina's
 * built-in conversational engine (works 100% offline with zero API keys).
 */
export function generateBuiltinReply({
  message,
  history = [],
  username = "Friend",
  persona = "companion",
  now = new Date()
}) {
  const input = String(message || "").trim();
  const lower = input.toLowerCase();
  const safeName = (username || "Friend").trim() || "Friend";
  const greeting = getGreetingForDate(now, safeName);

  // 1. Check for daily check-in mood keywords or greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|yo|hola|sup)\b/.test(lower)) {
    const slogan = SLOGANS[now.getDate() % SLOGANS.length];
    return {
      text: `${greeting.salutation}, **${safeName}**! ✨\n\nHey buddy, how is your day going so far? Wishing you a bright, productive, and peaceful day!\n\n> *"${slogan}"*\n\nWhat would you like to explore together today? We can brainstorm ideas, write code, plan your day, play a mind-relaxing game, or put on some calming music.`,
      actions: [
        { type: "open_music", label: "Play Ambient Music", trackId: "kyoto-rain" },
        { type: "open_game", label: "Try Cosmic Breathing", gameId: "breathing" }
      ]
    };
  }

  if (/(stressed|anxious|overwhelmed|sad|down|tired|exhausted|burned out|burnt out|bad day|rough day|worried)/.test(lower)) {
    const quote = POSITIVE_QUOTES[(now.getDate() + input.length) % POSITIVE_QUOTES.length];
    return {
      text: `I hear you, **${safeName}**, and it's completely okay to feel that way. Take one slow, gentle breath right now—you don't have to carry everything all at once.\n\n> *"${quote.text}"* — **${quote.author}**\n\nHere is a quick 2-minute reset I recommend for you:\n1. **Drop your shoulders** and unclench your jaw.\n2. **Inhale for 4s, hold for 7s, exhale for 8s** with the Cosmic Breath orb.\n3. Put on **Kyoto Rain & Lo-Fi Piano** or **432Hz Chakra Solitude** while we chat or take a breather.\n\nWant to talk through what's weighing on you, or launch a calming activity right now?`,
      actions: [
        { type: "open_game", label: "Start 4-7-8 Breathing", gameId: "breathing" },
        { type: "open_game", label: "Zen Ripple Pond", gameId: "zen-pond" },
        { type: "open_music", label: "Play 432Hz Meditation", trackId: "chakra-432" }
      ]
    };
  }

  if (/(feeling great|calm & peaceful|amazing|awesome|good day|happy|excited|grateful|wonderful|doing good|doing great|peaceful|calm & focused)/.test(lower)) {
    const slogan = SLOGANS[(now.getMinutes() + now.getDate()) % SLOGANS.length];
    return {
      text: `That makes me smile, **${safeName}**! 🌟 Hold onto that great energy—have a wonderful day ahead!\n\n**Today's Thought to Amplify Your Momentum:**\n> *"${slogan}"*\n\nWould you like to channel this energy into building something cool, brainstorming a creative idea, or keeping a soothing **Focus Flow** soundtrack going in the background?`,
      actions: [
        { type: "open_music", label: "Play Focus Flow", trackId: "focus-flow" },
        { type: "open_game", label: "Mindful Memory Bloom", gameId: "memory" }
      ]
    };
  }

  if (/(doing okay|just okay|so-so|alright)/.test(lower)) {
    const quote = POSITIVE_QUOTES[(now.getDate() + input.length) % POSITIVE_QUOTES.length];
    return {
      text: `Steady days count too, **${safeName}**! 🌤️ Wishing you a gentle lift and a nice day ahead.\n\n> *"${quote.text}"* — **${quote.author}**\n\nWant to boost your day with a light **Kyoto Rain Lo-Fi** vibe, play a quick round of **Serenity Pop**, or chat about anything on your mind?`,
      actions: [
        { type: "open_music", label: "Play Kyoto Rain Lo-Fi", trackId: "kyoto-rain" },
        { type: "open_game", label: "Try Serenity Pop", gameId: "bubbles" }
      ]
    };
  }

  // 2. Requests for music or relaxing games
  if (/(play|put on|listen|start).*(music|song|track|sound|rain|lofi|lo-fi|ambient|audio)/.test(lower) || /^(music|relaxing music)$/.test(lower)) {
    return {
      text: `Opening **Lumina Soundscapes** for you, ${safeName}! 🎵\n\nYou can blend soothing tracks like **Midnight Aurora**, **Kyoto Rain & Lo-Fi Piano**, or **Oceanic Twilight** with custom rain or hearth textures—and the music keeps playing smoothly even while we chat or while you play games.`,
      actions: [
        { type: "open_music", label: "Play Midnight Aurora", trackId: "midnight-aurora" },
        { type: "open_music", label: "Play Kyoto Rain Lo-Fi", trackId: "kyoto-rain" }
      ]
    };
  }

  if (/(play|open|start|try).*(game|relax|breathe|breathing|pond|bubble|memory|puzzle)/.test(lower) || /^(games|relax)$/.test(lower)) {
    return {
      text: `Let's give your mind a refreshing break, **${safeName}**! 🌿\n\nChoose any of Lumina's mind-relaxing experiences below:\n- **Cosmic Breath**: Guided 4-7-8 & Box Breathing visualizer\n- **Zen Ripple Pond**: Interactive glowing water pond with drifting koi & harmonic chimes\n- **Serenity Pop**: Floating bioluminescent bubbles in a calming pentatonic scale\n- **Mindful Memory Bloom**: Peaceful untimed nature-symbol matching puzzle`,
      actions: [
        { type: "open_game", label: "Zen Ripple Pond", gameId: "zen-pond" },
        { type: "open_game", label: "Serenity Pop", gameId: "bubbles" },
        { type: "open_game", label: "Cosmic Breath", gameId: "breathing" },
        { type: "open_game", label: "Memory Bloom", gameId: "memory" }
      ]
    };
  }

  // 3. Motivation / Quote / Slogan requests
  if (/(motivat|quote|slogan|inspire|inspiration|positive|affirmation)/.test(lower)) {
    const q1 = POSITIVE_QUOTES[(now.getSeconds() + input.length) % POSITIVE_QUOTES.length];
    const slogan = SLOGANS[(now.getSeconds() + now.getMinutes()) % SLOGANS.length];
    return {
      text: `Here is a fresh dose of positivity for you, **${safeName}** ✨\n\n**Valuable Slogan:**\n> **${slogan}**\n\n**Positive Quote:**\n> *"${q1.text}"* — **${q1.author}**\n\nRemember: you don't need to have everything figured out today. Just take one kind, deliberate step forward. Have a nice day!`,
      actions: [
        { type: "refresh_inspiration", label: "Show Another Quote" }
      ]
    };
  }

  // 4. Math evaluation
  const mathMatch = input.match(/(?:what is|calculate|compute|solve|eval|=)?\s*([0-9+\-*/().%^\s]{3,})$/i);
  if (mathMatch) {
    const candidate = mathMatch[1].trim();
    if (/[+\-*/%^]/.test(candidate)) {
      const value = evaluateSafeMath(candidate);
      if (value !== null) {
        return {
          text: `Here is the calculation:\n\n\`\`\`\n${candidate} = ${value}\n\`\`\`\n\nNeed any breakdown or follow-up calculation, ${safeName}?`
        };
      }
    }
  }

  // 5. Coding & technical assistance
  if (/(javascript|python|html|css|react|node|sql|function|code|bug|debug|algorithm|api|sort|fibonacci|fetch)/.test(lower)) {
    return buildCodingReply(input, safeName);
  }

  // 6. Planning, writing, brainstorming, or study help
  if (/(plan|schedule|todo|to-do|roadmap|routine|study|productivity)/.test(lower)) {
    return {
      text: `Let's design a calm, realistic plan for you, **${safeName}** 📋\n\n### Mindful 3-Tier Focus Plan\n1. **Must-Do Anchor (1 task)**: Pick the single most meaningful task—give it 25 focused minutes.\n2. **Steady Progress (2 tasks)**: Handle two smaller wins while listening to **Focus Flow**.\n3. **Recharge Ritual (10 mins)**: Step away, hydrate, and unwind with **Zen Ripple Pond**.\n\nTell me the topic or tasks on your plate today, and I'll organize a custom timeline for you!`
    };
  }

  if (/(write|draft|email|essay|poem|story|caption|summarize|summary)/.test(lower)) {
    return {
      text: `I'd love to help write or refine that for you, **${safeName}** ✍️\n\nTo tailor the tone and structure perfectly, here is a quick draft template you can customize—or share a few bullet points and I'll polish it right away:\n\n- **Opening Hook**: Warm, clear purpose in 1–2 sentences.\n- **Core Message**: Key details structured cleanly for easy reading.\n- **Closing Action**: Friendly next step and appreciation.\n\n*Tip:* If you add your Gemini or OpenAI API key in **Settings**, I can also generate full multi-page creative drafts using frontier cloud models!`
    };
  }

  // 7. Persona-flavored general conversation fallback
  const turnCount = history.filter((m) => m.role === "user").length;
  const personaIntro =
    persona === "coach"
      ? `Thinking about this mindfully with you, **${safeName}**`
      : persona === "thinker"
        ? `Let's break down *"${truncate(input, 70)}"* thoughtfully`
        : persona === "coder"
          ? `Here is a structured technical perspective for you, **${safeName}**`
          : `I'm right here with you, **${safeName}**`;

  const followUp =
    turnCount === 0
      ? "Feel free to ask follow-up questions, explore an idea step by step, or connect an external Gemini/OpenAI key in Settings anytime for cloud LLM responses."
      : "Want to dive deeper into any part of this, or take a quick mindful break with music or a game?";

  return {
    text: `${personaIntro}:\n\nYou asked about **"${truncate(input, 90)}"**.\n\n### Key Perspectives\n- **Core Idea**: Start by defining the exact outcome you want—clarity turns big questions into simple steps.\n- **Actionable Next Step**: Break it into one 10-minute experiment you can test right now.\n- **Mindful Check**: Keep your pace steady and curious rather than rushed.\n\n${followUp}`,
    actions: [
      { type: "open_music", label: "Focus Soundtrack", trackId: "focus-flow" }
    ]
  };
}

function buildCodingReply(input, safeName) {
  const lower = input.toLowerCase();
  if (lower.includes("python")) {
    return {
      text: `Here is a clean, readable Python example tailored to your question, **${safeName}**:\n\n\`\`\`python\ndef solve_task(items: list[str]) -> list[str]:\n    \"\"\"Process and return clean normalized entries.\"\"\"\n    return [item.strip().title() for item in items if item.strip()]\n\nif __name__ == "__main__":\n    sample = ["  lumina ai ", "mindful code", ""]\n    print(solve_task(sample))\n\`\`\`\n\nShare your exact function requirements or error trace and I'll help debug or adapt it!`
    };
  }

  return {
    text: `Here is a clean modern JavaScript pattern you can adapt right away, **${safeName}**:\n\n\`\`\`javascript\nasync function fetchWithTimeout(url, timeoutMs = 5000) {\n  const controller = new AbortController();\n  const timer = setTimeout(() => controller.abort(), timeoutMs);\n  try {\n    const res = await fetch(url, { signal: controller.signal });\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    return await res.json();\n  } finally {\n    clearTimeout(timer);\n  }\n}\n\`\`\`\n\nPaste any snippet or describe the exact feature/bug you're working on and we'll refine it together!`
  };
}

function truncate(str, max) {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}
