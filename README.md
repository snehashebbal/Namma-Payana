# NAMMA PAYANA — Voice-First Multilingual Public Transit Assistant

**Your Voice. Your Language. Your Journey.**

NAMMA PAYANA is an accessible, voice-first public transit assistant designed for Bengaluru's **BMTC Bus** and **Namma Metro** networks. Built to remove language, literacy, and navigation barriers, it enables commuters—including senior citizens, migrant workers, and visually impaired passengers—to ask for directions naturally in Kannada, Telugu, Tamil, Hindi, Malayalam, or English without typing or navigating complex menus.

---

## Key Features

* **Automatic Multilingual Voice Loop:** Automatically detects the passenger's spoken language from audio, transcribes it in native regional script, and responds aloud in the same language.
* **Spoken Confirmation Guardrails:** Repeats the understood destination back to the passenger and asks for a verbal or one-tap "Yes / No" confirmation before issuing directions.
* **Locality-First Route Filtering & Wrong-Stop Alerts:** Filters city-wide BMTC routes down to the exact buses serving the passenger's current stop/zone first, alerting riders if they are standing on the opposite side of major junctions (such as Central Silk Board) and guiding them across pedestrian skywalks.
* **3-Way Multimodal Comparison:** Evaluates and compares **1. Direct Bus**, **2. Changing Buses (2-Bus Hub Transfer)**, and **3. Namma Metro** options for every journey, along with verified station platform, elevator, and washroom locations.
* **Accessibility & Smart Bus Stop Kiosk Mode:** Includes High Contrast mode, Large Regional Script rendering, variable speech speed (`0.7x` Slow, `1.0x` Normal, `1.25x` Fast), hands-free voice commands (*"Repeat that"*, *"Speak slowly"*, *"Where am I?"*, *"What's next?"*), and a public kiosk mode that auto-wipes passenger session history after 45 seconds of inactivity.
* **Keyless Demo Mode Support:** Starts and runs immediately without any secret API keys, featuring built-in interactive multilingual scenarios and a local transit resolution engine.

---

## Quick Start (Docker — Recommended)

This repository is configured to build and run with a single command on port `3000`, with **no `.env` file or secret keys required**.

```bash
docker-compose up --build
```

Once started, open your browser and visit:
**[http://localhost:3000](http://localhost:3000)**

---

## Local Development Setup (Node.js)

If you prefer running the development server directly without Docker:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the application:**
   ```bash
   npm run dev
   ```
   The app will start on **[http://localhost:3000](http://localhost:3000)** in **Keyless Demo Mode** out of the box.

3. **Optional — Enable Live Cloud Audio & AI Reasoning:**
   Copy `.env.example` to `.env` and add your API key if you wish to test live cloud speech-to-text and neural TTS:
   ```bash
   cp .env.example .env
   ```
   Update `.env`:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *(Note: If `VITE_GEMINI_API_KEY` is not set, the app displays a "Key Not Set (Demo Mode)" indicator and runs all interactive multilingual demo scenarios using its built-in local transit engine and browser speech synthesis.)*

---

## Project Structure

```text
Namma-Payana/
├── public/                 # Static assets
├── src/
│   ├── App.jsx             # Core voice state machine, locality filter, UI & radar schematic
│   ├── index.css           # Tailwind CSS configuration
│   └── main.jsx            # React entry point
├── .env.example            # Environment variable template (no secret keys committed)
├── Dockerfile              # Multi-stage Vite build + Nginx Alpine production image
├── docker-compose.yml      # Single-command container setup exposing port 3000
├── nginx.conf              # SPA routing configuration for port 3000
├── package.json            # Project dependencies and build scripts
└── vite.config.js          # Vite server configuration (port 3000)
```

---

## Testing the Prototype

1. Open **[http://localhost:3000](http://localhost:3000)**.
2. Expand **Interactive Multilingual Scenarios** at the top of the screen and select any scenario:
   * **Kannada Passenger at Majestic:** Filters Majestic locality routes and compares BMTC `314-D` with Namma Metro Purple Line to Indiranagar.
   * **Elderly Telugu Passenger at Silk Board:** Detects wrong-side service road boarding and compares direct `500-CA` vs `500-D` transfer to Kadugodi/ITPL.
   * **Metro Alternative from MG Road (English):** Contrasts road traffic on `335-E` against traffic-free Purple Line Metro to Whitefield.
   * **Washroom & Lift Inside Metro (Hindi):** Provides step-free elevator and accessible washroom directions inside Indiranagar Metro Station.
3. Confirm the spoken readback by clicking **Yes, Correct** (or saying *"Yes"*) to hear and inspect the 3-way route breakdown and live schematic tracker.
