import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  Volume2,
  VolumeX,
  RotateCcw,
  MapPin,
  Bus,
  Train,
  CheckCircle2,
  Compass,
  RefreshCw,
  Type,
  Sparkles,
  Navigation,
  AlertCircle,
  ShieldCheck
} from "lucide-react";

const LANG_LOCALES = {
  Kannada: "kn-IN",
  Telugu: "te-IN",
  Tamil: "ta-IN",
  Hindi: "hi-IN",
  Malayalam: "ml-IN",
  English: "en-IN"
};

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// Local offline fallback solver using public/data/bengaluru_transit.json
function computeFallbackPlan(transitData, originStopName, destQuery) {
  if (!transitData?.stops || !transitData?.routes) return null;

  const q = destQuery.toLowerCase().trim();
  const destStop = transitData.stops.find(
    (s) =>
      s.canonicalStop.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      q.includes(s.canonicalStop.toLowerCase())
  );

  if (!destStop) return null;

  const originStop =
    transitData.stops.find(
      (s) =>
        originStopName.toLowerCase().includes(s.canonicalStop.toLowerCase()) ||
        s.canonicalStop.toLowerCase().includes(originStopName.toLowerCase())
    ) || transitData.stops[0];

  const origCanonical = originStop.canonicalStop;
  const destCanonical = destStop.canonicalStop;

  // 1. Direct Bus check
  const directMatches = transitData.routes.filter(
    (r) => r.stops.includes(origCanonical) && r.stops.includes(destCanonical)
  );

  let directBus = null;
  if (directMatches.length > 0) {
    const r = directMatches[0];
    const stopCount = Math.abs(r.stops.indexOf(destCanonical) - r.stops.indexOf(origCanonical));
    directBus = {
      durationMins: Math.max(12, stopCount * (r.avgMinsPerStop || 7)),
      route: directMatches.map((m) => m.routeNumber).join(" / "),
      from: originStop.defaultBay || origCanonical,
      to: destCanonical
    };
  }

  // 2. Two-stage Transfer check
  let transferBus = null;
  if (!directBus) {
    const firstLegRoutes = transitData.routes.filter((r) => r.stops.includes(origCanonical));
    const secondLegRoutes = transitData.routes.filter((r) => r.stops.includes(destCanonical));

    for (const r1 of firstLegRoutes) {
      for (const r2 of secondLegRoutes) {
        const hub = r1.stops.find((st) => st !== origCanonical && st !== destCanonical && r2.stops.includes(st));
        if (hub) {
          const legs1 = Math.abs(r1.stops.indexOf(hub) - r1.stops.indexOf(origCanonical));
          const legs2 = Math.abs(r2.stops.indexOf(destCanonical) - r2.stops.indexOf(hub));
          transferBus = {
            durationMins: Math.max(20, legs1 * (r1.avgMinsPerStop || 7) + legs2 * (r2.avgMinsPerStop || 7) + 8),
            stage1: {
              route: r1.routeNumber,
              from: origCanonical,
              to: hub
            },
            stage2: {
              route: r2.routeNumber,
              from: hub,
              to: destCanonical
            }
          };
          break;
        }
      }
      if (transferBus) break;
    }
  }

  // 3. Metro option
  const metroOption = destStop.metroStation
    ? {
        durationMins: 32,
        legs: [
          {
            mode: "SUBWAY",
            route: destStop.metroLine || "Namma Metro",
            from: originStop.metroStation || origCanonical,
            to: destStop.metroStation
          }
        ]
      }
    : null;

  return {
    origin: origCanonical,
    destination: destCanonical,
    directBus,
    transferBus,
    metroOption,
    isFallback: true
  };
}

