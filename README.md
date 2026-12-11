# Lumina AI — Mindful AI Chat, Music & Relaxing Games

**Lumina** is a full-featured AI chatting companion (inspired by Gemini and ChatGPT) enhanced with personalized daily greetings, motivational slogans and positive quotes, interactive daily buddy check-ins, a premium procedural ambient music studio, and mind-relaxing sensory games.

## Key Features

- **Personalized Time-of-Day Greetings**: Automatically greets you by name (`Good Morning, <username>`, `Good Afternoon, <username>`, `Good Evening, <username>`) based on your local time.
- **Motivational Slogans & Positive Quotes**: Surfaces a daily valuable slogan and positive quote right inside the message section, with instant refresh and favorite-saving.
- **Daily Buddy Check-Ins & Streak Tracking**: Greets you every day with friendly buddy check-ins (*"Hey buddy, how is your day going? Have a nice day ahead!"*), quick mood chips, and streak tracking.
- **Gemini / ChatGPT-Style AI Chat**:
  - Works immediately out of the box using Lumina's built-in smart engine (conversational buddy, code snippets, safe math evaluation, daily planning, and stress-relief guidance).
  - First-class **Google Gemini API** support (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`) via **Settings** (or server `.env` via `.env.example` -> `GEMINI_API_KEY=...`) with a live **Test Gemini Connection** button, plus optional OpenAI API support.
  - Markdown rendering with copyable code blocks, persistent conversation history, and multiple AI persona modes.
- **Premium Music & Soundscapes Studio**:
  - 6 rich Web Audio API compositions (*Midnight Aurora*, *Kyoto Rain & Lo-Fi Piano*, *432Hz Chakra Solitude*, *Oceanic Twilight*, *Forest Morning Dew*, *Focus Alpha Flow*) plus independent Rain & Ocean/Breeze texture layers, live frequency visualizer, sleep timer, and local audio file playback.
- **Mind-Relaxing Games Studio**:
  - **Cosmic Breath** (4-7-8, Box, and Coherent breathing visualizer)
  - **Zen Ripple Pond** (interactive water ripples, drifting koi, floating petals & pentatonic chimes)
  - **Serenity Pop** (bioluminescent rising bubbles with musical marimba pops)
  - **Mindful Memory Bloom** (untimed nature & cosmic pair matching)

## Running Locally

- **Quick Start (Windows)**: Double-click `Start-Lumina.bat`
- **Command Line**:
  ```bash
  npm start
  ```
  Then open `http://127.0.0.1:3000` in your browser.
- **Download / Install**: Click **Download App** in the sidebar to download a single-file offline `Lumina-AI-Standalone.html`, download the full portable `Lumina-AI.zip`, install Lumina as a desktop PWA, or get the **Android APK**.

## Building the Android APK

1. Sync the latest standalone bundle into the Android project:
   ```bash
   npm run sync:android
   ```
2. Open the `android/` folder in **Android Studio** (or run `gradle assembleDebug` inside `android/` with JDK 17 + Android SDK), **or** push to GitHub `main` — the included [build-apk.yml](.github/workflows/build-apk.yml) workflow automatically builds and publishes `Lumina-AI.apk` to GitHub Releases.

## Running Tests

```bash
npm test
```
