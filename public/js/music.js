/**
 * Lumina Premium Music & Soundscapes Studio
 * Synthesizes 6 distinct, warm, studio-textured ambient/lo-fi/meditation tracks
 * completely offline using Web Audio API (with soft reverb, lowpass warmth,
 * generative chords/melodies, nature layer mixer, visualizer, and local audio support).
 */

export const PREMIUM_TRACKS = [
  {
    id: "midnight-aurora",
    title: "Midnight Aurora",
    subtitle: "Deep Space Ambient • Ethereal Fmaj9 Pads & Starlight Bells",
    tag: "Ambient",
    icon: "🌌",
    tempoMs: 3600,
    chords: [
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 261.63, 349.23]
    ],
    scale: [523.25, 587.33, 659.25, 783.99, 880.0],
    style: "aurora"
  },
  {
    id: "kyoto-rain",
    title: "Kyoto Rain & Lo-Fi Piano",
    subtitle: "Warm Felt Rhodes Chords • Gentle Rain Ambience",
    tag: "Lo-Fi Chill",
    icon: "🌧️",
    tempoMs: 2800,
    chords: [
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 196.0, 246.94, 329.63],
      [146.83, 220.0, 261.63, 329.63]
    ],
    scale: [392.0, 440.0, 493.88, 587.33, 659.25],
    style: "lofi",
    autoRain: 0.28
  },
  {
    id: "chakra-432",
    title: "432Hz Chakra Solitude",
    subtitle: "Harmonic Singing Bowls • Deep Meditation Resonance",
    tag: "432Hz Meditate",
    icon: "🪷",
    tempoMs: 4400,
    chords: [
      [108.0, 216.0, 432.0],
      [144.0, 216.0, 324.0, 432.0],
      [108.0, 162.0, 324.0, 648.0]
    ],
    scale: [432.0, 540.0, 648.0, 864.0],
    style: "bowl"
  },
  {
    id: "oceanic-twilight",
    title: "Oceanic Twilight",
    subtitle: "Coastal Surf Swells • Soft Pentatonic Harp",
    tag: "Ocean Calm",
    icon: "🌊",
    tempoMs: 3200,
    chords: [
      [146.83, 220.0, 293.66, 349.23],
      [130.81, 196.0, 261.63, 329.63],
      [116.54, 174.61, 233.08, 293.66],
      [130.81, 196.0, 261.63, 392.0]
    ],
    scale: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
    style: "harp",
    autoOcean: 0.35
  },
  {
    id: "forest-dew",
    title: "Forest Morning Dew",
    subtitle: "Warm Marimba Arpeggios • Crystalline Wind Chimes",
    tag: "Nature",
    icon: "🌿",
    tempoMs: 2600,
    chords: [
      [130.81, 196.0, 261.63, 329.63],
      [174.61, 220.0, 261.63, 392.0],
      [164.81, 246.94, 329.63, 392.0],
      [146.83, 220.0, 293.66, 349.23]
    ],
    scale: [523.25, 659.25, 783.99, 880.0, 1046.5],
    style: "marimba"
  },
  {
    id: "focus-flow",
    title: "Focus Alpha Flow",
    subtitle: "10Hz Alpha Shimmer • Steady Study & Deep Work Pulse",
    tag: "Deep Focus",
    icon: "✨",
    tempoMs: 2400,
    chords: [
      [110.0, 164.81, 220.0, 329.63],
      [130.81, 196.0, 261.63, 329.63],
      [146.83, 220.0, 293.66, 349.23],
      [164.81, 246.94, 329.63, 392.0]
    ],
    scale: [440.0, 523.25, 587.33, 659.25, 783.99],
    style: "focus"
  }
];

