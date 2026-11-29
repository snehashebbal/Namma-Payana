import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Mic,
  Volume2,
  VolumeX,
  RotateCcw,
  Navigation,
  Train,
  Bus,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Play,
  Square,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Compass,
  Clock,
  Users,
  Eye,
  Sliders,
  Info,
  ArrowRight,
  RefreshCw,
  Send,
  Filter,
  Type
} from 'lucide-react';

// ============================================================================
// 1. COMPREHENSIVE BENGALURU TRANSIT DIRECTORY (Indexed by Ordered Stops & Zones)
// ============================================================================

const BENGALURU_LOCATIONS = [
  {
    id: 'majestic',
    name: 'Kempegowda Bus Station (Majestic)',
    canonicalStop: 'Majestic',
    localityZone: 'Central Hub (Majestic / Shivajinagar)',
    type: 'BUS_HUB',
    lat: 12.9767,
    lng: 77.5713,
    metroStation: 'Nadaprabhu Kempegowda Station, Majestic (Purple & Green Line Interchange)',
    note: 'Major BMTC terminal & Namma Metro interchange hub.',
    nearbyStops: [
      { id: 'maj-p12', name: 'BMTC Platform 12', direction: 'Eastbound (Indiranagar / ITPL)', bays: 'Bay 12A - 12C' },
      { id: 'maj-p19', name: 'BMTC Platform 19', direction: 'Southbound (Jayanagar / Silk Board)', bays: 'Bay 19A - 19B' }
    ]
  },
  {
    id: 'silk_board_wrong',
    name: 'Central Silk Board (Northbound Service Road - Opposite Bay)',
    canonicalStop: 'Central Silk Board',
    localityZone: 'Outer Ring Road South (Silk Board / HSR)',
    type: 'BUS_STOP_WRONG_SIDE',
    lat: 12.9177,
    lng: 77.6238,
    metroStation: 'RV Road / Jayadeva Interchange (Feeder Bus 500-D / 356-C)',
    note: 'You are currently on the Northbound side (towards Koramangala/BTM). Buses toward Marathahalli, KR Puram & ITPL board across the junction at Eastbound Bay C.',
    nearbyStops: [
      { id: 'sb-north', name: 'Silk Board Northbound Stop (Current)', direction: 'Towards BTM Layout / Madiwala', bays: 'Bay A' },
      { id: 'sb-east', name: 'Silk Board ORR Eastbound Stop (Across Skywalk)', direction: 'Towards HSR Layout / Bellandur / Marathahalli', bays: 'Bay C' }
    ]
  },
  {
    id: 'mg_road',
    name: 'MG Road Bus Stop & Metro Station',
    canonicalStop: 'MG Road',
    localityZone: 'Central Business District (MG Road / Brigade)',
    type: 'MULTIMODAL_HUB',
    lat: 12.9756,
    lng: 77.6066,
    metroStation: 'Mahatma Gandhi Road Metro Station (Purple Line)',
    note: 'Direct Purple Line access toward Whitefield (Kadugodi) & Challaghatta.',
    nearbyStops: [
      { id: 'mg-1', name: 'MG Road Brigade Junction Stop', direction: 'Eastbound (Indiranagar / Whitefield)', bays: 'Bay 1' },
      { id: 'mg-2', name: 'Anil Kumble Circle Stop', direction: 'Westbound (Majestic / Shivajinagar)', bays: 'Bay 2' }
    ]
  },
  {
    id: 'indiranagar_metro',
    name: 'Indiranagar Namma Metro Station & CMH Road',
    canonicalStop: 'Indiranagar',
    localityZone: 'East Arterial (Indiranagar / Domlur)',
    type: 'METRO_STATION',
    lat: 12.9784,
    lng: 77.6408,
    metroStation: 'Indiranagar Metro Station (Purple Line)',
    note: 'Elevated Purple Line station. Concourse has accessible lift, washrooms near Gate B, and ticket counters.',
    nearbyStops: [
      { id: 'ind-1', name: 'CMH Road Metro Feeder Stop', direction: 'Towards Domlur / Koramangala / CV Raman Nagar', bays: 'Gate A Exit' }
    ]
  },
  {
    id: 'marathahalli_bridge',
    name: 'Marathahalli Bridge & ORR Junction',
    canonicalStop: 'Marathahalli',
    localityZone: 'Outer Ring Road East (Marathahalli / Bellandur)',
    type: 'BUS_HUB',
    lat: 12.9569,
    lng: 77.7011,
    metroStation: 'KR Puram Metro Station (15 mins north via ORR bus 500-D)',
    note: 'Major intersection connecting Outer Ring Road (500-D/500-CA) and Old Airport Road (335-E).',
    nearbyStops: [
      { id: 'mar-1', name: 'Marathahalli Bridge Eastbound', direction: 'Towards ITPL / Hoodi / Kadugodi', bays: 'Bay 1' },
      { id: 'mar-2', name: 'Marathahalli ORR Northbound', direction: 'Towards KR Puram / Hebbal', bays: 'Bay 2' }
    ]
  },
  {
    id: 'kr_puram_hub',
    name: 'KR Puram Railway & Namma Metro Interchange',
    canonicalStop: 'KR Puram',
    localityZone: 'North-East Interchange (KR Puram / Tin Factory)',
    type: 'MULTIMODAL_HUB',
    lat: 13.0012,
    lng: 77.6793,
    metroStation: 'Krishnarajapura (KR Puram) Metro Station (Purple Line)',
    note: 'Direct skywalk connecting Purple Line Metro, Indian Railways, and ORR BMTC buses.',
    nearbyStops: [
      { id: 'krp-1', name: 'KR Puram ORR Bus Bay', direction: 'Towards Silk Board / Hebbal / Whitefield', bays: 'Bay A' }
    ]
  }
];

/**
 * Full City-Wide BMTC Directory indexed by ordered stops and locality zones.
 * The Dynamic Locality Filter scans this complete directory first to isolate
 * ONLY routes serving the passenger's active locality before resolving paths.
 */
const CITY_BMTC_DIRECTORY = [
  {
    routeNumber: '335-E',
    operator: 'BMTC Vajra / Express',
    localityZones: ['Central Hub (Majestic / Shivajinagar)', 'Central Business District (MG Road / Brigade)', 'East Arterial (Indiranagar / Domlur)', 'Outer Ring Road East (Marathahalli / Bellandur)', 'Whitefield / ITPL / Kadugodi'],
    stops: ['Majestic', 'Corporation', 'Richmond Circle', 'MG Road', 'Domlur', 'HAL', 'Marathahalli', 'Kundalahalli', 'ITPL', 'Kadugodi'],
    boardingGuide: {
      'Majestic': 'Platform 12, Bay 12B',
      'MG Road': 'Brigade Junction Stop, Bay 1',
      'Indiranagar': 'Domlur / Old Airport Road Feeder (10 mins walk or 201-R)',
      'Marathahalli': 'Marathahalli Bridge Eastbound Bay 1'
    },
    frequencyEstimate: 'Estimated every 12–18 mins',
    baseMinutes: 70
  },
  {
    routeNumber: '500-CA',
    operator: 'BMTC Outer Ring Road — Kadugodi Direct',
    localityZones: ['South Bengaluru (Banashankari / Jayanagar)', 'Outer Ring Road South (Silk Board / HSR)', 'Outer Ring Road East (Marathahalli / Bellandur)', 'Whitefield / ITPL / Kadugodi'],
    stops: ['Banashankari', 'Jayadeva', 'Central Silk Board', 'HSR Layout', 'Agara', 'Bellandur', 'Marathahalli', 'Karthik Nagar', 'Mahadevapura', 'Hoodi', 'ITPL', 'Kadugodi'],
    boardingGuide: {
      'Central Silk Board': 'ORR Eastbound Bay C (Cross via pedestrian skywalk from Northbound side)',
      'Marathahalli': 'Marathahalli Bridge Eastbound Bay 1'
    },
    frequencyEstimate: 'Estimated every 15–20 mins',
    baseMinutes: 65
  },
  {
    routeNumber: '500-D',
    operator: 'BMTC Outer Ring Road (Silk Board – Hebbal)',
    localityZones: ['Outer Ring Road South (Silk Board / HSR)', 'Outer Ring Road East (Marathahalli / Bellandur)', 'North-East Interchange (KR Puram / Tin Factory)', 'North Bengaluru (Hebbal / Nagawara)'],
    stops: ['Central Silk Board', 'HSR Layout', 'Bellandur', 'Marathahalli', 'Doddanekundi', 'KR Puram', 'Ramamurthy Nagar', 'Kalyan Nagar', 'Nagawara', 'Hebbal'],
    boardingGuide: {
      'Central Silk Board': 'ORR Eastbound Bay C (Cross via pedestrian skywalk)',
      'Marathahalli': 'Marathahalli ORR Northbound Bay 2',
      'KR Puram': 'KR Puram ORR Bus Bay A'
    },
    frequencyEstimate: 'Estimated every 8–12 mins',
    baseMinutes: 65,
    terminatesNote: 'Terminates at Hebbal — does NOT continue to Kadugodi or ITPL.'
  },
  {
    routeNumber: '314-D / 315-K',
    operator: 'BMTC Arterial East',
    localityZones: ['Central Hub (Majestic / Shivajinagar)', 'East Arterial (Indiranagar / Domlur)'],
    stops: ['Majestic', 'Shivajinagar', 'Ulsoor', 'Indiranagar', '100 Feet Road', 'CV Raman Nagar'],
    boardingGuide: {
      'Majestic': 'Platform 12, Bay 12A',
      'Indiranagar': 'CMH Road Metro Stop'
    },
    frequencyEstimate: 'Estimated every 15–20 mins',
    baseMinutes: 35
  },
  {
    routeNumber: 'G-4 / 356-CW',
    operator: 'BMTC Hosur Road / South-East',
    localityZones: ['Central Hub (Majestic / Shivajinagar)', 'Central Business District (MG Road / Brigade)', 'Outer Ring Road South (Silk Board / HSR)', 'Electronic City'],
    stops: ['Majestic', 'Richmond Circle', 'MG Road', 'Adugodi', 'Koramangala', 'Madiwala', 'Central Silk Board', 'Electronic City'],
    boardingGuide: {
      'Majestic': 'Platform 19, Bay 19A',
      'MG Road': 'Brigade Road / Richmond Circle Stop',
      'Central Silk Board': 'Hosur Road Southbound Bay B'
    },
    frequencyEstimate: 'Estimated every 10–15 mins',
    baseMinutes: 55
  },
  {
    routeNumber: '201-R',
    operator: 'BMTC Inner Ring Road Feeder',
    localityZones: ['Outer Ring Road South (Silk Board / HSR)', 'East Arterial (Indiranagar / Domlur)'],
    stops: ['Central Silk Board', 'Koramangala', 'Ejipura', 'Domlur', 'Indiranagar'],
    boardingGuide: {
      'Central Silk Board': 'Silk Board Northbound Bay A',
      'Indiranagar': 'CMH Road Gate A Exit Stop'
    },
    frequencyEstimate: 'Estimated every 12–16 mins',
    baseMinutes: 32
  },
  {
    routeNumber: '304-E / 500-F',
    operator: 'BMTC KR Puram – Whitefield Connector',
    localityZones: ['North-East Interchange (KR Puram / Tin Factory)', 'Whitefield / ITPL / Kadugodi'],
    stops: ['KR Puram', 'Mahadevapura', 'Hoodi', 'ITPL', 'Kadugodi'],
    boardingGuide: {
      'KR Puram': 'KR Puram ORR / Tin Factory Bay A'
    },
    frequencyEstimate: 'Estimated every 10–15 mins',
    baseMinutes: 28
  },
  {
    routeNumber: 'KIA-8 / KIA-8C',
    operator: 'BMTC Vayu Vajra Airport Express',
    localityZones: ['Electronic City', 'Outer Ring Road South (Silk Board / HSR)', 'Outer Ring Road East (Marathahalli / Bellandur)', 'North-East Interchange (KR Puram / Tin Factory)', 'North Bengaluru (Hebbal / Nagawara)', 'Kempegowda International Airport (KIA)'],
    stops: ['Electronic City', 'Central Silk Board', 'HSR Layout', 'Bellandur', 'Marathahalli', 'KR Puram', 'Hebbal', 'Yelahanka', 'Kempegowda International Airport'],
    boardingGuide: {
      'Central Silk Board': 'ORR Eastbound Bay C',
      'Marathahalli': 'Marathahalli ORR Northbound Bay 2',
      'KR Puram': 'KR Puram ORR Bus Bay A'
    },
    frequencyEstimate: 'Estimated every 20–30 mins',
    baseMinutes: 95
  },
  {
    routeNumber: 'KIA-9',
    operator: 'BMTC Vayu Vajra Central Airport Express',
    localityZones: ['Central Hub (Majestic / Shivajinagar)', 'North Bengaluru (Hebbal / Nagawara)', 'Kempegowda International Airport (KIA)'],
    stops: ['Majestic', 'Mekhri Circle', 'Hebbal', 'Yelahanka', 'Kempegowda International Airport'],
    boardingGuide: {
      'Majestic': 'Kempegowda Bus Station Vayu Vajra Bay (Near Platform 1)'
    },
    frequencyEstimate: 'Estimated every 15–20 mins',
    baseMinutes: 65
  }
];

