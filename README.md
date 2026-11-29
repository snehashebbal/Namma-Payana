# NAMMA PAYANA — Voice-First Multilingual Bengaluru Transit Assistant

**Your Voice. Your Language. Your Journey.**

NAMMA PAYANA is an accessible, voice-first public transit assistant built for Bengaluru commuters (BMTC & Namma Metro). It combines live GPS stop discovery, multilingual speech recognition/synthesis, and real-time multi-modal transfer routing without requiring paid API keys.

## Key Features

- **Zero-Key Real-Time Bengaluru Transit Routing:** Uses open GTFS routing (`api.transitous.org`) to compute Direct Bus, 2-Stage Bus Transfers, and Namma Metro + Feeder options across Bengaluru.
- **Live GPS & Stop Discovery:** Automatically detects the passenger's neighborhood and nearest BMTC bus stop and Namma Metro station via browser Geolocation and OpenStreetMap Overpass/Nominatim APIs.
- **Multilingual Voice Guidance:** Speaks clear, Google Maps-style stage-by-stage boarding and transfer instructions aloud in Kannada, Telugu, Tamil, Hindi, Malayalam, and English.
- **Accessibility Controls:** High-contrast dark interface, toggleable large typography, and audio replay.

## Quick Start (Docker)

\`\`\`bash
docker compose up --build
\`\`\`
Open **http://localhost:3000** in your browser and allow location access.

## Local Development (Node.js)

\`\`\`bash
npm install
npm run dev
\`\`\`