export function createMusicStudio({ onNavigateToMusic, onToast }) {
  const els = {
    tracksGrid: document.getElementById("tracks-grid"),
    playBtn: document.getElementById("music-play-btn"),
    prevBtn: document.getElementById("music-prev-btn"),
    nextBtn: document.getElementById("music-next-btn"),
    title: document.getElementById("music-current-title"),
    subtitle: document.getElementById("music-current-subtitle"),
    statusBadge: document.getElementById("music-status-badge"),
    disc: document.getElementById("music-disc"),
    visualizer: document.getElementById("music-visualizer"),
    volumeSlider: document.getElementById("master-volume"),
    volumeVal: document.getElementById("master-volume-val"),
    rainSlider: document.getElementById("rain-layer"),
    rainVal: document.getElementById("rain-layer-val"),
    hearthSlider: document.getElementById("hearth-layer"),
    hearthVal: document.getElementById("hearth-layer-val"),
    sleepSelect: document.getElementById("sleep-timer-select"),
    customAudioInput: document.getElementById("custom-audio-input"),
    miniPlayer: document.getElementById("mini-player"),
    miniTitle: document.getElementById("mini-track-title"),
    miniMeta: document.getElementById("mini-track-meta"),
    miniPlayBtn: document.getElementById("mini-play-btn"),
    miniPrevBtn: document.getElementById("mini-prev-btn"),
    miniNextBtn: document.getElementById("mini-next-btn"),
    miniOpenBtn: document.getElementById("mini-open-studio-btn"),
    miniCloseBtn: document.getElementById("mini-close-btn"),
    topbarMusicBtn: document.getElementById("topbar-music-btn"),
    topbarMusicLabel: document.getElementById("topbar-music-label"),
    topbarEqBars: document.getElementById("topbar-eq-bars"),
    sidebarMusicBadge: document.getElementById("sidebar-music-badge")
  };

  const tracks = [...PREMIUM_TRACKS];
  let currentTrackIndex = 0;
  let isPlaying = false;
  let miniBarDismissed = false;
  let chordStep = 0;
  let schedulerTimer = null;
  let melodyTimer = null;
  let sleepTimeout = null;
  let animFrameId = null;

  // Web Audio nodes
  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let analyser = null;
  let reverbNode = null;
  let rainGain = null;
  let oceanGain = null;
  let binauralNodes = [];
  let customAudioEl = null;
  let customMediaSrc = null;

  function ensureAudioContext() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = Number(els.volumeSlider.value) / 100 * 0.75;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.84;

    musicBus = ctx.createBiquadFilter();
    musicBus.type = "lowpass";
    musicBus.frequency.value = 2100;

    // Algorithmic soft stereo reverb
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = buildReverbImpulse(ctx, 3.2, 2.5);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.42;

    musicBus.connect(masterGain);
    musicBus.connect(reverbNode);
    reverbNode.connect(reverbGain);
    reverbGain.connect(masterGain);

    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    setupNatureNoiseLayers();
    startVisualizerLoop();
    return ctx;
  }

  function buildReverbImpulse(audioCtx, durationSec, decay) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return impulse;
  }

  function createPinkNoiseBuffer(audioCtx, seconds = 4) {
    const length = audioCtx.sampleRate * seconds;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function setupNatureNoiseLayers() {
    const noiseBuf = createPinkNoiseBuffer(ctx, 5);

    // Rain layer (bandpass-filtered soft hiss)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.7;
    rainGain = ctx.createGain();
    rainGain.gain.value = (Number(els.rainSlider.value) / 100) * 0.38;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();

    // Ocean / Breeze swell layer (LFO-modulated lowpass noise)
    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = noiseBuf;
    oceanSrc.loop = true;
    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = "lowpass";
    oceanFilter.frequency.value = 520;
    const oceanSwell = ctx.createGain();
    oceanSwell.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.35;
    lfo.connect(lfoGain);
    lfoGain.connect(oceanSwell.gain);

    oceanGain = ctx.createGain();
    oceanGain.gain.value = (Number(els.hearthSlider.value) / 100) * 0.5;
    oceanSrc.connect(oceanFilter);
    oceanFilter.connect(oceanSwell);
    oceanSwell.connect(oceanGain);
    oceanGain.connect(masterGain);
    oceanSrc.start();
    lfo.start();
  }

  function playPadChord(freqs, durationSec, style) {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime;
    const attack = style === "bowl" ? 1.4 : 0.9;
    const release = durationSec * 0.65;

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const voiceGain = ctx.createGain();

      osc.type = style === "lofi" || style === "marimba" ? "triangle" : "sine";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.0025, now); // subtle warm chorus detune

      const peak = (style === "bowl" ? 0.08 : 0.055) / Math.sqrt(freqs.length);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + attack);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + release);

      osc.connect(voiceGain);
      osc2.connect(voiceGain);
      voiceGain.connect(musicBus);

      osc.start(now + idx * 0.04);
      osc2.start(now + idx * 0.04);
      osc.stop(now + durationSec + release + 0.1);
      osc2.stop(now + durationSec + release + 0.1);
    });
  }

  function playMelodyPluck(freq, style) {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = style === "marimba" || style === "harp" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now);

    const decay = style === "bowl" ? 2.8 : style === "aurora" ? 2.1 : 1.25;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(gain);
    gain.connect(musicBus);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }

  function clearProceduralLoops() {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = null;
    }
    binauralNodes.forEach((n) => {
      try { n.stop(); } catch {}
    });
    binauralNodes = [];
  }

  function startFocusAlphaLayer() {
    if (!ctx) return;
    const leftOsc = ctx.createOscillator();
    const rightOsc = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.015;
    leftOsc.frequency.value = 200;
    rightOsc.frequency.value = 210; // gentle 10Hz alpha resonance
    leftOsc.connect(g);
    rightOsc.connect(g);
    g.connect(musicBus);
    leftOsc.start();
    rightOsc.start();
    binauralNodes.push(leftOsc, rightOsc);
  }

  function startPlayback() {
    ensureAudioContext();
    clearProceduralLoops();

    const track = tracks[currentTrackIndex];
    isPlaying = true;
    miniBarDismissed = false;
    chordStep = 0;

    if (customAudioEl) {
      customAudioEl.pause();
    }

    if (track.isCustom && track.objectUrl) {
      if (!customAudioEl) {
        customAudioEl = new Audio();
        customAudioEl.loop = true;
        customMediaSrc = ctx.createMediaElementSource(customAudioEl);
        customMediaSrc.connect(masterGain);
      }
      customAudioEl.src = track.objectUrl;
      customAudioEl.play().catch(() => {});
    } else {
      // Apply recommended subtle ambient texture defaults if sliders are at 0
      if (track.autoRain && Number(els.rainSlider.value) === 0) {
        els.rainSlider.value = String(Math.round(track.autoRain * 100));
        els.rainVal.textContent = `${els.rainSlider.value}%`;
        if (rainGain) rainGain.gain.value = track.autoRain * 0.38;
      }
      if (track.autoOcean && Number(els.hearthSlider.value) === 0) {
        els.hearthSlider.value = String(Math.round(track.autoOcean * 100));
        els.hearthVal.textContent = `${els.hearthSlider.value}%`;
        if (oceanGain) oceanGain.gain.value = track.autoOcean * 0.5;
      }

      if (track.style === "focus") {
        startFocusAlphaLayer();
      }

      const playStep = () => {
        if (!isPlaying) return;
        const chord = track.chords[chordStep % track.chords.length];
        playPadChord(chord, track.tempoMs / 1000, track.style);
        chordStep += 1;
      };

      playStep();
      schedulerTimer = setInterval(playStep, track.tempoMs);

      melodyTimer = setInterval(() => {
        if (!isPlaying || Math.random() < 0.25) return;
        const note = track.scale[Math.floor(Math.random() * track.scale.length)];
        playMelodyPluck(note, track.style);
      }, Math.round(track.tempoMs / 3));
    }

    syncUI();
  }

  function pausePlayback() {
    isPlaying = false;
    clearProceduralLoops();
    if (customAudioEl) {
      customAudioEl.pause();
    }
    syncUI();
  }

  function togglePlayback() {
    if (isPlaying) pausePlayback();
    else startPlayback();
  }

  function playTrackById(trackId) {
    const idx = tracks.findIndex((t) => t.id === trackId);
    if (idx >= 0) {
      currentTrackIndex = idx;
      startPlayback();
      onToast(`Playing "${tracks[idx].title}"`);
    }
  }

  function nextTrack() {
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    if (isPlaying) startPlayback();
    else syncUI();
  }

  function prevTrack() {
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    if (isPlaying) startPlayback();
    else syncUI();
  }

  function startVisualizerLoop() {
    const canvas = els.visualizer;
    if (!canvas) return;
    const c = canvas.getContext("2d");
    const bins = new Uint8Array(analyser.frequencyBinCount);

    const draw = () => {
      animFrameId = requestAnimationFrame(draw);
      const w = canvas.width;
      const h = canvas.height;
      c.clearRect(0, 0, w, h);

      analyser.getByteFrequencyData(bins);
      const barCount = 32;
      const barW = w / barCount;

      for (let i = 0; i < barCount; i++) {
        const val = isPlaying ? bins[i % bins.length] / 255 : 0.06;
        const barH = Math.max(4, val * (h - 16));
        const x = i * barW + 3;
        const y = h - barH - 6;

        const grad = c.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(0.55, "#818cf8");
        grad.addColorStop(1, "#f472b6");

        c.fillStyle = grad;
        c.beginPath();
        c.roundRect(x, y, Math.max(4, barW - 6), barH, 4);
        c.fill();
      }
    };
    if (!animFrameId) draw();
  }

  function renderTrackCards() {
    els.tracksGrid.innerHTML = "";
    tracks.forEach((track, idx) => {
      const card = document.createElement("div");
      card.className = `track-card${idx === currentTrackIndex ? " active" : ""}`;
      card.innerHTML = `
        <div class="track-card-top">
          <span class="track-icon">${track.icon}</span>
          <span class="track-tag">${track.tag}</span>
        </div>
        <h4>${track.title}</h4>
        <p>${track.subtitle}</p>
      `;
      card.addEventListener("click", () => {
        currentTrackIndex = idx;
        startPlayback();
      });
      els.tracksGrid.appendChild(card);
    });
  }

  function syncUI() {
    const track = tracks[currentTrackIndex];
    els.title.textContent = track.title;
    els.subtitle.textContent = track.subtitle;
    els.statusBadge.textContent = isPlaying ? "Now Playing" : "Paused";
    els.playBtn.textContent = isPlaying ? "⏸ Pause" : "▶ Play";
    els.disc.classList.toggle("spinning", isPlaying);

    els.miniTitle.textContent = track.title;
    els.miniMeta.textContent = isPlaying ? "Playing • Lumina Soundscapes" : "Paused";
    els.miniPlayBtn.textContent = isPlaying ? "Pause" : "Play";
    els.miniPlayer.classList.toggle("hidden", miniBarDismissed || (!isPlaying && !ctx));

    els.topbarMusicLabel.textContent = isPlaying ? track.title : "Premium Music";
    els.topbarEqBars.classList.toggle("playing", isPlaying);
    els.sidebarMusicBadge.classList.toggle("hidden", !isPlaying);

    renderTrackCards();
  }

  function bindEvents() {
    els.playBtn.addEventListener("click", togglePlayback);
    els.miniPlayBtn.addEventListener("click", togglePlayback);
    els.prevBtn.addEventListener("click", prevTrack);
    els.miniPrevBtn.addEventListener("click", prevTrack);
    els.nextBtn.addEventListener("click", nextTrack);
    els.miniNextBtn.addEventListener("click", nextTrack);

    els.miniOpenBtn.addEventListener("click", onNavigateToMusic);
    els.miniCloseBtn.addEventListener("click", () => {
      miniBarDismissed = true;
      pausePlayback();
    });
    els.topbarMusicBtn.addEventListener("click", onNavigateToMusic);

    els.volumeSlider.addEventListener("input", () => {
      const pct = Number(els.volumeSlider.value);
      els.volumeVal.textContent = `${pct}%`;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime((pct / 100) * 0.75, ctx.currentTime, 0.05);
      }
    });

    els.rainSlider.addEventListener("input", () => {
      const pct = Number(els.rainSlider.value);
      els.rainVal.textContent = `${pct}%`;
      if (rainGain && ctx) {
        rainGain.gain.setTargetAtTime((pct / 100) * 0.38, ctx.currentTime, 0.05);
      }
    });

    els.hearthSlider.addEventListener("input", () => {
      const pct = Number(els.hearthSlider.value);
      els.hearthVal.textContent = `${pct}%`;
      if (oceanGain && ctx) {
        oceanGain.gain.setTargetAtTime((pct / 100) * 0.5, ctx.currentTime, 0.05);
      }
    });

    els.sleepSelect.addEventListener("change", () => {
      if (sleepTimeout) {
        clearTimeout(sleepTimeout);
        sleepTimeout = null;
      }
      const mins = Number(els.sleepSelect.value);
      if (mins > 0) {
        sleepTimeout = setTimeout(() => {
          pausePlayback();
          els.sleepSelect.value = "0";
          onToast("Sleep timer finished — sweet rest ✨");
        }, mins * 60 * 1000);
        onToast(`Sleep timer set for ${mins} minutes`);
      }
    });

    els.customAudioInput.addEventListener("change", () => {
      const file = els.customAudioInput.files?.[0];
      if (!file) return;
      const objectUrl = URL.createObjectURL(file);
      const customTrack = {
        id: `custom-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ""),
        subtitle: "Your Local Audio Track",
        tag: "My Music",
        icon: "🎧",
        isCustom: true,
        objectUrl
      };
      tracks.unshift(customTrack);
      currentTrackIndex = 0;
      startPlayback();
      onToast(`Added "${customTrack.title}"`);
    });
  }

  bindEvents();
  syncUI();

  return {
    playTrackById,
    togglePlayback,
    syncUI
  };
}