const VERIFIED_METRO_STATIONS = [
  {
    id: 'majestic_metro',
    name: 'Nadaprabhu Kempegowda Station, Majestic',
    canonicalStop: 'Majestic',
    lines: ['Purple Line (Whitefield Kadugodi <-> Challaghatta)', 'Green Line (Nagasandra <-> Silk Institute)'],
    platforms: {
      purpleEast: 'Platform 1 — Towards MG Road, Indiranagar, KR Puram & Whitefield (Kadugodi)',
      purpleWest: 'Platform 2 — Towards Vijayanagar, Kengeri & Challaghatta',
      greenNorth: 'Lower Concourse Platform 3 — Towards Yeshwanthpur & Nagasandra',
      greenSouth: 'Lower Concourse Platform 4 — Towards Lalbagh, Jayanagar, RV Road & Silk Institute'
    },
    facilities: {
      washrooms: 'Paid & accessible washrooms located at Upper Concourse near Gate B (towards BMTC Bus Stand subway).',
      lifts: 'Wheelchair-accessible elevators connect Street Level, Upper Concourse, Purple Line Platforms 1 & 2, and Lower Green Line Platforms 3 & 4.',
      exits: 'Gate A: Railway Station | Gate B: BMTC Kempegowda Bus Terminal Subway | Gate C: Gubbi Thotadappa Road'
    }
  },
  {
    id: 'indiranagar_metro_station',
    name: 'Indiranagar Metro Station',
    canonicalStop: 'Indiranagar',
    lines: ['Purple Line'],
    platforms: {
      eastbound: 'Platform 1 — Towards Baiyappanahalli, KR Puram, ITPL & Whitefield (Kadugodi)',
      westbound: 'Platform 2 — Towards MG Road, Majestic & Challaghatta'
    },
    facilities: {
      washrooms: 'Accessible washrooms located on the Concourse Level near Gate B (paid area side, next to Customer Care).',
      lifts: 'Lift available from CMH Road Footpath (Gate A side) to Concourse, and Concourse to Platforms 1 & 2.',
      exits: 'Gate A: CMH Road North / 100 Feet Road | Gate B: CMH Road South / Metro Feeder Bus Stop'
    }
  },
  {
    id: 'mg_road_metro',
    name: 'Mahatma Gandhi Road Metro Station',
    canonicalStop: 'MG Road',
    lines: ['Purple Line'],
    platforms: {
      eastbound: 'Platform 1 — Towards Indiranagar, KR Puram & Whitefield (Kadugodi)',
      westbound: 'Platform 2 — Towards Cubbon Park, Majestic & Challaghatta'
    },
    facilities: {
      washrooms: 'Washrooms available at Concourse Level near Gate A.',
      lifts: 'Elevator access from Boulevard / Brigade Road junction to Concourse and Platforms.',
      exits: 'Gate A: MG Road / Anil Kumble Circle | Gate B: Brigade Road Junction'
    }
  },
  {
    id: 'kr_puram_metro',
    name: 'Krishnarajapura (KR Puram) Metro Station',
    canonicalStop: 'KR Puram',
    lines: ['Purple Line'],
    platforms: {
      eastbound: 'Platform 1 — Towards Hoodi, Pattandur Agrahara (ITPL) & Whitefield (Kadugodi)',
      westbound: 'Platform 2 — Towards Baiyappanahalli, Indiranagar, MG Road & Majestic'
    },
    facilities: {
      washrooms: 'Concourse level near Gate A.',
      lifts: 'Direct skywalk & lift connection to KR Puram Railway Station and Outer Ring Road (500-D / KIA bus stop).',
      exits: 'Gate A: Outer Ring Road / Tin Factory side | Gate B: KR Puram Railway Station'
    }
  }
];

const DEMO_SCENARIOS = [
  {
    id: 'sc-kannada-bus',
    badge: 'Kannada • Locality Bus Search',
    title: 'Kannada Passenger at Majestic',
    subtitle: 'Filters Majestic locality buses to Indiranagar & confirms aloud',
    languageCode: 'kn-IN',
    languageName: 'Kannada',
    locationId: 'majestic',
    sampleUtterance: 'ನಮಸ್ಕಾರ, ನಾನು ಮೆಜೆಸ್ಟಿಕ್‌ನಿಂದ ಇಂದಿರಾನಗರಕ್ಕೆ ಹೋಗಬೇಕು. ಯಾವ ಬಸ್ ಹತ್ತಬೇಕು?'
  },
  {
    id: 'sc-telugu-wrong-stop',
    badge: 'Telugu • Wrong Stop & Kadugodi',
    title: 'Elderly Telugu Passenger at Silk Board',
    subtitle: 'Guides across skywalk; compares 500-CA Direct vs 500-D Transfer',
    languageCode: 'te-IN',
    languageName: 'Telugu',
    locationId: 'silk_board_wrong',
    sampleUtterance: 'నేను సిల్క్ బోర్డ్ దగ్గర ఉన్నాను, కాడుగోడి మరియు ఐటిపిఎల్ వెళ్లే బస్సు ఏది? నేను సరైన స్టాప్‌లోనే ఉన్నానా?'
  },
  {
    id: 'sc-english-metro-alt',
    badge: 'English • Smart Alternative',
    title: 'Metro Alternative from MG Road',
    subtitle: 'Compares locality buses vs fast Purple Line Metro to Whitefield',
    languageCode: 'en-IN',
    languageName: 'English',
    locationId: 'mg_road',
    sampleUtterance: 'Bus traffic to Whitefield Kadugodi looks heavy right now. What are my bus and metro options from MG Road?'
  },
  {
    id: 'sc-station-washroom',
    badge: 'Hindi • Station Facility',
    title: 'Washroom & Lift Inside Metro',
    subtitle: 'Finds accessible washroom and lift at Indiranagar Station',
    languageCode: 'hi-IN',
    languageName: 'Hindi',
    locationId: 'indiranagar_metro',
    sampleUtterance: 'इंदिरानगर मेट्रो स्टेशन के अंदर वॉशरूम और लिफ्ट कहाँ है?'
  }
];

// ============================================================================
// 2. DYNAMIC LOCALITY-FIRST ROUTE SEARCH & GRAPH FILTERING ENGINE
// ============================================================================

/**
 * Dynamically searches the full city BMTC directory, filters to ONLY routes
 * operating in the passenger's current locality/stop, and resolves:
 *  - Direct routes serving that locality
 *  - 1-transfer hub connections starting from that locality
 *  - Nearby verified Metro stations & facilities
 */
function searchLocalityTransitNetwork(currentLocation) {
  const stopName = currentLocation.canonicalStop;
  const zoneName = currentLocation.localityZone;

  // Step 1: Filter city-wide routes to ONLY those operating in this locality/stop
  const localityFilteredRoutes = CITY_BMTC_DIRECTORY.filter(
    (route) =>
      route.stops.includes(stopName) ||
      route.localityZones.includes(zoneName)
  );

  // Step 2: Identify all possible 1-transfer connections originating from this locality's buses
  const transferHubs = ['Central Silk Board', 'Marathahalli', 'KR Puram', 'Majestic', 'Indiranagar', 'Hebbal'];
  const localityTransferOptions = [];

  localityFilteredRoutes.forEach((firstLeg) => {
    const originIdx = firstLeg.stops.indexOf(stopName);
    if (originIdx === -1) return;

    firstLeg.stops.slice(originIdx + 1).forEach((intermediateStop) => {
      if (!transferHubs.includes(intermediateStop)) return;

      CITY_BMTC_DIRECTORY.forEach((secondLeg) => {
        if (secondLeg.routeNumber === firstLeg.routeNumber) return;
        const transferIdx = secondLeg.stops.indexOf(intermediateStop);
        if (transferIdx !== -1 && transferIdx < secondLeg.stops.length - 1) {
          localityTransferOptions.push({
            firstBus: firstLeg.routeNumber,
            transferHub: intermediateStop,
            secondBus: secondLeg.routeNumber,
            reachesStops: secondLeg.stops.slice(transferIdx + 1)
          });
        }
      });
    });
  });

  // Step 3: Filter verified Metro stations near this locality
  const localityMetroStations = VERIFIED_METRO_STATIONS.filter(
    (st) => st.canonicalStop === stopName || currentLocation.metroStation.includes(st.name.split(',')[0])
  );

  return {
    totalCityRoutesScanned: CITY_BMTC_DIRECTORY.length,
    localityStop: stopName,
    localityZone: zoneName,
    matchingLocalityRoutes: localityFilteredRoutes,
    possibleTransfersFromLocality: localityTransferOptions.slice(0, 14),
    nearbyVerifiedMetro: localityMetroStations.length > 0 ? localityMetroStations : VERIFIED_METRO_STATIONS
  };
}

// ============================================================================
// 3. GEMINI AI MULTILINGUAL TRANSIT INTELLIGENCE & NATIVE TTS ENGINE
// ============================================================================