export default function App() {
  const [coords, setCoords] = useState(null);
  const [localityName, setLocalityName] = useState("Detecting your Bengaluru location...");
  const [nearestBusStop, setNearestBusStop] = useState(null);
  const [nearestMetro, setNearestMetro] = useState(null);
  const [locating, setLocating] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [fallbackData, setFallbackData] = useState(null);
  const [usingFallback, setUsingFallback] = useState(false);

  const [state, setState] = useState("IDLE");
  const [detectedLang, setDetectedLang] = useState("Kannada");
  const [transcript, setTranscript] = useState("Tap the microphone and say your destination...");
  const [destinationInput, setDestinationInput] = useState("");
  const [assistantResponse, setAssistantResponse] = useState(
    "Namaskara! Speak or enter any destination in Bengaluru for live BMTC & Namma Metro guidance."
  );
  const [routePlan, setRoutePlan] = useState(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [largeText, setLargeText] = useState(false);

  const recognitionRef = useRef(null);

  // Preload local offline GTFS dataset from public/data/bengaluru_transit.json
  useEffect(() => {
    fetch("/data/bengaluru_transit.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) setFallbackData(json);
      })
      .catch(() => {});
  }, []);

  const speakText = (text, lang = detectedLang) => {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_LOCALES[lang] || "en-IN";
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  };

  // Match closest stop from local JSON if Overpass API times out
  const getClosestLocalStop = (lat, lng) => {
    if (!fallbackData?.stops?.length) return null;
    let best = null;
    fallbackData.stops.forEach((s) => {
      const dist = getDistanceMeters(lat, lng, s.lat, s.lng);
      if (!best || dist < best.distance) {
        best = { ...s, distance: dist, walkMins: Math.max(1, Math.round(dist / 75)) };
      }
    });
    return best;
  };

  const fetchNearbyStops = async (lat, lng) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      const query = `[out:json][timeout:8];(node["highway"="bus_stop"](around:900,${lat},${lng});node["railway"="station"]["station"="subway"](around:2500,${lat},${lng}););out body;`;
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      const elements = data.elements || [];

      let closestBus = null;
      let closestMetro = null;

      elements.forEach((el) => {
        if (!el.tags?.name) return;
        const dist = getDistanceMeters(lat, lng, el.lat, el.lon);
        if (el.tags.highway === "bus_stop") {
          if (!closestBus || dist < closestBus.distance) {
            closestBus = { name: el.tags.name, distance: dist, walkMins: Math.max(1, Math.round(dist / 75)) };
          }
        } else if (el.tags.station === "subway" || el.tags.railway === "station") {
          if (!closestMetro || dist < closestMetro.distance) {
            closestMetro = { name: el.tags.name, distance: dist, walkMins: Math.max(1, Math.round(dist / 75)) };
          }
        }
      });

      const localFallback = getClosestLocalStop(lat, lng);
      setNearestBusStop(
        closestBus ||
          (localFallback
            ? { name: localFallback.name, distance: localFallback.distance, walkMins: localFallback.walkMins }
            : { name: "Nearest BMTC Stop", distance: 250, walkMins: 3 })
      );
      setNearestMetro(
        closestMetro ||
          (localFallback
            ? { name: localFallback.metroStation, distance: 1100, walkMins: 14 }
            : { name: "Namma Metro Feeder Connection", distance: 1200, walkMins: 15 })
      );
    } catch {
      const localFallback = getClosestLocalStop(lat, lng);
      if (localFallback) {
        setNearestBusStop({
          name: localFallback.name,
          distance: localFallback.distance,
          walkMins: localFallback.walkMins
        });
        setNearestMetro({
          name: localFallback.metroStation,
          distance: 1100,
          walkMins: 14
        });
      } else {
        setNearestBusStop({ name: "Local BMTC Corridor Stop", distance: 200, walkMins: 3 });
        setNearestMetro({ name: "Namma Metro Network", distance: 1500, walkMins: 18 });
      }
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16`);
      const data = await res.json();
      const addr = data.address || {};
      const area = addr.suburb || addr.neighbourhood || addr.residential || addr.road || "Bengaluru";
      setLocalityName(`${area}, Bengaluru`);
    } catch {
      const localFallback = getClosestLocalStop(lat, lng);
      setLocalityName(localFallback ? `${localFallback.canonicalStop}, Bengaluru` : "Bengaluru");
    }
  };

  const calibrateLocation = () => {
    setLocating(true);
    setLocationError("");

    if (!("geolocation" in navigator)) {
      setLocationError("GPS not supported in this browser.");
      setLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        await Promise.all([reverseGeocode(latitude, longitude), fetchNearbyStops(latitude, longitude)]);
        setLocating(false);
      },
      async () => {
        try {
          const ipRes = await fetch("https://ipwho.is/");
          const ipData = await ipRes.json();
          if (ipData.success) {
            setCoords({ lat: ipData.latitude, lng: ipData.longitude });
            await Promise.all([
              reverseGeocode(ipData.latitude, ipData.longitude),
              fetchNearbyStops(ipData.latitude, ipData.longitude)
            ]);
          } else {
            setLocationError("Location permission denied. Enable browser location to detect your stop.");
          }
        } catch {
          setLocationError("Unable to detect location automatically. Check browser permissions.");
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    calibrateLocation();
  }, [fallbackData]);

  const geocodeDestination = async (query) => {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query + ", Bengaluru, Karnataka"
      )}&limit=1`
    );
    const results = await res.json();
    if (!results.length) return null;
    return {
      lat: parseFloat(results[0].lat),
      lng: parseFloat(results[0].lon),
      label: results[0].display_name.split(",")[0]
    };
  };

  const formatAndSpeakPlan = (plan) => {
    let spoken = "";
    if (plan.directBus) {
      spoken += `Direct bus ${plan.directBus.route} is available from ${plan.directBus.from} to ${plan.directBus.to}, taking about ${plan.directBus.durationMins} minutes. `;
    } else {
      spoken += `Direct bus is not available from ${plan.origin} to ${plan.destination}. `;
    }

    if (plan.transferBus) {
      spoken += `For changing buses: Stage 1, board bus ${plan.transferBus.stage1.route} from ${plan.transferBus.stage1.from} and get down at ${plan.transferBus.stage1.to}. Stage 2, board connecting bus ${plan.transferBus.stage2.route} to reach ${plan.transferBus.stage2.to}. `;
    }

    if (plan.metroOption) {
      spoken += `Using Namma Metro takes about ${plan.metroOption.durationMins} minutes.`;
    }

    if (!plan.directBus && !plan.transferBus && !plan.metroOption) {
      spoken = `Live GTFS schedule returned walking/feeder access only between ${plan.origin} and ${plan.destination}. Head to ${
        nearestBusStop?.name || "the main junction"
      } for frequent corridor buses.`;
    }

    setAssistantResponse(spoken);
    speakText(spoken);
  };

  const planLiveBengaluruRoute = async (destText) => {
    if (!destText.trim()) return;
    setState("ROUTING");
    setUsingFallback(false);

    try {
      const dest = await geocodeDestination(destText);
      if (!dest) throw new Error("Geocode miss");

      const originLat = coords?.lat || 12.9121;
      const originLng = coords?.lng || 77.6446;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const url = `https://api.transitous.org/api/v1/plan?fromPlace=${originLat},${originLng}&toPlace=${dest.lat},${dest.lng}&numItineraries=5`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error("Transitous API error");
      const data = await res.json();
      const itineraries = data.itineraries || [];

      const transitItins = itineraries.filter((it) =>
        it.legs?.some((l) => l.mode === "BUS" || l.mode === "SUBWAY" || l.mode === "RAIL")
      );

      if (transitItins.length === 0) throw new Error("No live transit itineraries returned");

      let directBus = null;
      let transferBus = null;
      let metroOption = null;

      transitItins.forEach((it) => {
        const transitLegs = it.legs.filter((l) => l.mode === "BUS" || l.mode === "SUBWAY");
        const hasSubway = transitLegs.some((l) => l.mode === "SUBWAY");
        const busLegs = transitLegs.filter((l) => l.mode === "BUS");
        const mins = Math.round(it.duration / 60);

        if (hasSubway && !metroOption) {
          metroOption = {
            durationMins: mins,
            legs: transitLegs.map((l) => ({
              mode: l.mode,
              route: l.routeShortName || (l.mode === "SUBWAY" ? "Namma Metro" : "BMTC Feeder"),
              from: l.from?.name,
              to: l.to?.name
            }))
          };
        } else if (busLegs.length === 1 && !directBus) {
          directBus = {
            durationMins: mins,
            route: busLegs[0].routeShortName || "BMTC Direct",
            from: busLegs[0].from?.name,
            to: busLegs[0].to?.name
          };
        } else if (busLegs.length >= 2 && !transferBus) {
          transferBus = {
            durationMins: mins,
            stage1: {
              route: busLegs[0].routeShortName || "BMTC Stage 1",
              from: busLegs[0].from?.name,
              to: busLegs[0].to?.name
            },
            stage2: {
              route: busLegs[1].routeShortName || "BMTC Stage 2",
              from: busLegs[1].from?.name,
              to: busLegs[1].to?.name
            }
          };
        }
      });

      const livePlan = {
        origin: nearestBusStop?.name || localityName,
        destination: dest.label,
        directBus,
        transferBus,
        metroOption,
        isFallback: false
      };

      setRoutePlan(livePlan);
      formatAndSpeakPlan(livePlan);
    } catch {
      // Seamless automatic fallback to public/data/bengaluru_transit.json
      const offlinePlan = computeFallbackPlan(fallbackData, localityName, destText);
      if (offlinePlan) {
        setUsingFallback(true);
        setRoutePlan(offlinePlan);
        formatAndSpeakPlan(offlinePlan);
      } else {
        const errMsg = `Could not find a transit match for "${destText}". Try a major Bengaluru area or bus hub.`;
        setAssistantResponse(errMsg);
        speakText(errMsg);
      }
    } finally {
      setState("IDLE");
    }
  };

  const startVoiceCapture = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setTranscript("Voice input unavailable in this browser—type your destination below.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = LANG_LOCALES[detectedLang] || "en-IN";
    recognition.interimResults = false;

    recognition.onstart = () => {
      setState("LISTENING");
      setTranscript("Listening... Speak your Bengaluru destination");
    };

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript;
      setTranscript(spokenText);
      setDestinationInput(spokenText);
      setState("CONFIRMING");
      const confirmMsg = `You said ${spokenText}. Tap Yes to get live bus and metro directions.`;
      setAssistantResponse(confirmMsg);
      speakText(confirmMsg);
    };

    recognition.onerror = () => {
      setState("IDLE");
      setTranscript("Didn't catch that. Tap the mic and try again.");
    };

    recognition.start();
  };

  return (
    <div className={`min-h-screen bg-[#061121] text-[#F8FAFC] flex flex-col ${largeText ? "text-lg" : "text-base"}`}>
      {/* TOP BAR */}
      <header className="border-b border-slate-800 bg-[#0A192F]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400 font-bold text-xl">
            ನ
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide text-white">NAMMA PAYANA</h1>
            <p className="text-xs text-teal-400">Live Bengaluru Voice Transit Guide • Zero-Key GTFS + Offline Resilience</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={detectedLang}
            onChange={(e) => setDetectedLang(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
          >
            {Object.keys(LANG_LOCALES).map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <button
            onClick={() => setLargeText(!largeText)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center space-x-1 border border-slate-700"
          >
            <Type className="w-3.5 h-3.5" />
            <span>{largeText ? "Normal" : "Large Text"}</span>
          </button>

          <button
            onClick={() => setVoiceOn(!voiceOn)}
            className={`p-2 rounded-lg border ${
              voiceOn
                ? "bg-teal-500/20 border-teal-500/50 text-teal-300"
                : "bg-red-500/20 border-red-500/50 text-red-300"
            }`}
          >
            {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* MAIN GRID */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: VOICE ORB & SPOKEN GUIDANCE */}
        <div className="lg:col-span-6 bg-[#0A192F] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-md bg-teal-500/10 text-teal-400 border border-teal-500/30 text-xs font-semibold flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{state === "ROUTING" ? "Fetching Live BMTC & Metro Routes..." : "Voice Assistant Ready"}</span>
            </span>

            {fallbackData && (
              <span className="text-xs text-emerald-400 flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Offline GTFS Backup Armed</span>
              </span>
            )}
          </div>

          <div className="flex flex-col items-center justify-center py-8">
            <button
              onClick={startVoiceCapture}
              className={`w-36 h-36 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all border-4 ${
                state === "LISTENING"
                  ? "bg-red-500 border-red-300 text-white animate-pulse scale-105"
                  : "bg-gradient-to-tr from-teal-600 to-teal-400 border-teal-200 text-white hover:scale-105"
              }`}
            >
              <Mic className="w-12 h-12 mb-1" />
              <span className="text-xs font-bold uppercase tracking-wider">
                {state === "LISTENING" ? "Listening..." : "Tap to Speak"}
              </span>
            </button>

            <p className="mt-5 text-sm text-slate-300 italic text-center bg-slate-900/70 px-4 py-2 rounded-xl border border-slate-800 max-w-md">
              "{transcript}"
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                planLiveBengaluruRoute(destinationInput);
              }}
              className="mt-4 w-full max-w-md flex space-x-2"
            >
              <input
                type="text"
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
                placeholder="Or type any Bengaluru place (e.g., Basavanagudi, Majestic)..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm rounded-xl"
              >
                Go
              </button>
            </form>
          </div>

          {state === "CONFIRMING" && (
            <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-200 mb-3">{assistantResponse}</p>
              <div className="flex space-x-3">
                <button
                  onClick={() => planLiveBengaluruRoute(destinationInput)}
                  className="flex-1 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-sm flex items-center justify-center space-x-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Yes, Find Route</span>
                </button>
                <button
                  onClick={() => setState("IDLE")}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* SPOKEN RESPONSE PANEL */}
          <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-teal-400 font-semibold flex items-center space-x-1">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Spoken Navigation Guidance</span>
              </span>
              <button
                onClick={() => speakText(assistantResponse)}
                className="text-xs text-slate-400 hover:text-white flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Replay</span>
              </button>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{assistantResponse}</p>
          </div>
        </div>

        {/* RIGHT: CLEAN LIVE LOCATION & 3-WAY ROUTE RESULTS */}
        <div className="lg:col-span-6 flex flex-col space-y-6">
          <div className="bg-[#0A192F] border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-teal-400 flex items-center space-x-2">
                <Navigation className="w-4 h-4" />
                <span>Your Live Location</span>
              </h2>
              <button
                onClick={calibrateLocation}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-teal-300 px-3 py-1 rounded-lg border border-slate-700 flex items-center space-x-1"
              >
                <RefreshCw className={`w-3 h-3 ${locating ? "animate-spin" : ""}`} />
                <span>{locating ? "Updating..." : "Update Location"}</span>
              </button>
            </div>

            {locationError ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{locationError}</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
                  <p className="text-base font-bold text-white">{localityName}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                    <span className="text-xs text-slate-400 flex items-center space-x-1">
                      <Bus className="w-3.5 h-3.5 text-teal-400" />
                      <span>Nearest BMTC Bus Stop</span>
                    </span>
                    <p className="text-sm font-semibold text-white mt-1">
                      {nearestBusStop ? nearestBusStop.name : "Scanning nearby stops..."}
                    </p>
                    {nearestBusStop && (
                      <p className="text-xs text-teal-400 mt-0.5">
                        {nearestBusStop.distance}m away (~{nearestBusStop.walkMins} min walk)
                      </p>
                    )}
                  </div>

                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                    <span className="text-xs text-slate-400 flex items-center space-x-1">
                      <Train className="w-3.5 h-3.5 text-purple-400" />
                      <span>Nearest Metro Station</span>
                    </span>
                    <p className="text-sm font-semibold text-white mt-1">
                      {nearestMetro ? nearestMetro.name : "Scanning metro stations..."}
                    </p>
                    {nearestMetro && (
                      <p className="text-xs text-purple-300 mt-0.5">
                        {nearestMetro.distance}m away (~{nearestMetro.walkMins} min walk)
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3-WAY LIVE ROUTE ENGINE */}
          <div className="bg-[#0A192F] border border-slate-800 rounded-2xl p-5 shadow-xl flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-teal-400 flex items-center space-x-2">
                <Compass className="w-4 h-4" />
                <span>Live Route Options</span>
                {usingFallback && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Local GTFS Fallback
                  </span>
                )}
              </h2>
              {routePlan && (
                <span className="text-xs text-slate-400">
                  To: <strong className="text-white">{routePlan.destination}</strong>
                </span>
              )}
            </div>

            {routePlan ? (
              <div className="space-y-3">
                {/* OPTION 1: DIRECT BUS */}
                <div
                  className={`p-4 rounded-xl border ${
                    routePlan.directBus
                      ? "bg-teal-950/20 border-teal-500/40"
                      : "bg-slate-900/50 border-slate-800 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-teal-300 flex items-center space-x-1">
                      <Bus className="w-3.5 h-3.5" />
                      <span>Option 1: Direct Bus</span>
                    </span>
                    <span className="text-xs text-slate-400">
                      {routePlan.directBus ? `~${routePlan.directBus.durationMins} mins` : "Not Available"}
                    </span>
                  </div>
                  {routePlan.directBus ? (
                    <p className="text-sm font-semibold text-white">
                      Board <span className="px-2 py-0.5 rounded bg-teal-600 text-white">{routePlan.directBus.route}</span> at{" "}
                      {routePlan.directBus.from} → {routePlan.directBus.to}
                    </p>
                  ) : (
                    <p className="text-xs text-amber-300">
                      No single direct bus found. Use Option 2 (Changing Buses) below.
                    </p>
                  )}
                </div>

                {/* OPTION 2: CHANGING BUSES */}
                <div className="p-4 rounded-xl border bg-slate-900/80 border-slate-700">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-amber-300 flex items-center space-x-1">
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Option 2: Changing Buses (2-Stage Transfer)</span>
                    </span>
                    {routePlan.transferBus && (
                      <span className="text-xs text-emerald-400">~{routePlan.transferBus.durationMins} mins</span>
                    )}
                  </div>
                  {routePlan.transferBus ? (
                    <div className="text-sm text-white space-y-1 mt-1">
                      <p>
                        <strong>Stage 1:</strong> Take{" "}
                        <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-xs font-bold">
                          {routePlan.transferBus.stage1.route}
                        </span>{" "}
                        from {routePlan.transferBus.stage1.from} → get down at{" "}
                        <strong>{routePlan.transferBus.stage1.to}</strong>
                      </p>
                      <p>
                        <strong>Stage 2:</strong> Board{" "}
                        <span className="px-2 py-0.5 rounded bg-teal-600 text-white text-xs font-bold">
                          {routePlan.transferBus.stage2.route}
                        </span>{" "}
                        to reach <strong>{routePlan.transferBus.stage2.to}</strong>
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No multi-bus transfer needed or available for this leg.</p>
                  )}
                </div>

                {/* OPTION 3: NAMMA METRO */}
                <div className="p-4 rounded-xl border bg-slate-900/80 border-slate-700">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-purple-300 flex items-center space-x-1">
                      <Train className="w-3.5 h-3.5" />
                      <span>Option 3: Namma Metro + Feeder</span>
                    </span>
                    {routePlan.metroOption && (
                      <span className="text-xs text-emerald-400">~{routePlan.metroOption.durationMins} mins</span>
                    )}
                  </div>
                  {routePlan.metroOption ? (
                    <div className="text-sm text-white space-y-1 mt-1">
                      {routePlan.metroOption.legs.map((leg, i) => (
                        <p key={i}>
                          <span className="px-2 py-0.5 rounded bg-purple-600 text-white text-xs font-bold mr-1.5">
                            {leg.route}
                          </span>
                          {leg.from} → {leg.to}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No direct Metro corridor matched for this destination.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-500">
                <MapPin className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm">Speak or enter any Bengaluru destination to calculate live routes.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}