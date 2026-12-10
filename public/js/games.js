/**
 * Lumina Mind-Relaxing Games Suite
 * 1. Cosmic Breath (4-7-8 / Box / Coherent Breathing Orb)
 * 2. Zen Ripple Pond (Interactive water ripples, drifting koi, floating lotus petals)
 * 3. Serenity Pop (Bioluminescent rising bubbles with pentatonic chimes)
 * 4. Mindful Memory Bloom (Untimed peaceful 4x4 card matching puzzle)
 */

const PENTATONIC = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export function createGamesStudio() {
  const sfxToggle = document.getElementById("game-sfx-toggle");
  const tabs = document.querySelectorAll(".game-tab");
  const panels = document.querySelectorAll(".game-panel");

  let sfxCtx = null;
  let activeGame = "breathing";

  function playGentleChime(freq, duration = 0.65, volume = 0.05) {
    if (!sfxToggle.checked) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!sfxCtx) sfxCtx = new AudioCtx();
      if (sfxCtx.state === "suspended") sfxCtx.resume();

      const now = sfxCtx.currentTime;
      const osc = sfxCtx.createOscillator();
      const gain = sfxCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(sfxCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    } catch {
      // Ignore audio errors if autoplay policy restricts sound before gesture
    }
  }

  /* =====================================================
     GAME 1: COSMIC BREATH
     ===================================================== */
  const breath = (() => {
    const orb = document.getElementById("breath-orb");
    const phaseEl = document.getElementById("breath-phase");
    const timerEl = document.getElementById("breath-timer");
    const captionEl = document.getElementById("breath-caption");
    const selectEl = document.getElementById("breath-pattern-select");
    const toggleBtn = document.getElementById("breath-toggle-btn");
    const cyclesEl = document.getElementById("breath-cycles");

    const PATTERNS = {
      "478": [
        { label: "Inhale", sec: 4, scale: 1.38, freq: 392.0, caption: "Breathe in gently through your nose..." },
        { label: "Hold", sec: 7, scale: 1.4, freq: 523.25, caption: "Hold softly without tension..." },
        { label: "Exhale", sec: 8, scale: 0.85, freq: 329.63, caption: "Release slowly through your mouth..." }
      ],
      box: [
        { label: "Inhale", sec: 4, scale: 1.36, freq: 392.0, caption: "Steady breath in..." },
        { label: "Hold", sec: 4, scale: 1.38, freq: 440.0, caption: "Quiet pause at the top..." },
        { label: "Exhale", sec: 4, scale: 0.86, freq: 329.63, caption: "Smooth breath out..." },
        { label: "Rest", sec: 4, scale: 0.86, freq: 293.66, caption: "Rest in stillness..." }
      ],
      coherent: [
        { label: "Inhale", sec: 5, scale: 1.38, freq: 432.0, caption: "Slow heart-centered inhale..." },
        { label: "Exhale", sec: 5, scale: 0.86, freq: 324.0, caption: "Soft effortless exhale..." }
      ]
    };

    let running = false;
    let phaseIndex = 0;
    let remaining = 0;
    let cycles = 0;
    let intervalId = null;

    function applyPhase() {
      const steps = PATTERNS[selectEl.value] || PATTERNS["478"];
      const step = steps[phaseIndex % steps.length];
      remaining = step.sec;
      phaseEl.textContent = step.label;
      timerEl.textContent = `${remaining}s`;
      captionEl.textContent = step.caption;
      orb.style.transitionDuration = `${step.sec}s`;
      orb.style.transform = `scale(${step.scale})`;
      playGentleChime(step.freq, 0.9, 0.045);
    }

    function stop() {
      running = false;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      toggleBtn.textContent = "Start Breathing";
      phaseEl.textContent = "Ready";
      timerEl.textContent = "Tap Start";
      captionEl.textContent = "Choose a breathing rhythm and follow the glowing orb.";
      orb.style.transitionDuration = "0.6s";
      orb.style.transform = "scale(1)";
    }

    function start() {
      running = true;
      phaseIndex = 0;
      toggleBtn.textContent = "Pause Breathing";
      applyPhase();

      intervalId = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          timerEl.textContent = `${remaining}s`;
          return;
        }
        const steps = PATTERNS[selectEl.value] || PATTERNS["478"];
        phaseIndex += 1;
        if (phaseIndex >= steps.length) {
          phaseIndex = 0;
          cycles += 1;
          cyclesEl.textContent = String(cycles);
        }
        applyPhase();
      }, 1000);
    }

    toggleBtn.addEventListener("click", () => {
      if (running) stop();
      else start();
    });

    selectEl.addEventListener("change", () => {
      if (running) {
        stop();
        start();
      }
    });

    return { stop };
  })();

  /* =====================================================
     GAME 2: ZEN RIPPLE POND
     ===================================================== */
  const zenPond = (() => {
    const canvas = document.getElementById("zen-pond-canvas");
    const c = canvas.getContext("2d");
    const ripplesCountEl = document.getElementById("pond-ripples-count");
    const petalsBtn = document.getElementById("pond-petals-btn");
    const clearBtn = document.getElementById("pond-clear-btn");

    const ripples = [];
    const petals = [];
    const kois = [
      { x: 220, y: 150, angle: 0.4, speed: 0.75, color: "#fb923c" },
      { x: 640, y: 280, angle: 3.1, speed: 0.62, color: "#f472b6" },
      { x: 420, y: 220, angle: 1.8, speed: 0.54, color: "#38bdf8" }
    ];
    let totalRipples = 0;
    let lastSoundTime = 0;
    let dragging = false;
    let rafId = null;

    function seedPetals(count = 10) {
      for (let i = 0; i < count; i++) {
        petals.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.01,
          size: 7 + Math.random() * 6,
          hue: Math.random() > 0.5 ? "rgba(244, 114, 182, 0.78)" : "rgba(251, 207, 232, 0.75)"
        });
      }
      if (petals.length > 36) petals.splice(0, petals.length - 36);
    }
    seedPetals(12);

    function addRipple(x, y, withSound = true) {
      ripples.push({
        x,
        y,
        r: 4,
        maxR: 120 + Math.random() * 70,
        alpha: 0.85,
        hue: Math.random() > 0.5 ? "56, 189, 248" : "167, 139, 250"
      });
      totalRipples += 1;
      ripplesCountEl.textContent = String(totalRipples);

      // Gently nudge nearby petals outward
      for (const p of petals) {
        const dx = p.x - x;
        const dy = p.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 140) {
          p.vx += (dx / dist) * 0.35;
          p.vy += (dy / dist) * 0.35;
        }
      }

      if (withSound) {
        const now = performance.now();
        if (now - lastSoundTime > 120) {
          lastSoundTime = now;
          const note = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
          playGentleChime(note, 0.85, 0.04);
        }
      }
    }

    function getCanvasCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      const { x, y } = getCanvasCoords(e);
      addRipple(x, y, true);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const { x, y } = getCanvasCoords(e);
      if (Math.random() > 0.45) addRipple(x, y, true);
    });
    window.addEventListener("pointerup", () => {
      dragging = false;
    });

    petalsBtn.addEventListener("click", () => {
      seedPetals(8);
      playGentleChime(659.25, 0.7, 0.04);
    });

    clearBtn.addEventListener("click", () => {
      ripples.length = 0;
    });

    function drawFrame() {
      if (activeGame !== "zen-pond") {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(drawFrame);

      // Deep tranquil pond gradient
      const bg = c.createRadialGradient(
        canvas.width * 0.5,
        canvas.height * 0.45,
        30,
        canvas.width * 0.5,
        canvas.height * 0.5,
        canvas.width * 0.7
      );
      bg.addColorStop(0, "#0b1e38");
      bg.addColorStop(1, "#040a17");
      c.fillStyle = bg;
      c.fillRect(0, 0, canvas.width, canvas.height);

      // Draw gentle drifting koi
      for (const koi of kois) {
        koi.angle += (Math.random() - 0.5) * 0.04;
        koi.x += Math.cos(koi.angle) * koi.speed;
        koi.y += Math.sin(koi.angle) * koi.speed;
        if (koi.x < -30) koi.x = canvas.width + 30;
        if (koi.x > canvas.width + 30) koi.x = -30;
        if (koi.y < -30) koi.y = canvas.height + 30;
        if (koi.y > canvas.height + 30) koi.y = -30;

        c.save();
        c.translate(koi.x, koi.y);
        c.rotate(koi.angle);
        c.fillStyle = koi.color;
        c.globalAlpha = 0.48;
        c.beginPath();
        c.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(-16, 0);
        c.lineTo(-27, -7);
        c.lineTo(-27, 7);
        c.closePath();
        c.fill();
        c.restore();
      }

      // Draw ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.55;
        rp.alpha *= 0.978;

        c.strokeStyle = `rgba(${rp.hue}, ${rp.alpha})`;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        c.stroke();

        if (rp.r > 22) {
          c.strokeStyle = `rgba(${rp.hue}, ${rp.alpha * 0.45})`;
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(rp.x, rp.y, rp.r * 0.65, 0, Math.PI * 2);
          c.stroke();
        }

        if (rp.alpha < 0.03 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      // Draw floating lotus petals
      for (const p of petals) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.99;
        p.vy *= 0.99;
        p.rot += p.vrot;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.hue;
        c.beginPath();
        c.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    function startLoop() {
      if (!rafId) drawFrame();
    }

    return { startLoop };
  })();

  /* =====================================================
     GAME 3: SERENITY POP
     ===================================================== */
  const bubblesGame = (() => {
    const canvas = document.getElementById("bubbles-canvas");
    const c = canvas.getContext("2d");
    const scoreEl = document.getElementById("bubbles-score");
    const burstBtn = document.getElementById("bubbles-burst-btn");

    const bubbles = [];
    const sparks = [];
    let score = 0;
    let rafId = null;

    const COLORS = [
      ["#38bdf8", "rgba(56, 189, 248, 0.25)"],
      ["#818cf8", "rgba(129, 140, 248, 0.25)"],
      ["#f472b6", "rgba(244, 114, 182, 0.25)"],
      ["#34d399", "rgba(52, 211, 153, 0.25)"]
    ];

    function spawnBubble(yPos = canvas.height + 35) {
      const palette = COLORS[Math.floor(Math.random() * COLORS.length)];
      const radius = 18 + Math.random() * 24;
      bubbles.push({
        x: 40 + Math.random() * (canvas.width - 80),
        y: yPos,
        r: radius,
        speed: 0.45 + Math.random() * 0.7,
        wobblePhase: Math.random() * Math.PI * 2,
        stroke: palette[0],
        fill: palette[1]
      });
    }

    for (let i = 0; i < 14; i++) {
      spawnBubble(Math.random() * canvas.height);
    }

    function popAt(x, y) {
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 8) {
          bubbles.splice(i, 1);
          score += 1;
          scoreEl.textContent = String(score);

          // Spawn shimmer sparks
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI * 2 * k) / 12;
            sparks.push({
              x: b.x,
              y: b.y,
              vx: Math.cos(a) * (1.2 + Math.random() * 1.8),
              vy: Math.sin(a) * (1.2 + Math.random() * 1.8),
              alpha: 1,
              color: b.stroke
            });
          }

          const note = PENTATONIC[score % PENTATONIC.length];
          playGentleChime(note, 0.45, 0.055);
          spawnBubble();
          break;
        }
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      popAt(x, y);
    });

    burstBtn.addEventListener("click", () => {
      for (let i = 0; i < 7; i++) {
        spawnBubble(canvas.height - 10 + Math.random() * 50);
      }
      playGentleChime(587.33, 0.6, 0.04);
    });

    function drawFrame() {
      if (activeGame !== "bubbles") {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(drawFrame);

      c.fillStyle = "#060b16";
      c.fillRect(0, 0, canvas.width, canvas.height);

      while (bubbles.length < 15) spawnBubble();

      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.speed;
        b.wobblePhase += 0.02;
        b.x += Math.sin(b.wobblePhase) * 0.35;

        if (b.y < -b.r - 10) {
          bubbles.splice(i, 1);
          spawnBubble();
          continue;
        }

        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        c.fillStyle = b.fill;
        c.fill();
        c.strokeStyle = b.stroke;
        c.lineWidth = 2;
        c.stroke();

        // Highlight specular crescent
        c.beginPath();
        c.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.22, 0, Math.PI * 2);
        c.fillStyle = "rgba(255, 255, 255, 0.45)";
        c.fill();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= 0.03;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        c.globalAlpha = s.alpha;
        c.fillStyle = s.color;
        c.beginPath();
        c.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }
    }

    function startLoop() {
      if (!rafId) drawFrame();
    }

    return { startLoop };
  })();

  /* =====================================================
     GAME 4: MINDFUL MEMORY BLOOM
     ===================================================== */
  const memoryGame = (() => {
    const grid = document.getElementById("memory-grid");
    const movesEl = document.getElementById("memory-moves");
    const pairsEl = document.getElementById("memory-pairs");
    const msgEl = document.getElementById("memory-message");
    const resetBtn = document.getElementById("memory-reset-btn");

    const SYMBOLS = ["🪷", "🌙", "🌊", "🌸", "🦋", "⭐", "🌿", "🔮"];
    let cards = [];
    let flipped = [];
    let matchedCount = 0;
    let moves = 0;
    let locked = false;

    function init() {
      const deck = [...SYMBOLS, ...SYMBOLS];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      cards = deck.map((symbol, idx) => ({
        id: idx,
        symbol,
        revealed: false,
        matched: false
      }));
      flipped = [];
      matchedCount = 0;
      moves = 0;
      locked = false;
      msgEl.textContent = "";
      render();
    }

    function render() {
      movesEl.textContent = String(moves);
      pairsEl.textContent = `${matchedCount} / 8`;
      grid.innerHTML = "";

      for (const card of cards) {
        const btn = document.createElement("button");
        btn.type = "button";
        const isOpen = card.revealed || card.matched;
        btn.className = `memory-card${isOpen ? "" : " hidden-face"}${card.matched ? " matched" : ""}`;
        btn.textContent = isOpen ? card.symbol : "✦";
        btn.setAttribute("aria-label", isOpen ? card.symbol : "Hidden card");

        btn.addEventListener("click", () => handleFlip(card));
        grid.appendChild(btn);
      }
    }

    function handleFlip(card) {
      if (locked || card.revealed || card.matched) return;
      card.revealed = true;
      flipped.push(card);
      playGentleChime(523.25, 0.3, 0.035);
      render();

      if (flipped.length === 2) {
        moves += 1;
        const [a, b] = flipped;
        if (a.symbol === b.symbol) {
          a.matched = true;
          b.matched = true;
          matchedCount += 1;
          flipped = [];
          playGentleChime(783.99, 0.6, 0.05);
          render();

          if (matchedCount === SYMBOLS.length) {
            msgEl.textContent = `Peaceful garden completed in ${moves} mindful moves ✨`;
          }
        } else {
          locked = true;
          setTimeout(() => {
            a.revealed = false;
            b.revealed = false;
            flipped = [];
            locked = false;
            render();
          }, 720);
        }
      }
    }

    resetBtn.addEventListener("click", init);
    init();
    return { init };
  })();

  /* =====================================================
     TAB SWITCHING
     ===================================================== */
  function selectGame(gameId) {
    activeGame = gameId;
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.game === gameId));
    panels.forEach((p) => p.classList.toggle("active", p.id === `panel-${gameId}`));

    if (gameId !== "breathing") breath.stop();
    if (gameId === "zen-pond") zenPond.startLoop();
    if (gameId === "bubbles") bubblesGame.startLoop();
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => selectGame(tab.dataset.game));
  });

  return { selectGame };
}