const GEMINI_MODEL = 'gemini-3-flash-preview';
const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result || '';
      const base64 = dataUrl.toString().split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function transcribeAndDetectLanguageFromAudio(audioBlob, mimeType = 'audio/webm', maxRetries = 2) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('API key not set. Please use the Interactive Demo Scenarios below to test the app without an API key.');
  }
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Listen carefully to the passenger's spoken audio in this public transit assistant app.
1. Automatically identify the exact language spoken (e.g., Kannada kn-IN, Telugu te-IN, Tamil ta-IN, Hindi hi-IN, Malayalam ml-IN, English en-IN, Marathi mr-IN, Bengali bn-BD). Do NOT default to Kannada or English unless that is actually spoken.
2. Transcribe the exact spoken words accurately in that language's native script (for example, Telugu in Telugu script, Hindi in Devanagari script, Tamil in Tamil script, Kannada in Kannada script, Malayalam in Malayalam script, English in Latin script).
3. If the audio is silent or unintelligible, return empty transcript.`
          },
          {
            inlineData: {
              mimeType: mimeType || 'audio/webm',
              data: base64Audio
            }
          }
        ]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          transcript: {
            type: 'STRING',
            description: 'Exact transcription in native script of the spoken language'
          },
          detectedLang: {
            type: 'STRING',
            description: 'BCP-47 language tag such as te-IN, hi-IN, ta-IN, ml-IN, kn-IN, en-IN'
          },
          languageName: {
            type: 'STRING',
            description: 'Language name in English e.g. Telugu, Hindi, Tamil, Malayalam, Kannada, English'
          }
        },
        required: ['transcript', 'detectedLang', 'languageName']
      }
    }
  };

  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`Audio STT HTTP ${response.status}`);
        }
        throw new Error(`Audio STT Error ${response.status}`);
      }

      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty audio transcription');
      return JSON.parse(text);
    } catch (err) {
      attempt++;
      if (attempt > maxRetries) throw err;
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt - 1) * 800));
    }
  }
}

function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function pcmToWav(pcm16, sampleRate = 24000) {
  const numChannels = 1;
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  const dataSize = pcm16.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const pcmBytes = new Uint8Array(pcm16.buffer);
  new Uint8Array(buffer, 44).set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
}

function sanitizeForSpeech(rawText) {
  if (!rawText) return '';
  return rawText
    .replace(/[*#_`~>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function synthesizeGeminiMultilingualTTS(text, langCode = 'en-IN', maxRetries = 2) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
  if (!apiKey) {
    // If no API key, silently fall back to browser speech synthesis instead of throwing an error
    throw new Error('TTS API key not set');
  }
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent?key=${apiKey}`;
  const cleanText = sanitizeForSpeech(text);
  const voiceName = langCode.startsWith('te') || langCode.startsWith('kn') ? 'Aoede' : 'Kore';

  const payload = {
    contents: [
      {
        parts: [
          {
            text: `Speak clearly, warmly, and naturally at a helpful pace in language ${langCode}: ${cleanText}`
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    },
    model: GEMINI_TTS_MODEL
  };

  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`TTS HTTP ${response.status}`);
        }
        throw new Error(`TTS Error ${response.status}`);
      }

      const result = await response.json();
      const part = result?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
      const audioData = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType || 'audio/L16;rate=24000';

      if (!audioData) throw new Error('No audio inlineData returned');

      const rateMatch = mimeType.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
      const pcmBuffer = base64ToArrayBuffer(audioData);
      const pcm16 = new Int16Array(pcmBuffer);
      const wavBlob = pcmToWav(pcm16, sampleRate);
      return URL.createObjectURL(wavBlob);
    } catch (err) {
      attempt++;
      if (attempt > maxRetries) throw err;
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt - 1) * 800));
    }
  }
}

async function callGeminiWithRetry(payload, maxRetries = 3) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('API key not set. Configure VITE_GEMINI_API_KEY in your environment or use Demo Scenarios.');
  }
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`HTTP ${response.status}`);
        }
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API Error ${response.status}`);
      }

      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini');
      return JSON.parse(text);
    } catch (err) {
      attempt++;
      if (attempt > maxRetries) throw err;
      const delay = Math.pow(2, attempt - 1) * 1000;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

async function analyzePassengerUtterance({
  utterance,
  currentLocation,
  pendingConfirmation,
  activeJourney
}) {
  const systemPrompt = `You are NAMMA PAYANA, a voice-first, accessible AI public transit assistant for Bengaluru (BMTC Buses & Namma Metro).
Your core mission:
1. Automatically detect the passenger's spoken language (e.g., Kannada kn-IN, Telugu te-IN, Tamil ta-IN, Hindi hi-IN, Malayalam ml-IN, English en-IN, Marathi mr-IN, Bengali bn-BD). NEVER ask them to choose a language manually.
2. Determine if the utterance is:
   - "VOICE_COMMAND": e.g. "repeat that", "speak slowly", "where am I", "what's next", "help me", "stop", or equivalents in Kannada/Telugu/Hindi/Tamil/Malayalam.
   - "CONFIRM_YES": If there is a pending confirmation and the user says Yes / ಹೌದು / అవును / हाँ / ஆம் / അതെ / correct / proceed.
   - "CONFIRM_NO": If there is a pending confirmation and the user says No / ಇಲ್ಲ / కాదు / नहीं / இல்லை / അല്ല / wrong / change.
   - "TRANSIT_QUERY": A new question about buses, wrong bus stop, metro stations, platforms, lifts, washrooms, exits, or multimodal alternatives.
3. For "TRANSIT_QUERY":
   - Generate "confirmationReadback": Repeat/paraphrase the passenger's complete request clearly and politely in the EXACT SAME detected language, ending with a short Yes/No confirmation question in that same language.

Current GPS Context:
- Location Name: ${currentLocation.name}
- Locality Zone: ${currentLocation.localityZone}
- Location Type: ${currentLocation.type}
- Note: ${currentLocation.note || 'Standard stop'}
- Nearby Stops: ${JSON.stringify(currentLocation.nearbyStops)}
- Nearby Metro: ${currentLocation.metroStation}
- Pending Confirmation Active: ${pendingConfirmation ? JSON.stringify(pendingConfirmation) : 'None'}
- Active Journey Steps Count: ${activeJourney ? activeJourney.steps.length : 0}`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `Passenger said: "${utterance}"` }]
      }
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          intentType: {
            type: 'STRING',
            enum: ['VOICE_COMMAND', 'CONFIRM_YES', 'CONFIRM_NO', 'TRANSIT_QUERY']
          },
          voiceCommand: {
            type: 'STRING',
            enum: ['NONE', 'REPEAT', 'SPEAK_SLOWLY', 'WHERE_AM_I', 'WHATS_NEXT', 'HELP_ME', 'STOP']
          },
          detectedLang: {
            type: 'STRING',
            description: 'BCP-47 tag like kn-IN, te-IN, ta-IN, hi-IN, ml-IN, en-IN'
          },
          languageName: {
            type: 'STRING',
            description: 'Human readable language name e.g. Kannada, Telugu, English, Hindi, Tamil, Malayalam'
          },
          normalizedEnglishIntent: {
            type: 'STRING',
            description: 'Clear summary of what the user wants in English'
          },
          spokenConfirmation: {
            type: 'STRING',
            description: 'Complete natural sentence in the exact detected language script repeating what the user asked and asking Yes or No, with no markdown symbols.'
          }
        },
        required: [
          'intentType',
          'voiceCommand',
          'detectedLang',
          'languageName',
          'normalizedEnglishIntent',
          'spokenConfirmation'
        ]
      }
    }
  };

  return await callGeminiWithRetry(payload);
}

async function generateTransitGuidance({
  confirmedRequest,
  languageCode,
  languageName,
  currentLocation,
  localitySearchContext
}) {
  const systemPrompt = `You are NAMMA PAYANA, generating spoken-first public transit guidance in ${languageName} (${languageCode}).

DYNAMIC LOCALITY-FIRST ROUTE FILTERING RULES:
1. You have been given the output of our Locality Transit Search Engine ("localitySearchContext"), which scanned ${localitySearchContext.totalCityRoutesScanned} city-wide BMTC routes and filtered them down to ONLY the ${localitySearchContext.matchingLocalityRoutes.length} routes operating in the passenger's current locality ("${localitySearchContext.localityStop}" — ${localitySearchContext.localityZone}).
2. ONLY recommend buses from "matchingLocalityRoutes" for the first leg! Do NOT suggest buses that do not pass through "${localitySearchContext.localityStop}".
3. Check the ordered "stops" array of each matching route carefully:
   - A direct bus is ONLY valid if the passenger's destination appears AFTER "${localitySearchContext.localityStop}" in that route's ordered "stops" list (for instance, 500-CA reaches Kadugodi/ITPL, whereas 500-D terminates at Hebbal and does NOT go to Kadugodi/ITPL).
4. Speak warmly, clearly, and concisely in ${languageName} (${languageCode}) using the native script of ${languageName}. Write spokenGuidance specifically to be heard aloud naturally — NEVER include markdown symbols like **, #, or bullet asterisks.
5. ALWAYS evaluate and provide THREE clear, structured journey ways for the passenger (in ${languageName}):
   - Option 1 (directBusOption): Direct via BMTC bus from "matchingLocalityRoutes" if available (specify exact bus number, ordered corridor stops, boarding bay, and estimated time). If NO direct bus from this locality reaches the destination, explicitly set "isAvailable": false, set "busNumbers": "Not Available", and explain why.
   - Option 2 (changingBusesOption): Changing buses (2-bus transfer via shared hubs in "possibleTransfersFromLocality" such as KR Puram, Marathahalli, Silk Board, or Hebbal) — especially highlight when transferring saves waiting or travel time compared to waiting for a direct bus. If not applicable, set "isAvailable": false.
   - Option 3 (metroOption): Using Namma Metro (direct Purple/Green line or Feeder Bus + Metro, specifying exact verified station names, platform numbers, and direction). If Metro is not available near the destination (such as Kempegowda International Airport or Electronic City), explicitly set "isAvailable": false and explain that direct Metro is not available there while highlighting the available bus/feeder options.
6. CRITICAL SPOKEN RULE FOR UNAVAILABLE ROUTES: Never stay silent or fail when one mode is unavailable! In "spokenGuidance", ALWAYS mention how many buses operate in their locality, state which option(s) ARE available with exact bus numbers / metro platforms, and explicitly state aloud which option is NOT available.
7. Explicitly distinguish between verified station facts (platform numbers, exits, lifts, bays) and **Estimated** wait/travel times.

CURRENT PASSENGER LOCATION:
${JSON.stringify(currentLocation)}

LOCALITY-FILTERED TRANSIT SEARCH RESULTS:
${JSON.stringify(localitySearchContext)}`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Generate complete spoken guidance and 3-way route comparison (1. Direct Bus, 2. Changing Buses, 3. Using Metro) in ${languageName} (${languageCode}) for: "${confirmedRequest}"`
          }
        ]
      }
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          spokenGuidance: {
            type: 'STRING',
            description: 'Full natural spoken instructions in the target language script covering locality routes, best route, and comparing Direct Bus, Changing Buses, and Metro, zero markdown symbols.'
          },
          displayGuidance: {
            type: 'STRING',
            description: 'Clean visual summary text in the target language script for on-screen reading.'
          },
          summaryHeadline: {
            type: 'STRING',
            description: 'Short headline in the target language'
          },
          recommendedMode: {
            type: 'STRING',
            enum: ['DIRECT_BUS', 'CHANGING_BUSES', 'METRO', 'STATION_WAYFINDING']
          },
          directBusOption: {
            type: 'OBJECT',
            properties: {
              isAvailable: { type: 'BOOLEAN' },
              busNumbers: { type: 'STRING', description: 'e.g. BMTC 500-CA or Not Available' },
              routeCorridor: { type: 'STRING', description: 'Key stops along this direct route' },
              boardingPoint: { type: 'STRING' },
              estimatedTime: { type: 'STRING' },
              statusNote: { type: 'STRING', description: 'e.g. Direct • No Transfer or Not Available' }
            },
            required: ['isAvailable', 'busNumbers', 'routeCorridor', 'boardingPoint', 'estimatedTime', 'statusNote']
          },
          changingBusesOption: {
            type: 'OBJECT',
            properties: {
              isAvailable: { type: 'BOOLEAN' },
              isRecommended: { type: 'BOOLEAN' },
              firstBus: { type: 'STRING', description: 'First bus number and destination stop (or Not Available)' },
              transferPoint: { type: 'STRING', description: 'Where to alight and change bus' },
              secondBus: { type: 'STRING', description: 'Connecting bus number to final destination' },
              estimatedTime: { type: 'STRING' },
              timeAdvantageNote: { type: 'STRING', description: 'Why changing buses is faster or useful compared to direct bus, or why unavailable' }
            },
            required: ['isAvailable', 'isRecommended', 'firstBus', 'transferPoint', 'secondBus', 'estimatedTime', 'timeAdvantageNote']
          },
          metroOption: {
            type: 'OBJECT',
            properties: {
              isAvailable: { type: 'BOOLEAN' },
              lineAndPlatform: { type: 'STRING', description: 'Verified Metro line, station & platform number (or Not Available)' },
              feederConnection: { type: 'STRING', description: 'Walk or feeder bus needed to reach/exit Metro' },
              estimatedTime: { type: 'STRING' },
              advantageNote: { type: 'STRING', description: 'Traffic bypass/speed comparison, or clear reason why Metro is not available' }
            },
            required: ['isAvailable', 'lineAndPlatform', 'feederConnection', 'estimatedTime', 'advantageNote']
          },
          wrongStopAlert: {
            type: 'STRING',
            description: 'Empty string if at right stop, otherwise clear alert message in target language'
          },
          steps: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                stepNumber: { type: 'INTEGER' },
                mode: { type: 'STRING', enum: ['WALK', 'BUS', 'METRO', 'FACILITY', 'ALERT'] },
                instruction: { type: 'STRING', description: 'Spoken-ready instruction in target language' },
                landmarkDetail: { type: 'STRING', description: 'Verified platform, bay, gate, or lift detail' },
                estimateTag: { type: 'STRING', description: 'e.g. Verified Location or Estimated 16 mins' }
              },
              required: ['stepNumber', 'mode', 'instruction', 'landmarkDetail', 'estimateTag']
            }
          }
        },
        required: [
          'spokenGuidance',
          'displayGuidance',
          'summaryHeadline',
          'recommendedMode',
          'directBusOption',
          'changingBusesOption',
          'metroOption',
          'wrongStopAlert',
          'steps'
        ]
      }
    }
  };

  return await callGeminiWithRetry(payload);
}

// ============================================================================
// 4. AUDIO CHIME & UNLOCK HELPERS
// ============================================================================

let sharedAudioCtx = null;

function unlockAudioPlayback() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume();
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  } catch {
    // Ignore autoplay unlock errors
  }
}

function playAudioCue(type = 'start') {
  try {
    unlockAudioPlayback();
    if (!sharedAudioCtx) return;
    const ctx = sharedAudioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'start') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'confirm') {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.setValueAtTime(840, now + 0.1);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'error') {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.linearRampToValueAtTime(240, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

// ============================================================================
// 5. SCHEMATIC TRANSIT & STATION RADAR VISUALIZATION COMPONENT
// ============================================================================

function TransitSchematicRadar({ currentLocation, journeyPlan, activeStepIndex, highContrast, largeText }) {
  const steps = journeyPlan?.steps || [];
  const activeStep = steps[activeStepIndex] || null;

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border transition-all ${highContrast
          ? 'bg-black border-yellow-400 text-yellow-300'
          : 'bg-[#0F233C]/90 border-[#38BDF8]/25 text-[#FAF9F6] shadow-xl'
        }`}
      aria-label="Live Transit Schematic and Step Tracker"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Compass className={`w-5 h-5 ${highContrast ? 'text-yellow-400' : 'text-[#0D9488]'}`} />
          <h3 className="font-semibold text-sm sm:text-base tracking-wide uppercase">
            Live Journey & Station Schematic
          </h3>
        </div>
        <span
          className={`text-xs px-2.5 py-1 rounded-full font-medium ${highContrast
              ? 'bg-yellow-400 text-black'
              : 'bg-[#0D9488]/20 text-[#38BDF8] border border-[#38BDF8]/30'
            }`}
        >
          {journeyPlan ? `Step ${activeStepIndex + 1} of ${steps.length}` : 'GPS Radar Active'}
        </span>
      </div>

      {/* Custom Responsive SVG Schematic Map */}
      <div className="relative w-full overflow-hidden rounded-xl bg-[#07111F] border border-white/10 p-2">
        <svg
          viewBox="0 0 640 190"
          className="w-full h-36 sm:h-44 block"
          role="img"
          aria-label="Schematic transit route visualization"
        >
          <line x1="30" y1="55" x2="610" y2="55" stroke="#9333EA" strokeWidth="4" strokeOpacity="0.45" strokeDasharray="8 6" />
          <text x="36" y="42" fill="#C084FC" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
            NAMMA METRO PURPLE LINE CORRIDOR
          </text>

          <line x1="30" y1="138" x2="610" y2="138" stroke="#0D9488" strokeWidth="4" strokeOpacity="0.45" />
          <text x="36" y="164" fill="#5EEAD4" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
            BMTC LOCALITY BUS & FEEDER CORRIDOR
          </text>

          {steps.length > 0 ? (
            steps.map((step, idx) => {
              const total = Math.max(steps.length - 1, 1);
              const x = 75 + (idx / total) * 490;
              const y = step.mode === 'METRO' ? 55 : step.mode === 'BUS' ? 138 : 96;
              const isCurrent = idx === activeStepIndex;
              const isPast = idx < activeStepIndex;

              const nextStep = steps[idx + 1];
              const nextX = nextStep ? 75 + ((idx + 1) / total) * 490 : null;
              const nextY = nextStep
                ? nextStep.mode === 'METRO'
                  ? 55
                  : nextStep.mode === 'BUS'
                    ? 138
                    : 96
                : null;

              return (
                <g key={step.stepNumber}>
                  {nextStep && (
                    <line
                      x1={x}
                      y1={y}
                      x2={nextX}
                      y2={nextY}
                      stroke={isPast ? '#0D9488' : '#38BDF8'}
                      strokeWidth="4"
                      strokeDasharray={nextStep.mode === 'WALK' ? '5 5' : 'none'}
                    />
                  )}

                  {isCurrent && (
                    <circle cx={x} cy={y} r="22" fill="#38BDF8" fillOpacity="0.22">
                      <animate attributeName="r" values="16;26;16" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}

                  <circle
                    cx={x}
                    cy={y}
                    r={isCurrent ? 14 : 10}
                    fill={isCurrent ? '#FACC15' : isPast ? '#0D9488' : '#0B192C'}
                    stroke={isCurrent ? '#FFFFFF' : '#38BDF8'}
                    strokeWidth="3"
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill={isCurrent ? '#0B192C' : '#FFFFFF'}
                    fontSize="11"
                    fontWeight="bold"
                  >
                    {step.stepNumber}
                  </text>
                  <text
                    x={x}
                    y={y > 100 ? y - 18 : y + 26}
                    textAnchor="middle"
                    fill="#E0F2FE"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {step.mode}
                  </text>
                </g>
              );
            })
          ) : (
            <g>
              <circle cx="320" cy="96" r="46" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeWidth="1.5">
                <animate attributeName="r" values="20;65;20" dur="3.5s" repeatCount="indefinite" />
                <animate attributeName="stroke-opacity" values="0.6;0.05;0.6" dur="3.5s" repeatCount="indefinite" />
              </circle>
              <circle cx="320" cy="96" r="14" fill="#0D9488" stroke="#E0F2FE" strokeWidth="3" />
              <text x="320" y="72" textAnchor="middle" fill="#FAF9F6" fontSize="12" fontWeight="bold">
                YOU ARE HERE
              </text>
              <text x="320" y="124" textAnchor="middle" fill="#38BDF8" fontSize="11">
                {currentLocation.name}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Active Step Highlight Banner */}
      {activeStep && (
        <div
          className={`mt-3 p-3.5 rounded-xl border flex items-start justify-between gap-3 ${highContrast
              ? 'bg-yellow-400/15 border-yellow-400 text-yellow-200'
              : 'bg-[#0B192C] border-[#0D9488]/50 text-[#FAF9F6]'
            }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
              <span>Current Guidance • Step {activeStep.stepNumber}</span>
              <span className="px-2 py-0.5 rounded bg-[#0D9488]/30 text-[#5EEAD4]">
                {activeStep.estimateTag}
              </span>
            </div>
            <p className={`${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'} font-medium leading-relaxed`}>
              {activeStep.instruction}
            </p>
            <p className="text-xs opacity-85 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
              <span>{activeStep.landmarkDetail}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. MAIN APPLICATION COMPONENT: NAMMA PAYANA
// ============================================================================

export default function App() {
  // Assistant Finite State Machine: IDLE | LISTENING | PROCESSING | CONFIRMING | SPEAKING | ERROR
  const [assistantState, setAssistantState] = useState('IDLE');
  const [statusMessage, setStatusMessage] = useState('Tap the microphone or speak naturally in your language.');
  const [errorMessage, setErrorMessage] = useState('');

  // Language & Speech Settings (Auto-detected per passenger; never forced manually)
  const [detectedLanguage, setDetectedLanguage] = useState({ code: 'en-IN', name: 'Auto-Detect Ready' });
  const [speechRate, setSpeechRate] = useState(1.0); // 0.7x Slow, 1.0x Normal, 1.25x Fast
  const [isMuted, setIsMuted] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isSynthesizingVoice, setIsSynthesizingVoice] = useState(false);
  const [activeVoiceEngine, setActiveVoiceEngine] = useState('Gemini Multilingual Voice');

  // Accessibility & Kiosk Mode
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [kioskMode, setKioskMode] = useState(false);
  const [kioskCountdown, setKioskCountdown] = useState(45);

  // Location State (Browser GPS + Verified Bengaluru Transit Stops)
  const [selectedLocationId, setSelectedLocationId] = useState('majestic');
  const [gpsStatus, setGpsStatus] = useState('SIMULATED_VERIFIED'); // LIVE_GPS | SIMULATED_VERIFIED | UNAVAILABLE
  const [rawCoords, setRawCoords] = useState(null);

  // Conversation & Journey State (Isolated per passenger session)
  const [transcript, setTranscript] = useState('');
  const [typedFallback, setTypedFallback] = useState('');
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [journeyPlan, setJourneyPlan] = useState(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [sessionHistory, setSessionHistory] = useState([]);

  // UI Drawers
  const [demoDrawerOpen, setDemoDrawerOpen] = useState(true);
  const [commandsHelpOpen, setCommandsHelpOpen] = useState(false);
  const [micSupported, setMicSupported] = useState(true);

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const silenceTimerRef = useRef(null);
  const activeAudioElRef = useRef(null);
  const activeAudioUrlRef = useRef(null);
  const speechRequestIdRef = useRef(0);

  const currentLocation = useMemo(
    () => BENGALURU_LOCATIONS.find((l) => l.id === selectedLocationId) || BENGALURU_LOCATIONS[0],
    [selectedLocationId]
  );

  // Dynamic Locality Route Search Results computed immediately when location changes
  const localitySearchData = useMemo(
    () => searchLocalityTransitNetwork(currentLocation),
    [currentLocation]
  );

  // --------------------------------------------------------------------------
  // Inject Accessible Multilingual Google Fonts (Plus Jakarta Sans + Noto Sans Scripts)
  // --------------------------------------------------------------------------
  useEffect(() => {
    const fontLinkId = 'namma-payana-multilingual-fonts';
    if (!document.getElementById(fontLinkId)) {
      const link = document.createElement('link');
      link.id = fontLinkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Noto+Sans+Kannada:wght@400;500;600;700;800&family=Noto+Sans+Malayalam:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700;800&family=Noto+Sans+Telugu:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // --------------------------------------------------------------------------
  // Dual-Engine Multilingual TTS (Gemini 2.5 Flash Native Audio + Web Speech API)
  // --------------------------------------------------------------------------
  const stopSpeaking = useCallback(() => {
    speechRequestIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeAudioElRef.current) {
      try {
        activeAudioElRef.current.pause();
        activeAudioElRef.current.currentTime = 0;
      } catch { }
      activeAudioElRef.current = null;
    }
    if (activeAudioUrlRef.current) {
      try {
        URL.revokeObjectURL(activeAudioUrlRef.current);
      } catch { }
      activeAudioUrlRef.current = null;
    }
    setIsAudioPlaying(false);
    setIsSynthesizingVoice(false);
  }, []);

  const speakText = useCallback(
    async (text, langCode = 'en-IN', onDone = null, overrideRate = null) => {
      const cleanText = sanitizeForSpeech(text);
      if (!cleanText) return;
      setLastSpokenText(cleanText);

      if (isMuted) {
        if (onDone) onDone();
        return;
      }

      stopSpeaking();
      const requestId = ++speechRequestIdRef.current;
      const effectiveRate = overrideRate || speechRate;
      const baseLang = (langCode || 'en-IN').split('-')[0].toLowerCase();

      const voices =
        typeof window !== 'undefined' && 'speechSynthesis' in window
          ? window.speechSynthesis.getVoices()
          : [];
      const exactVoice = voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase());
      const prefixVoice = voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
      const matchedSystemVoice = exactVoice || prefixVoice;

      const isRegionalIndian = ['kn', 'te', 'ta', 'hi', 'ml', 'mr', 'bn'].includes(baseLang);
      const shouldUseGeminiTTS = isRegionalIndian || !matchedSystemVoice;

      const playViaSystemVoice = () => {
        if (requestId !== speechRequestIdRef.current) return;
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          setIsAudioPlaying(false);
          if (onDone) onDone();
          return;
        }

        setActiveVoiceEngine('System Voice');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = langCode;
        utterance.rate = effectiveRate;
        utterance.pitch = 1.0;
        if (matchedSystemVoice) {
          utterance.voice = matchedSystemVoice;
        }

        let started = false;
        const startGuard = setTimeout(() => {
          if (!started && requestId === speechRequestIdRef.current) {
            window.speechSynthesis.cancel();
            setIsAudioPlaying(false);
            if (onDone) onDone();
          }
        }, 2500);

        utterance.onstart = () => {
          started = true;
          clearTimeout(startGuard);
          if (requestId !== speechRequestIdRef.current) return;
          setIsAudioPlaying(true);
          setAssistantState((prev) => (prev === 'CONFIRMING' ? 'CONFIRMING' : 'SPEAKING'));
        };

        utterance.onend = () => {
          clearTimeout(startGuard);
          if (requestId !== speechRequestIdRef.current) return;
          setIsAudioPlaying(false);
          setAssistantState((prev) => (prev === 'CONFIRMING' ? 'CONFIRMING' : 'IDLE'));
          if (onDone) onDone();
        };

        utterance.onerror = () => {
          clearTimeout(startGuard);
          if (requestId !== speechRequestIdRef.current) return;
          setIsAudioPlaying(false);
          setAssistantState((prev) => (prev === 'CONFIRMING' ? 'CONFIRMING' : 'IDLE'));
          if (onDone) onDone();
        };

        window.speechSynthesis.speak(utterance);
      };

      if (shouldUseGeminiTTS) {
        try {
          setIsSynthesizingVoice(true);
          setActiveVoiceEngine('Gemini Multilingual Voice');
          const wavUrl = await synthesizeGeminiMultilingualTTS(cleanText, langCode);
          if (requestId !== speechRequestIdRef.current) {
            URL.revokeObjectURL(wavUrl);
            return;
          }

          setIsSynthesizingVoice(false);
          activeAudioUrlRef.current = wavUrl;
          const audio = new Audio(wavUrl);
          audio.playbackRate = effectiveRate;
          activeAudioElRef.current = audio;

          audio.onplay = () => {
            if (requestId !== speechRequestIdRef.current) return;
            setIsAudioPlaying(true);
            setAssistantState((prev) => (prev === 'CONFIRMING' ? 'CONFIRMING' : 'SPEAKING'));
          };

          audio.onended = () => {
            if (requestId !== speechRequestIdRef.current) return;
            setIsAudioPlaying(false);
            setAssistantState((prev) => (prev === 'CONFIRMING' ? 'CONFIRMING' : 'IDLE'));
            if (onDone) onDone();
          };

          audio.onerror = () => {
            if (requestId !== speechRequestIdRef.current) return;
            setIsAudioPlaying(false);
            playViaSystemVoice();
          };

          await audio.play();
          return;
        } catch {
          if (requestId !== speechRequestIdRef.current) return;
          setIsSynthesizingVoice(false);
          playViaSystemVoice();
          return;
        }
      }

      playViaSystemVoice();
    },
    [isMuted, speechRate, stopSpeaking]
  );

  // --------------------------------------------------------------------------
  // Core Conversation & Dynamic Locality Route Resolution Handlers
  // --------------------------------------------------------------------------
  const executeConfirmedRequest = useCallback(
    async (normalizedIntent, languageCode, languageName) => {
      setPendingConfirmation(null);
      setAssistantState('PROCESSING');
      setStatusMessage(
        `Filtering ${localitySearchData.totalCityRoutesScanned} city routes to ${localitySearchData.matchingLocalityRoutes.length} routes in ${currentLocation.canonicalStop} (${languageName})...`
      );

      try {
        const plan = await generateTransitGuidance({
          confirmedRequest: normalizedIntent,
          languageCode,
          languageName,
          currentLocation,
          localitySearchContext: localitySearchData
        });

        setJourneyPlan(plan);
        setActiveStepIndex(0);
        setSessionHistory((prev) => [
          ...prev,
          { role: 'assistant', text: plan.displayGuidance || plan.spokenGuidance, lang: languageCode }
        ]);
        setStatusMessage(plan.summaryHeadline || 'Here is your locality-filtered transit guidance.');
        await speakText(plan.spokenGuidance, languageCode);
      } catch (err) {
        playAudioCue('error');
        setAssistantState('ERROR');
        const fallbackErrMsg =
          err?.message || 'Unable to generate transit guidance right now. Please try again.';
        setErrorMessage(fallbackErrMsg);
        await speakText(
          'Sorry, I could not fetch that route right now. Please tap the microphone and try again.',
          'en-IN'
        );
      }
    },
    [currentLocation, localitySearchData, speakText]
  );

  const handleVoiceCommand = useCallback(
    async (cmd, langCode = 'en-IN') => {
      const targetLang = langCode || detectedLanguage.code || 'en-IN';
      if (cmd === 'STOP') {
        stopSpeaking();
        setAssistantState('IDLE');
        setStatusMessage('Stopped audio. Tap the microphone whenever you are ready.');
        return;
      }
      if (cmd === 'REPEAT') {
        if (lastSpokenText) {
          await speakText(lastSpokenText, targetLang);
        } else {
          await speakText('Nothing has been spoken yet. Ask me about any bus or metro route.', 'en-IN');
        }
        return;
      }
      if (cmd === 'SPEAK_SLOWLY') {
        setSpeechRate(0.7);
        const textToSpeak =
          lastSpokenText || 'Speech speed set to slow. Please ask your transit question.';
        await speakText(textToSpeak, targetLang, null, 0.7);
        return;
      }
      if (cmd === 'WHERE_AM_I') {
        const localBuses = localitySearchData.matchingLocalityRoutes.map((r) => r.routeNumber).join(', ');
        const locMsg = `You are currently at ${currentLocation.name}. Locality buses operating here: ${localBuses}. Nearest metro connection is ${currentLocation.metroStation}. ${currentLocation.note || ''}`;
        setStatusMessage(locMsg);
        await speakText(locMsg, 'en-IN');
        return;
      }
      if (cmd === 'WHATS_NEXT') {
        if (!journeyPlan || !journeyPlan.steps || journeyPlan.steps.length === 0) {
          const msg = 'No active journey yet. Tap the microphone and tell me where you want to go.';
          setStatusMessage(msg);
          await speakText(msg, 'en-IN');
          return;
        }
        const nextIdx = Math.min(activeStepIndex + 1, journeyPlan.steps.length - 1);
        setActiveStepIndex(nextIdx);
        const step = journeyPlan.steps[nextIdx];
        const msg = `Step ${step.stepNumber}: ${step.instruction}. ${step.landmarkDetail}`;
        setStatusMessage(msg);
        await speakText(msg, targetLang);
        return;
      }
      if (cmd === 'HELP_ME') {
        const helpMsg =
          'You can ask which bus to take from your locality, check if you are at the right bus stop, find metro platforms, lifts, or washrooms, or say repeat that, speak slowly, where am I, or what is next.';
        setStatusMessage(helpMsg);
        await speakText(helpMsg, 'en-IN');
      }
    },
    [
      detectedLanguage.code,
      stopSpeaking,
      lastSpokenText,
      speakText,
      localitySearchData,
      currentLocation,
      journeyPlan,
      activeStepIndex
    ]
  );

  const processPassengerInput = useCallback(
    async (utteranceText, preDetectedLang = null) => {
      const cleanUtterance = (utteranceText || '').trim();
      if (!cleanUtterance) return;

      setTranscript(cleanUtterance);
      setAssistantState('PROCESSING');
      setErrorMessage('');
      setStatusMessage('Understanding your request and language...');
      setSessionHistory((prev) => [...prev, { role: 'user', text: cleanUtterance }]);

      try {
        const analysis = await analyzePassengerUtterance({
          utterance: cleanUtterance,
          currentLocation,
          pendingConfirmation,
          activeJourney: journeyPlan
        });

        const langCode = analysis.detectedLang || preDetectedLang || 'en-IN';
        const langName = analysis.languageName || 'Auto-Detected';
        setDetectedLanguage({ code: langCode, name: langName });

        if (analysis.intentType === 'VOICE_COMMAND' && analysis.voiceCommand !== 'NONE') {
          await handleVoiceCommand(analysis.voiceCommand, langCode);
          return;
        }

        if (analysis.intentType === 'CONFIRM_YES' && pendingConfirmation) {
          playAudioCue('confirm');
          await executeConfirmedRequest(
            pendingConfirmation.normalizedIntent,
            pendingConfirmation.languageCode,
            pendingConfirmation.languageName
          );
          return;
        }

        if (analysis.intentType === 'CONFIRM_NO' && pendingConfirmation) {
          setPendingConfirmation(null);
          setAssistantState('IDLE');
          const retryPrompt =
            analysis.spokenConfirmation ||
            'Okay, please tap the microphone and repeat your destination or question.';
          setStatusMessage(retryPrompt);
          await speakText(retryPrompt, langCode);
          return;
        }

        const confirmationObj = {
          normalizedIntent: analysis.normalizedEnglishIntent || cleanUtterance,
          readback: analysis.spokenConfirmation,
          languageCode: langCode,
          languageName: langName
        };
        setPendingConfirmation(confirmationObj);
        setAssistantState('CONFIRMING');
        setStatusMessage(`Confirming your request in ${langName}... Say Yes or No.`);
        await speakText(analysis.spokenConfirmation, langCode);
      } catch (err) {
        playAudioCue('error');
        setAssistantState('ERROR');
        setErrorMessage(
          err?.message || 'Unable to process your speech right now. Please tap the microphone to retry.'
        );
      }
    },
    [
      currentLocation,
      pendingConfirmation,
      journeyPlan,
      handleVoiceCommand,
      executeConfirmedRequest,
      speakText
    ]
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  // --------------------------------------------------------------------------
  // Browser Geolocation Detection (with graceful fallback to Bengaluru hubs)
  // --------------------------------------------------------------------------
  const detectLiveGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('UNAVAILABLE');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setRawCoords({ lat: latitude, lng: longitude });
        setGpsStatus('LIVE_GPS');

        let nearest = BENGALURU_LOCATIONS[0];
        let minDist = Infinity;
        BENGALURU_LOCATIONS.forEach((loc) => {
          const d = Math.hypot(loc.lat - latitude, loc.lng - longitude);
          if (d < minDist) {
            minDist = d;
            nearest = loc;
          }
        });
        if (minDist < 0.25) {
          setSelectedLocationId(nearest.id);
        }
      },
      () => {
        setGpsStatus('SIMULATED_VERIFIED');
      },
      { timeout: 5000 }
    );
  }, []);

  useEffect(() => {
    detectLiveGPS();
  }, [detectLiveGPS]);

  // --------------------------------------------------------------------------
  // Smart Bus Stop Kiosk Mode: Auto-Reset Session for Passenger Privacy
  // --------------------------------------------------------------------------
  const resetPassengerSession = useCallback(
    (announce = true) => {
      stopSpeaking();
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch { }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch { }
      }
      setAssistantState('IDLE');
      setDetectedLanguage({ code: 'en-IN', name: 'Auto-Detect Ready' });
      setSpeechRate(1.0);
      setTranscript('');
      setTypedFallback('');
      setPendingConfirmation(null);
      setJourneyPlan(null);
      setActiveStepIndex(0);
      setSessionHistory([]);
      setErrorMessage('');
      setKioskCountdown(45);
      setStatusMessage('Ready for new passenger. Tap the microphone and speak in any language.');

      if (announce) {
        playAudioCue('confirm');
        speakText('Welcome to Namma Payana. Ready for your journey. Please speak in your language.', 'en-IN');
      }
    },
    [stopSpeaking, speakText]
  );

  useEffect(() => {
    if (!kioskMode) return;
    const hasActiveData =
      sessionHistory.length > 0 || pendingConfirmation !== null || journeyPlan !== null;
    if (!hasActiveData) {
      setKioskCountdown(45);
      return;
    }

    const timer = setInterval(() => {
      setKioskCountdown((prev) => {
        if (prev <= 1) {
          resetPassengerSession(false);
          return 45;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [kioskMode, sessionHistory.length, pendingConfirmation, journeyPlan, resetPassengerSession]);

  // --------------------------------------------------------------------------
  // True Language-Agnostic Voice Capture (MediaRecorder + Gemini Multimodal Audio)
  // --------------------------------------------------------------------------
  const stopAudioCapture = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch { }
    }
  }, []);

  const startListening = useCallback(async () => {
    stopSpeaking();
    setErrorMessage('');

    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
        mediaStreamRef.current = stream;

        const preferredMime =
          typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm')
              ? 'audio/webm'
              : typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/mp4')
                ? 'audio/mp4'
                : '';

        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];
        let interimPreviewText = '';

        const SpeechRecognition =
          typeof window !== 'undefined' &&
          (window.SpeechRecognition || window.webkitSpeechRecognition);
        if (SpeechRecognition) {
          try {
            const previewRec = new SpeechRecognition();
            recognitionRef.current = previewRec;
            previewRec.continuous = true;
            previewRec.interimResults = true;
            previewRec.onresult = (event) => {
              let liveText = '';
              for (let i = 0; i < event.results.length; i++) {
                liveText += event.results[i][0].transcript;
              }
              interimPreviewText = liveText;
              if (liveText.trim()) {
                setTranscript(liveText.trim());
              }
            };
            previewRec.onerror = () => { };
            previewRec.start();
          } catch { }
        }

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstart = () => {
          playAudioCue('start');
          setAssistantState('LISTENING');
          setTranscript('');
          setStatusMessage(
            'Listening in ANY language (Kannada, Telugu, Tamil, Hindi, Malayalam, English)... Tap mic again when done.'
          );

          silenceTimerRef.current = setTimeout(() => {
            stopAudioCapture();
          }, 9000);
        };

        recorder.onstop = async () => {
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          if (recognitionRef.current) {
            try {
              recognitionRef.current.abort();
            } catch { }
          }
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((t) => t.stop());
            mediaStreamRef.current = null;
          }

          const mimeUsed = recorder.mimeType || preferredMime || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeUsed });

          if (audioBlob.size < 600 && !interimPreviewText.trim()) {
            setAssistantState('IDLE');
            setStatusMessage('No speech captured. Tap the microphone and speak clearly.');
            return;
          }

          setAssistantState('PROCESSING');
          setStatusMessage('Identifying your language & transcribing speech...');

          try {
            const audioResult = await transcribeAndDetectLanguageFromAudio(
              audioBlob,
              mimeUsed.split(';')[0]
            );
            const finalTranscript = (audioResult?.transcript || interimPreviewText || '').trim();

            if (!finalTranscript) {
              setAssistantState('IDLE');
              setStatusMessage('Could not catch any words. Tap the microphone to speak again.');
              return;
            }

            setDetectedLanguage({
              code: audioResult.detectedLang || 'en-IN',
              name: audioResult.languageName || 'Auto-Detected'
            });
            await processPassengerInput(finalTranscript, audioResult.detectedLang || null);
          } catch {
            if (interimPreviewText.trim()) {
              await processPassengerInput(interimPreviewText.trim());
            } else {
              playAudioCue('error');
              setAssistantState('ERROR');
              setErrorMessage('Could not transcribe audio. Please speak closer to the mic or use Demo Scenarios.');
            }
          }
        };

        recorder.start(250);
        return;
      } catch (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          playAudioCue('error');
          setAssistantState('ERROR');
          setErrorMessage('Microphone permission denied. Please allow mic access or use the Demo Scenarios below.');
          return;
        }
      }
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      setMicSupported(false);
      setAssistantState('ERROR');
      setErrorMessage(
        'Live browser microphone is unavailable in this preview frame. Use the Live Demo Scenarios or Voice Input Simulator below!'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;
      let finalCaptured = '';

      recognition.onstart = () => {
        playAudioCue('start');
        setAssistantState('LISTENING');
        setTranscript('');
        setStatusMessage('Listening... Speak naturally in your preferred language.');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalCaptured += piece;
          } else {
            interim += piece;
          }
        }
        setTranscript(finalCaptured || interim);
      };

      recognition.onerror = (event) => {
        playAudioCue('error');
        setAssistantState('ERROR');
        setErrorMessage(`Speech capture interrupted (${event.error}). You can retry or use Demo Scenarios.`);
      };

      recognition.onend = () => {
        if (finalCaptured.trim()) {
          processPassengerInput(finalCaptured.trim());
        } else {
          setAssistantState((prev) => (prev === 'LISTENING' ? 'IDLE' : prev));
        }
      };

      recognition.start();
    } catch {
      setAssistantState('ERROR');
      setErrorMessage('Unable to start microphone. Please use the Demo Scenarios or Voice Simulator below.');
    }
  }, [stopSpeaking, stopAudioCapture, processPassengerInput]);

  const handleMicOrbPress = () => {
    unlockAudioPlayback();
    if (assistantState === 'LISTENING') {
      stopAudioCapture();
      setStatusMessage('Processing your voice...');
    } else if (assistantState === 'SPEAKING' || isAudioPlaying) {
      stopSpeaking();
      startListening();
    } else {
      startListening();
    }
  };

  const triggerDemoScenario = (scenario) => {
    unlockAudioPlayback();
    stopSpeaking();
    setSelectedLocationId(scenario.locationId);
    setDetectedLanguage({ code: scenario.languageCode, name: scenario.languageName });
    setPendingConfirmation(null);
    setJourneyPlan(null);
    setActiveStepIndex(0);
    setTimeout(() => {
      processPassengerInput(scenario.sampleUtterance, scenario.languageCode);
    }, 100);
  };

  // --------------------------------------------------------------------------
  // Accessible Multilingual Font Stack & Theme Tokens
  // --------------------------------------------------------------------------
  const multilingualFontStack = {
    fontFamily:
      "'Plus Jakarta Sans', 'Noto Sans Kannada', 'Noto Sans Telugu', 'Noto Sans Tamil', 'Noto Sans Devanagari', 'Noto Sans Malayalam', system-ui, -apple-system, sans-serif",
    letterSpacing: largeText ? '0.015em' : 'normal',
    lineHeight: largeText ? '1.65' : '1.5'
  };

  const rootTheme = highContrast
    ? 'bg-black text-yellow-300'
    : 'bg-[#081226] text-[#F8FAFC]';

  const cardTheme = highContrast
    ? 'bg-neutral-950 border-2 border-yellow-400 text-yellow-200'
    : 'bg-[#0F213E]/95 border border-[#38BDF8]/20 text-[#F8FAFC] backdrop-blur-md';

  const stateBadgeConfig = {
    IDLE: { label: 'READY TO LISTEN', color: 'bg-[#0D9488]/25 text-[#5EEAD4] border-[#0D9488]' },
    LISTENING: { label: 'LISTENING TO YOU...', color: 'bg-rose-500/25 text-rose-300 border-rose-400 animate-pulse' },
    PROCESSING: { label: 'UNDERSTANDING...', color: 'bg-amber-500/25 text-amber-300 border-amber-400' },
    CONFIRMING: { label: 'AWAITING YES / NO', color: 'bg-sky-500/25 text-sky-200 border-sky-400' },
    SPEAKING: { label: 'SPEAKING GUIDANCE', color: 'bg-emerald-500/25 text-emerald-200 border-emerald-400' },
    ERROR: { label: 'ATTENTION NEEDED', color: 'bg-red-500/25 text-red-200 border-red-400' }
  }[assistantState];

  return (
    <div
      style={multilingualFontStack}
      className={`min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${rootTheme} ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
        }`}
    >
      {/* ===================================================================== */}
      {/* TOP ACCESSIBLE HEADER & SMART BUS STOP KIOSK BAR                      */}
      {/* ===================================================================== */}
      <header
        className={`sticky top-0 z-30 border-b px-4 sm:px-6 py-3 ${highContrast
            ? 'bg-black border-yellow-400'
            : 'bg-[#0B192C]/95 border-[#38BDF8]/20 backdrop-blur-md'
          }`}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg ${highContrast
                  ? 'bg-yellow-400 text-black'
                  : 'bg-gradient-to-br from-[#0D9488] to-[#38BDF8] text-[#0B192C]'
                }`}
            >
              <Navigation className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">NAMMA PAYANA</h1>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${highContrast
                      ? 'bg-yellow-400 text-black'
                      : 'bg-[#0D9488]/30 text-[#5EEAD4] border border-[#0D9488]/50'
                    }`}
                >
                  Voice-First AI
                </span>
              </div>
              <p className={`text-xs sm:text-sm ${highContrast ? 'text-yellow-300' : 'text-[#E0F2FE]/80'}`}>
                Your Voice. Your Language. Your Journey.
              </p>
            </div>
          </div>

          {/* Right Controls: Large Font Toggle, High Contrast, Kiosk Mode, Reset Passenger */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              aria-pressed={largeText}
              title="Increase font legibility and spacing for regional scripts"
              className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border transition cursor-pointer ${largeText
                  ? highContrast
                    ? 'bg-yellow-400 text-black border-yellow-400'
                    : 'bg-[#38BDF8] text-[#081226] border-[#38BDF8]'
                  : 'bg-white/5 hover:bg-white/10 text-[#E0F2FE] border-white/15'
                }`}
            >
              <Type className="w-4 h-4" />
              <span>{largeText ? 'Standard Font' : 'Large Script'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border transition cursor-pointer ${highContrast
                  ? 'bg-yellow-400 text-black border-yellow-400'
                  : 'bg-white/5 hover:bg-white/10 text-[#E0F2FE] border-white/15'
                }`}
            >
              <Eye className="w-4 h-4" />
              <span>{highContrast ? 'Standard Theme' : 'High Contrast'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setKioskMode((v) => !v);
                setKioskCountdown(45);
              }}
              aria-pressed={kioskMode}
              className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border transition cursor-pointer ${kioskMode
                  ? highContrast
                    ? 'bg-yellow-400 text-black border-yellow-400'
                    : 'bg-[#0D9488] text-white border-[#5EEAD4]'
                  : 'bg-white/5 hover:bg-white/10 text-[#E0F2FE] border-white/15'
                }`}
            >
              <Users className="w-4 h-4" />
              <span>Smart Bus Stop Kiosk</span>
            </button>

            <button
              type="button"
              onClick={() => resetPassengerSession(true)}
              className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border transition cursor-pointer ${highContrast
                  ? 'border-yellow-400 text-yellow-300 hover:bg-yellow-400/20'
                  : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border-rose-400/30'
                }`}
              title="Clear session for next passenger"
            >
              <RefreshCw className="w-4 h-4" />
              <span>New Passenger</span>
            </button>
          </div>
        </div>

        {/* Smart Bus Stop Kiosk Banner when active */}
        {kioskMode && (
          <div
            className={`max-w-6xl mx-auto mt-2.5 px-3.5 py-2 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${highContrast
                ? 'bg-yellow-400 text-black font-bold'
                : 'bg-[#0D9488]/25 border border-[#5EEAD4]/40 text-[#E0F2FE]'
              }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                <strong>Public Kiosk Privacy Active:</strong> Independent passenger session. Auto-wipes after{' '}
                <strong>{kioskCountdown}s</strong> of inactivity.
              </span>
            </div>
            <button
              type="button"
              onClick={() => resetPassengerSession(true)}
              className="underline font-bold cursor-pointer"
            >
              Wipe & Start Fresh Now
            </button>
          </div>
        )}
      </header>

      {/* ===================================================================== */}
      {/* MAIN RESPONSIVE WORKSPACE                                             */}
      {/* ===================================================================== */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* LIVE DEMO SCENARIOS DRAWER */}
        <section className={`rounded-2xl border overflow-hidden ${cardTheme}`}>
          <button
            type="button"
            onClick={() => setDemoDrawerOpen((o) => !o)}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-white/5 transition"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className={`w-5 h-5 ${highContrast ? 'text-yellow-400' : 'text-[#38BDF8]'}`} />
              <div>
                <h2 className="font-bold text-sm sm:text-base">
                  Interactive Multilingual Scenarios (Tap to Test Live Voice-to-AI Flow)
                </h2>
                <p className="text-xs opacity-75">
                  Demonstrates automatic language detection, spoken confirmation readback, and dynamic locality route filtering
                </p>
              </div>
            </div>
            {demoDrawerOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>

          {demoDrawerOpen && (
            <div className="px-4 sm:px-5 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => triggerDemoScenario(sc)}
                  className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between gap-2.5 cursor-pointer ${highContrast
                      ? 'bg-black border-yellow-400 hover:bg-yellow-400/20'
                      : 'bg-[#0B192C]/80 hover:bg-[#0D9488]/20 border-[#38BDF8]/25 hover:border-[#38BDF8]'
                    }`}
                >
                  <div>
                    <span
                      className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md mb-1.5 ${highContrast
                          ? 'bg-yellow-400 text-black'
                          : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                        }`}
                    >
                      {sc.badge}
                    </span>
                    <h3 className="font-bold text-sm leading-snug">{sc.title}</h3>
                    <p className="text-xs opacity-75 mt-1">{sc.subtitle}</p>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#5EEAD4]">
                    <span>Run Voice Demo</span>
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* PRIMARY TWO-COLUMN VOICE COMPANION & LIVE JOURNEY LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================================================================= */}
          {/* LEFT COLUMN (5 COLS): VOICE-FIRST ORB, CONFIRMATION & CONTROLS    */}
          {/* ================================================================= */}
          <section
            className={`lg:col-span-5 rounded-3xl p-5 sm:p-6 border flex flex-col items-center text-center relative ${cardTheme}`}
            aria-label="Voice Assistant Primary Control Center"
          >
            {/* State & Auto-Detected Language Header */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3">
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full border ${highContrast ? 'border-yellow-400 text-yellow-300' : stateBadgeConfig.color
                  }`}
              >
                {stateBadgeConfig.label}
              </span>

              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${highContrast
                    ? 'bg-yellow-400 text-black'
                    : 'bg-[#081226] text-[#E0F2FE] border border-white/15'
                  }`}
                title="Language is detected automatically from your speech"
              >
                Language: <strong>{detectedLanguage.name}</strong>
              </span>
            </div>

            {/* LIVE VOICE AUDIO PLAYBACK BANNER & ENGINE STATUS BADGE */}
            <div
              className={`w-full px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs mb-1 ${isAudioPlaying || isSynthesizingVoice
                  ? highContrast
                    ? 'bg-yellow-400 text-black border-white font-bold'
                    : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : highContrast
                    ? 'bg-black border-yellow-400/50 text-yellow-300'
                    : 'bg-[#081226]/80 border-white/10 text-[#E0F2FE]/80'
                }`}
            >
              <div className="flex items-center gap-2">
                {isAudioPlaying ? (
                  <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
                    <span className="w-1 h-2 bg-current animate-bounce" />
                    <span className="w-1 h-3.5 bg-current animate-pulse" />
                    <span className="w-1 h-2.5 bg-current animate-bounce" />
                  </span>
                ) : isSynthesizingVoice ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#5EEAD4]" />
                )}
                <span className="font-semibold">
                  {isSynthesizingVoice
                    ? `Generating ${detectedLanguage.name} Voice...`
                    : isAudioPlaying
                      ? `Speaking in ${detectedLanguage.name}...`
                      : `Voice Ready (${activeVoiceEngine})`}
                </span>
              </div>

              {isAudioPlaying && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="px-2 py-0.5 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-100 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              )}
            </div>

            {/* PROMINENT ANIMATED MICROPHONE ORB WITH DYNAMIC SVG SOUNDWAVES */}
            <div className="relative my-4 flex items-center justify-center w-56 h-56">
              <svg
                viewBox="0 0 220 220"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r="88"
                  fill="none"
                  stroke={highContrast ? '#FACC15' : '#38BDF8'}
                  strokeWidth="2"
                  strokeOpacity={assistantState === 'LISTENING' || assistantState === 'SPEAKING' ? '0.55' : '0.15'}
                  strokeDasharray="6 6"
                >
                  {(assistantState === 'LISTENING' || assistantState === 'SPEAKING') && (
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 110 110"
                      to="360 110 110"
                      dur="12s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke={highContrast ? '#FACC15' : '#0D9488'}
                  strokeWidth="2"
                  strokeOpacity={assistantState === 'LISTENING' ? '0.65' : '0.12'}
                >
                  {assistantState === 'LISTENING' && (
                    <animate attributeName="r" values="76;106;76" dur="1.6s" repeatCount="indefinite" />
                  )}
                </circle>
              </svg>

              <button
                type="button"
                onClick={handleMicOrbPress}
                aria-label={
                  assistantState === 'LISTENING'
                    ? 'Stop listening'
                    : assistantState === 'SPEAKING'
                      ? 'Interrupt assistant and speak'
                      : 'Tap to speak in your language'
                }
                className={`relative z-10 w-36 h-36 rounded-full flex flex-col items-center justify-center shadow-2xl transition-transform active:scale-95 cursor-pointer border-4 ${highContrast
                    ? 'bg-yellow-400 text-black border-white'
                    : assistantState === 'LISTENING'
                      ? 'bg-gradient-to-br from-rose-500 to-amber-500 text-white border-white shadow-rose-500/40'
                      : assistantState === 'SPEAKING'
                        ? 'bg-gradient-to-br from-[#0D9488] to-emerald-500 text-white border-[#E0F2FE] shadow-emerald-500/40'
                        : 'bg-gradient-to-br from-[#0D9488] via-[#0F766E] to-[#0B192C] text-white border-[#38BDF8] shadow-[#0D9488]/40 hover:scale-105'
                  }`}
              >
                {assistantState === 'LISTENING' ? (
                  <>
                    <Mic className="w-12 h-12 animate-bounce" />
                    <span className="text-xs font-extrabold uppercase tracking-wider mt-1">Listening</span>
                  </>
                ) : assistantState === 'SPEAKING' ? (
                  <>
                    <Volume2 className="w-12 h-12 animate-pulse" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider mt-1">Tap to Interrupt</span>
                  </>
                ) : assistantState === 'PROCESSING' ? (
                  <>
                    <RefreshCw className="w-11 h-11 animate-spin" />
                    <span className="text-xs font-extrabold uppercase tracking-wider mt-1">Thinking</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-12 h-12" />
                    <span className="text-xs font-extrabold uppercase tracking-wider mt-1.5">Tap to Speak</span>
                  </>
                )}
              </button>
            </div>

            {/* ARIA Live Status & Live Speech Transcript */}
            <div
              role="status"
              aria-live="polite"
              className="w-full space-y-2.5 min-h-[84px] flex flex-col justify-center"
            >
              <p className="text-sm sm:text-base font-medium leading-relaxed">{statusMessage}</p>

              {transcript && (
                <div
                  className={`p-3.5 rounded-xl ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'} font-medium border ${highContrast
                      ? 'bg-black border-yellow-400 text-yellow-200'
                      : 'bg-[#0B192C]/90 border-white/10 text-[#E0F2FE]'
                    }`}
                >
                  “{transcript}”
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-xl text-xs sm:text-sm bg-red-500/20 border border-red-400/50 text-red-200 flex items-start gap-2 text-left">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* VOICE / TOUCH CONFIRMATION CARD */}
            {pendingConfirmation && (
              <div
                className={`w-full mt-4 p-4 rounded-2xl border-2 text-left space-y-3 ${highContrast
                    ? 'bg-black border-yellow-400 text-yellow-200'
                    : 'bg-[#0B192C] border-[#38BDF8] text-[#FAF9F6] shadow-lg'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#38BDF8]">
                    Please Confirm Your Request ({pendingConfirmation.languageName})
                  </span>
                </div>
                <p className={`${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'} font-semibold leading-relaxed`}>
                  “{pendingConfirmation.readback}”
                </p>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      executeConfirmedRequest(
                        pendingConfirmation.normalizedIntent,
                        pendingConfirmation.languageCode,
                        pendingConfirmation.languageName
                      )
                    }
                    className={`py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${highContrast
                        ? 'bg-yellow-400 text-black'
                        : 'bg-[#0D9488] hover:bg-[#0F766E] text-white shadow-md'
                      }`}
                  >
                    <Check className="w-5 h-5" />
                    <span>Yes, Correct</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => processPassengerInput('No, that is not right', pendingConfirmation.languageCode)}
                    className={`py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border cursor-pointer transition ${highContrast
                        ? 'border-yellow-400 text-yellow-300'
                        : 'bg-white/10 hover:bg-white/15 text-white border-white/20'
                      }`}
                  >
                    <X className="w-5 h-5" />
                    <span>No, Repeat</span>
                  </button>
                </div>
              </div>
            )}

            {/* ACCESSIBILITY AUDIO CONTROLS */}
            <div className="w-full mt-5 pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    if (lastSpokenText) speakText(lastSpokenText, detectedLanguage.code);
                  }}
                  disabled={!lastSpokenText}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer disabled:opacity-40 ${highContrast
                      ? 'border-yellow-400 text-yellow-300'
                      : 'bg-[#081226] hover:bg-white/10 border-[#38BDF8]/30 text-[#E0F2FE]'
                    }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay Voice ({detectedLanguage.name})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    if (!isMuted) stopSpeaking();
                    setIsMuted((m) => !m);
                  }}
                  aria-label={isMuted ? 'Unmute voice output' : 'Mute voice output'}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${highContrast
                      ? 'border-yellow-400 text-yellow-300'
                      : 'bg-[#081226] hover:bg-white/10 border-white/15 text-[#E0F2FE]'
                    }`}
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#5EEAD4]" />}
                  <span>{isMuted ? 'Muted' : 'Voice On'}</span>
                </button>
              </div>

              {/* Speech Speed Selector */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold opacity-80 flex items-center gap-1">
                  <Sliders className="w-3.5 h-3.5" /> Speech Speed:
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '0.7x Slow', val: 0.7 },
                    { label: '1.0x Normal', val: 1.0 },
                    { label: '1.25x Fast', val: 1.25 }
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setSpeechRate(opt.val)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${speechRate === opt.val
                          ? highContrast
                            ? 'bg-yellow-400 text-black'
                            : 'bg-[#0D9488] text-white'
                          : 'bg-white/5 hover:bg-white/10 opacity-80'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hands-Free Voice Commands Quick Triggers */}
              <div className="pt-1 text-left">
                <button
                  type="button"
                  onClick={() => setCommandsHelpOpen((v) => !v)}
                  className="text-xs font-semibold text-[#38BDF8] flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Hands-Free Voice Commands ({commandsHelpOpen ? 'Hide' : 'Show'})</span>
                </button>
                {commandsHelpOpen && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      { label: '“Repeat that”', cmd: 'REPEAT' },
                      { label: '“Speak slowly”', cmd: 'SPEAK_SLOWLY' },
                      { label: '“Where am I?”', cmd: 'WHERE_AM_I' },
                      { label: '“What’s next?”', cmd: 'WHATS_NEXT' },
                      { label: '“Help me”', cmd: 'HELP_ME' }
                    ].map((item) => (
                      <button
                        key={item.cmd}
                        type="button"
                        onClick={() => handleVoiceCommand(item.cmd, detectedLanguage.code)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-medium cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Accessible Fallback Utterance Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typedFallback.trim()) {
                  processPassengerInput(typedFallback);
                  setTypedFallback('');
                }
              }}
              className="w-full mt-4 pt-3 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={typedFallback}
                onChange={(e) => setTypedFallback(e.target.value)}
                placeholder={
                  micSupported
                    ? 'Optional fallback: type in any language...'
                    : 'Mic unavailable — enter speech text here...'
                }
                aria-label="Simulate voice utterance text"
                className={`flex-1 px-3 py-2.5 rounded-xl text-xs sm:text-sm border focus:outline-none ${highContrast
                    ? 'bg-black border-yellow-400 text-yellow-200 placeholder-yellow-500'
                    : 'bg-[#0B192C] border-white/15 text-[#FAF9F6] placeholder-white/40 focus:border-[#38BDF8]'
                  }`}
              />
              <button
                type="submit"
                aria-label="Send utterance"
                className={`p-2.5 rounded-xl font-bold cursor-pointer ${highContrast ? 'bg-yellow-400 text-black' : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                  }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </section>

          {/* ================================================================= */}
          {/* RIGHT COLUMN (7 COLS): GPS CONTEXT, LOCALITY FILTER & GUIDANCE    */}
          {/* ================================================================= */}
          <div className="lg:col-span-7 space-y-5">
            {/* CURRENT GPS, VERIFIED STOP & LOCALITY FILTER STATUS BAR */}
            <section className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${cardTheme}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className={`w-5 h-5 ${highContrast ? 'text-yellow-400' : 'text-[#38BDF8]'}`} />
                  <h2 className="font-bold text-sm sm:text-base">Current Location & Locality Route Filter</h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${highContrast
                        ? 'bg-yellow-400 text-black'
                        : 'bg-[#0D9488]/25 text-[#5EEAD4] border border-[#0D9488]/40'
                      }`}
                  >
                    <Filter className="w-3 h-3" />
                    <span>
                      Locality Filter: {localitySearchData.matchingLocalityRoutes.length} of{' '}
                      {localitySearchData.totalCityRoutesScanned} City Routes
                    </span>
                  </span>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${gpsStatus === 'LIVE_GPS'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                      }`}
                  >
                    {gpsStatus === 'LIVE_GPS'
                      ? `Live GPS (${rawCoords?.lat.toFixed(3)}, ${rawCoords?.lng.toFixed(3)})`
                      : 'Verified Stop'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-8">
                  <label htmlFor="gps-location-select" className="block text-xs opacity-75 mb-1">
                    Active Boarding Location / Locality (Switch to test dynamic locality bus filtering):
                  </label>
                  <select
                    id="gps-location-select"
                    value={selectedLocationId}
                    onChange={(e) => setSelectedLocationId(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer ${highContrast
                        ? 'bg-black border-yellow-400 text-yellow-200'
                        : 'bg-[#0B192C] border-[#38BDF8]/30 text-[#FAF9F6]'
                      }`}
                  >
                    {BENGALURU_LOCATIONS.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4 flex sm:justify-end">
                  <button
                    type="button"
                    onClick={detectLiveGPS}
                    className={`w-full sm:w-auto px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${highContrast
                        ? 'border-yellow-400 text-yellow-300'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-[#E0F2FE]'
                      }`}
                  >
                    <Compass className="w-4 h-4 text-[#0D9488]" />
                    <span>Refresh GPS</span>
                  </button>
                </div>
              </div>

              {/* Active Locality Buses Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold opacity-75">
                  Buses operating in {currentLocation.canonicalStop}:
                </span>
                {localitySearchData.matchingLocalityRoutes.map((r) => (
                  <span
                    key={r.routeNumber}
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${highContrast
                        ? 'bg-yellow-400 text-black'
                        : 'bg-[#081226] text-[#38BDF8] border border-[#38BDF8]/25'
                      }`}
                  >
                    {r.routeNumber}
                  </span>
                ))}
              </div>

              {/* Wrong Stop Warning if passenger is on opposite bay */}
              {currentLocation.type === 'BUS_STOP_WRONG_SIDE' && (
                <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-300 mt-0.5" />
                  <div>
                    <strong className="block">Stop Direction Notice:</strong>
                    <span>{currentLocation.note}</span>
                  </div>
                </div>
              )}
            </section>

            {/* SCHEMATIC TRANSIT & STATION RADAR */}
            <TransitSchematicRadar
              currentLocation={currentLocation}
              journeyPlan={journeyPlan}
              activeStepIndex={activeStepIndex}
              highContrast={highContrast}
              largeText={largeText}
            />

            {/* SPOKEN & VISUAL JOURNEY GUIDANCE CARDS */}
            {journeyPlan ? (
              <section className={`rounded-2xl p-4 sm:p-5 border space-y-4 ${cardTheme}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
                      Locality-Filtered Guidance • {detectedLanguage.name}
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
                      {journeyPlan.summaryHeadline}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleVoiceCommand('WHATS_NEXT', detectedLanguage.code)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${highContrast
                        ? 'bg-yellow-400 text-black'
                        : 'bg-[#0D9488] hover:bg-[#0F766E] text-white'
                      }`}
                  >
                    <span>Next Step (“What’s next?”)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Wrong Stop Alert Banner from AI */}
                {journeyPlan.wrongStopAlert && (
                  <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-sm flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                    <p className="font-medium">{journeyPlan.wrongStopAlert}</p>
                  </div>
                )}

                {/* Spoken Guidance Transcript Box */}
                <div
                  className={`p-4 rounded-xl border ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                    } leading-relaxed ${highContrast
                      ? 'bg-black border-yellow-400 text-yellow-200'
                      : 'bg-[#081226] border-white/10 text-[#F8FAFC]'
                    }`}
                >
                  {journeyPlan.displayGuidance || journeyPlan.spokenGuidance}
                </div>

                {/* THREE STRUCTURED WAYS TO TRAVEL */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                    Compare 3 Ways from {currentLocation.canonicalStop} (Tap any card to hear aloud)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {/* WAY 1: DIRECT VIA BUS */}
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          journeyPlan.directBusOption?.isAvailable
                            ? `Option 1, Direct Bus ${journeyPlan.directBusOption.busNumbers}. Board at ${journeyPlan.directBusOption.boardingPoint}. Route goes via ${journeyPlan.directBusOption.routeCorridor}. ${journeyPlan.directBusOption.estimatedTime}.`
                            : `Option 1, Direct Bus is Not Available from ${currentLocation.canonicalStop}. ${journeyPlan.directBusOption?.statusNote || ''}`,
                          detectedLanguage.code
                        )
                      }
                      className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-2 cursor-pointer ${journeyPlan.recommendedMode === 'DIRECT_BUS'
                          ? highContrast
                            ? 'bg-yellow-400 text-black border-white font-bold'
                            : 'bg-gradient-to-br from-[#0D9488]/25 to-[#0B192C] border-[#5EEAD4] shadow-md'
                          : highContrast
                            ? 'bg-black border-yellow-400'
                            : 'bg-[#0B192C]/90 hover:bg-[#0B192C] border-white/15'
                        }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5EEAD4] flex items-center gap-1">
                            <Bus className="w-3.5 h-3.5" />
                            1. Direct Bus
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 font-bold">
                            {journeyPlan.recommendedMode === 'DIRECT_BUS'
                              ? 'Best Choice'
                              : journeyPlan.directBusOption?.statusNote}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-base">
                          {journeyPlan.directBusOption?.busNumbers || 'Not Available'}
                        </h3>
                        <p className="text-xs opacity-85 leading-snug">
                          <strong>Via:</strong> {journeyPlan.directBusOption?.routeCorridor}
                        </p>
                        <p className="text-xs opacity-80">
                          <strong>Board:</strong> {journeyPlan.directBusOption?.boardingPoint}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#38BDF8]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {journeyPlan.directBusOption?.estimatedTime}
                        </span>
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </button>

                    {/* WAY 2: CHANGING BUSES */}
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          journeyPlan.changingBusesOption?.isAvailable !== false
                            ? `Option 2, Changing Buses. First take ${journeyPlan.changingBusesOption?.firstBus}. Change at ${journeyPlan.changingBusesOption?.transferPoint}, then board ${journeyPlan.changingBusesOption?.secondBus}. ${journeyPlan.changingBusesOption?.timeAdvantageNote}. ${journeyPlan.changingBusesOption?.estimatedTime}.`
                            : `Option 2, Changing Buses is Not Available. ${journeyPlan.changingBusesOption?.timeAdvantageNote || ''}`,
                          detectedLanguage.code
                        )
                      }
                      className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-2 cursor-pointer ${journeyPlan.recommendedMode === 'CHANGING_BUSES' ||
                          journeyPlan.changingBusesOption?.isRecommended
                          ? highContrast
                            ? 'bg-yellow-400 text-black border-white font-bold'
                            : 'bg-gradient-to-br from-amber-500/20 to-[#0B192C] border-amber-400/60 shadow-md'
                          : highContrast
                            ? 'bg-black border-yellow-400'
                            : 'bg-[#0B192C]/90 hover:bg-[#0B192C] border-white/15'
                        }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                            <RefreshCw className="w-3.5 h-3.5" />
                            2. Changing Buses
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/25 text-amber-200 font-bold">
                            {journeyPlan.changingBusesOption?.isAvailable === false
                              ? 'Not Available'
                              : journeyPlan.changingBusesOption?.isRecommended
                                ? 'Saves Time'
                                : '2-Bus Transfer'}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm leading-snug">
                          {journeyPlan.changingBusesOption?.isAvailable === false
                            ? 'Not Available'
                            : `${journeyPlan.changingBusesOption?.firstBus} → ${journeyPlan.changingBusesOption?.secondBus}`}
                        </h3>
                        <p className="text-xs opacity-85">
                          <strong>Change at:</strong> {journeyPlan.changingBusesOption?.transferPoint}
                        </p>
                        <p className="text-xs opacity-80 leading-snug">
                          {journeyPlan.changingBusesOption?.timeAdvantageNote}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-amber-300">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {journeyPlan.changingBusesOption?.estimatedTime}
                        </span>
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </button>

                    {/* WAY 3: USING NAMMA METRO */}
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          journeyPlan.metroOption?.isAvailable !== false
                            ? `Option 3, Using Namma Metro. ${journeyPlan.metroOption?.lineAndPlatform}. ${journeyPlan.metroOption?.feederConnection}. ${journeyPlan.metroOption?.advantageNote}. ${journeyPlan.metroOption?.estimatedTime}.`
                            : `Option 3, Using Namma Metro is Not Available for this destination. ${journeyPlan.metroOption?.advantageNote || ''}`,
                          detectedLanguage.code
                        )
                      }
                      className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-2 cursor-pointer ${journeyPlan.recommendedMode === 'METRO'
                          ? highContrast
                            ? 'bg-yellow-400 text-black border-white font-bold'
                            : 'bg-gradient-to-br from-purple-500/25 to-[#0B192C] border-purple-400 shadow-md'
                          : highContrast
                            ? 'bg-black border-yellow-400'
                            : 'bg-[#0B192C]/90 hover:bg-[#0B192C] border-white/15'
                        }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                            <Train className="w-3.5 h-3.5" />
                            3. Using Metro
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/25 text-purple-200 font-bold">
                            {journeyPlan.metroOption?.isAvailable === false
                              ? 'Not Available'
                              : journeyPlan.recommendedMode === 'METRO'
                                ? 'Fastest Option'
                                : 'Traffic-Free'}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm leading-snug">
                          {journeyPlan.metroOption?.isAvailable === false
                            ? 'Metro Not Available'
                            : journeyPlan.metroOption?.lineAndPlatform}
                        </h3>
                        <p className="text-xs opacity-85">
                          <strong>Access:</strong> {journeyPlan.metroOption?.feederConnection}
                        </p>
                        <p className="text-xs opacity-80 leading-snug">
                          {journeyPlan.metroOption?.advantageNote}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-purple-300">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {journeyPlan.metroOption?.estimatedTime}
                        </span>
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Step-by-Step Interactive Navigation Cards */}
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">
                    Step-by-Step Spoken Checklist (Tap any step to hear aloud)
                  </h4>
                  {journeyPlan.steps.map((step, idx) => {
                    const isSelected = idx === activeStepIndex;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => {
                          setActiveStepIndex(idx);
                          speakText(step.instruction, detectedLanguage.code);
                        }}
                        className={`w-full p-3.5 rounded-xl border text-left transition flex items-start justify-between gap-3 cursor-pointer ${isSelected
                            ? highContrast
                              ? 'bg-yellow-400 text-black border-white font-bold'
                              : 'bg-[#0D9488]/25 border-[#5EEAD4] text-[#FAF9F6]'
                            : highContrast
                              ? 'bg-black border-yellow-400/50 text-yellow-200'
                              : 'bg-[#0B192C]/70 hover:bg-[#0B192C] border-white/10'
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${isSelected
                                ? highContrast
                                  ? 'bg-black text-yellow-400'
                                  : 'bg-[#0D9488] text-white'
                                : 'bg-white/10'
                              }`}
                          >
                            {step.stepNumber}
                          </span>
                          <div>
                            <p className={`${largeText ? 'text-base' : 'text-sm'} font-semibold leading-snug`}>
                              {step.instruction}
                            </p>
                            <p className="text-xs opacity-75 mt-1">
                              {step.landmarkDetail} • <span className="underline">{step.estimateTag}</span>
                            </p>
                          </div>
                        </div>
                        <Volume2 className="w-4 h-4 shrink-0 opacity-70 mt-1" />
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : (
              /* Verified Nearby Transit & Locality Routes Overview Card when Idle */
              <section className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${cardTheme}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#38BDF8]" />
                    <span>Verified Locality Buses & Boarding Info ({currentLocation.canonicalStop})</span>
                  </h3>
                  <span className="text-[11px] opacity-70">No fabricated live arrivals</span>
                </div>

                {/* Dynamically Filtered Locality Routes Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {localitySearchData.matchingLocalityRoutes.map((route) => (
                    <div
                      key={route.routeNumber}
                      className={`p-3 rounded-xl border text-xs sm:text-sm ${highContrast
                          ? 'bg-black border-yellow-400'
                          : 'bg-[#0B192C]/80 border-white/10'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#5EEAD4] flex items-center gap-1.5">
                          <Bus className="w-4 h-4 shrink-0" />
                          <span>BMTC {route.routeNumber}</span>
                        </span>
                        <span className="text-[11px] opacity-75">{route.frequencyEstimate}</span>
                      </div>
                      <p className="opacity-85 mt-1 text-xs leading-snug">
                        <strong>Corridor:</strong> {route.stops.join(' → ')}
                      </p>
                      {route.boardingGuide[currentLocation.canonicalStop] && (
                        <p className="opacity-80 mt-1 text-xs text-[#38BDF8]">
                          <strong>Board:</strong> {route.boardingGuide[currentLocation.canonicalStop]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div
                  className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center gap-2.5 ${highContrast ? 'bg-black border-yellow-400' : 'bg-[#0B192C]/80 border-white/10'
                    }`}
                >
                  <Train className="w-4 h-4 text-[#C084FC] shrink-0" />
                  <span>
                    <strong>Nearest Metro Connection:</strong> {currentLocation.metroStation}
                  </span>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}