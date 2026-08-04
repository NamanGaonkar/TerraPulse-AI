import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { fetchAirQuality, fetchWeather, type AirQualityData, type WeatherData } from '../lib/api';
import { getGeminiClient, buildEcoPrompt } from '../lib/gemini';
import { calculateEcoScore, ecoScoreLabel } from '../lib/ecoScore';
import { useTheme } from './ThemeContext';

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const MAX_CHATS = 5;
const DEFAULT_LAT = 40.7128;
const DEFAULT_LNG = -74.0060;

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface MetricSnapshot {
  pm2_5: number | null;
  pm10: number | null;
  nitrogen_dioxide: number | null;
  ozone: number | null;
  temperature: number | null;
  humidity: number | null;
  uv_index: number | null;
}

interface JournalEntry {
  id: string;
  content: string;
  metric_snapshot: MetricSnapshot | null;
  created_at: string;
}

interface ChartHour {
  hour: string;
  pm2_5: number;
  pm10: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function formatHour(timeStr: string): string {
  const d = new Date(timeStr);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
}

function exportCSV(data: ChartHour[]): void {
  const header = 'Hour,PM2.5 (µg/m³),PM10 (µg/m³)';
  const rows = data.map(r => `${r.hour},${r.pm2_5},${r.pm10}`);
  const blob = new Blob([header + '\n' + rows.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `terrapulse-data-${Date.now()}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

function exportJSON(data: ChartHour[]): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `terrapulse-data-${Date.now()}.json`;
  a.click(); URL.revokeObjectURL(url);
}

function exportPDF(data: ChartHour[]): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  printWindow.document.write(`
    <html><head><title>TerraPulse Export</title>
    <style>body{font-family:Inter,sans-serif;padding:2rem;background:#F9F7F3}h2{font-family:'Instrument Serif',serif;color:#1B2A1B}table{width:100%;border-collapse:collapse}th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #e7e5e4}th{font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#78716c}td{color:#1B2A1B}</style>
    </head><body>
    <h2>TerraPulse Environmental Data</h2>
    <p style="color:#78716c;font-size:13px">${new Date().toLocaleString()}</p>
    <table><thead><tr><th>Hour</th><th>PM2.5</th><th>PM10</th></tr></thead><tbody>
    ${data.map(r => `<tr><td>${r.hour}</td><td>${r.pm2_5} µg/m³</td><td>${r.pm10} µg/m³</td></tr>`).join('')}
    </tbody></table></body></html>
  `);
  printWindow.document.close();
  printWindow.print();
}

/* ------------------------------------------------------------------ */
/*  Text-to-Speech helper                                             */
/* ------------------------------------------------------------------ */

function speakText(text: string): void {
  if (!('speechSynthesis' in window)) return;
  // Cancel any ongoing speech
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  window.speechSynthesis.speak(utterance);
}

/* ------------------------------------------------------------------ */
/*  Custom Tooltip                                                    */
/* ------------------------------------------------------------------ */

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 text-xs"
      style={{
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        background: 'rgba(255,255,255,0.85)',
        border: '1px solid var(--border-light)',
        borderRadius: 6,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <p className="text-stone-500 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : '--'} µg/m³
        </p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shimmer                                                           */
/* ------------------------------------------------------------------ */

function Shimmer({ className = '' }: { className?: string }) {
  return (
    <motion.div
      className={`rounded ${className}`}
      initial={{ opacity: 0.3 }}
      animate={{ opacity: [0.3, 0.6, 0.3] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      style={{ background: 'linear-gradient(90deg, var(--shimmer-from) 25%, var(--shimmer-to) 50%, var(--shimmer-from) 75%)', backgroundSize: '200% 100%' }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Card wrapper (Nothing OS white card)                              */
/* ------------------------------------------------------------------ */

function Card({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`bg-white rounded-xl ${className}`}
      style={{ boxShadow: 'var(--card-shadow)', ...style }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Map Fly-to helper (react-leaflet hook)                            */
/* ------------------------------------------------------------------ */

function MapFlyTo({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([lat, lng], map.getZoom() >= 10 ? map.getZoom() : 10, { duration: 1.2 });
  }, [lat, lng, map]);
  return null;
}

/* ------------------------------------------------------------------ */
/*  Dark mode tile switcher                                           */
/* ------------------------------------------------------------------ */

function DarkTileLayer({ dark }: { dark: boolean }) {
  return (
    <TileLayer
      attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      url={dark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Custom DivIcon pin (replaces default Leaflet marker PNGs)        */
/* ------------------------------------------------------------------ */

function createPinIcon(isActive: boolean, dark: boolean): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 28px; height: 28px;
      background: ${isActive ? (dark ? '#e5e5e5' : '#1B2A1B') : '#57534e'};
      border: 3px solid ${dark ? '#1f1f1f' : '#ffffff'};
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      transition: transform 0.2s;
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
}

/* ------------------------------------------------------------------ */
/*  Draggable Location Marker                                         */
/* ------------------------------------------------------------------ */

function LocationMarker({ lat, lng, dark, onMove }: { lat: number; lng: number; dark: boolean; onMove: (lat: number, lng: number) => void }) {
  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker) {
        const pos = marker.getLatLng();
        onMove(pos.lat, pos.lng);
      }
    },
  };

  return (
    <Marker
      ref={markerRef}
      position={[lat, lng]}
      draggable={true}
      icon={createPinIcon(true, dark)}
      eventHandlers={eventHandlers}
    >
      <Popup>
        <span className="text-xs font-mono">{lat.toFixed(4)}, {lng.toFixed(4)}</span>
        <br />
        <span className="text-[10px] text-stone-400">Drag to relocate</span>
      </Popup>
    </Marker>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Dashboard Component                                          */
/* ------------------------------------------------------------------ */

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();

  // --- Coordinates (set by geolocation only — no manual inputs) ---
  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lng, setLng] = useState(DEFAULT_LNG);
  const [geoLoading, setGeoLoading] = useState(false);

  // --- API data ---
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // --- Gemini AI ---
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // --- What-If Scenario ---
  const [whatIfInput, setWhatIfInput] = useState('');
  const [whatIfResult, setWhatIfResult] = useState<string | null>(null);
  const [whatIfLoading, setWhatIfLoading] = useState(false);

  // --- Reforestation recommendation ---
  const [reforestationResult, setReforestationResult] = useState<string | null>(null);
  const [reforestationLoading, setReforestationLoading] = useState(false);

  // --- Chatbot ---
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: 'Ask me anything about your environmental data.' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Bio Journal ---
  const [journalContent, setJournalContent] = useState('');
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [journalSaving, setJournalSaving] = useState(false);
  const [journalLoading, setJournalLoading] = useState(true);

  // --- Log Interval ---
  const [logInterval, setLogInterval] = useState(60);

  // --- Profile drawer ---
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  // --- User initials ---
  const userInitials = user?.email?.charAt(0).toUpperCase() ?? '?';

  // --- Chat limit ---
  const userChatCount = chatMessages.filter(m => m.role === 'user').length;
  const chatLocked = userChatCount >= MAX_CHATS;

  // --- Theme ---
  const { dark, toggle } = useTheme();

  /* ---------------------------------------------------------------- */
  /*  Auto-detect device location                                      */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = pos.coords.latitude;
        const newLng = pos.coords.longitude;
        setLat(newLat);
        setLng(newLng);
        // Persist to Supabase
        if (user) {
          supabase.from('user_coordinates').upsert({
            user_id: user.id, latitude: newLat, longitude: newLng, updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' }).then(() => {}, () => {});
        }
        setGeoLoading(false);
      },
      () => setGeoLoading(false),
      { timeout: 5000, enableHighAccuracy: false }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Fetch environment data                                           */
  /* ---------------------------------------------------------------- */
  const loadData = useCallback(async (latitude: number, longitude: number) => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [aq, wth] = await Promise.all([
        fetchAirQuality(latitude, longitude),
        fetchWeather(latitude, longitude),
      ]);
      setAirQuality(aq);
      setWeather(wth);
    } catch (err: any) {
      setDataError(err.message ?? 'Failed to load environmental data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Load journal entries                                             */
  /* ---------------------------------------------------------------- */
  const loadJournal = useCallback(async () => {
    if (!user) return;
    setJournalLoading(true);
    const { data, error } = await supabase
      .from('bio_journal')
      .select('id, content, metric_snapshot, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (!error && data) setJournalEntries(data as JournalEntry[]);
    setJournalLoading(false);
  }, [user]);

  /* ---------------------------------------------------------------- */
  /*  Effects                                                         */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!authLoading && !user) { navigate('/signup'); }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user) { loadData(lat, lng); loadJournal(); }
  }, [user, lat, lng, loadData, loadJournal]);

  useEffect(() => {
    if (!user) return;
    const intervalId = setInterval(() => loadData(lat, lng), logInterval * 1000);
    return () => clearInterval(intervalId);
  }, [user, lat, lng, logInterval, loadData]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  /* ---------------------------------------------------------------- */
  /*  Eco-Score                                                       */
  /* ---------------------------------------------------------------- */
  const ecoScore = calculateEcoScore(airQuality?.current.pm2_5 ?? null, weather?.current.uv_index ?? null);
  const ecoLabel = ecoScoreLabel(ecoScore);

  /* ---------------------------------------------------------------- */
  /*  Chart data                                                      */
  /* ---------------------------------------------------------------- */
  const chartData: ChartHour[] =
    airQuality?.hourly.time.map((t, i) => ({
      hour: formatHour(t),
      pm2_5: airQuality.hourly.pm2_5[i] ?? 0,
      pm10: airQuality.hourly.pm10[i] ?? 0,
    })) ?? [];

  /* ---------------------------------------------------------------- */
  /*  Telemetry payload                                               */
  /* ---------------------------------------------------------------- */
  const telemetryPayload: MetricSnapshot = {
    pm2_5: airQuality?.current.pm2_5 ?? null,
    pm10: airQuality?.current.pm10 ?? null,
    nitrogen_dioxide: airQuality?.current.nitrogen_dioxide ?? null,
    ozone: airQuality?.current.ozone ?? null,
    temperature: weather?.current.temperature_2m ?? null,
    humidity: weather?.current.relative_humidity_2m ?? null,
    uv_index: weather?.current.uv_index ?? null,
  };

  /* ---------------------------------------------------------------- */
  /*  Run AI analysis                                                 */
  /* ---------------------------------------------------------------- */
  const runAIAnalysis = async () => {
    setAiLoading(true); setAiResult(null); setAiError(null);
    try {
      const client = getGeminiClient();
      const model = client.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
      const prompt = buildEcoPrompt(telemetryPayload as unknown as Record<string, unknown>);
      const result = await model.generateContent(prompt);
      setAiResult(result.response.text() ?? 'No response from model.');
    } catch (err: any) {
      setAiError(err.message ?? 'AI analysis failed.');
    } finally { setAiLoading(false); }
  };

  /* ---------------------------------------------------------------- */
  /*  What-If scenario                                                 */
  /* ---------------------------------------------------------------- */
  const runWhatIf = async () => {
    if (!whatIfInput.trim()) return;
    setWhatIfLoading(true); setWhatIfResult(null);
    try {
      const client = getGeminiClient();
      const model = client.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
      const prompt = `Current environmental telemetry: ${JSON.stringify(telemetryPayload)}. Scenario: ${whatIfInput}. Describe the likely environmental impact in 2-3 professional sentences. Focus on air quality, temperature, and ecosystem effects.`;
      const result = await model.generateContent(prompt);
      setWhatIfResult(result.response.text() ?? 'No response.');
    } catch (err: any) {
      setWhatIfResult(`Error: ${err.message}`);
    } finally { setWhatIfLoading(false); }
  };

  /* ---------------------------------------------------------------- */
  /*  Reforestation recommendation                                     */
  /* ---------------------------------------------------------------- */
  const runReforestation = async () => {
    setReforestationLoading(true); setReforestationResult(null);
    try {
      const client = getGeminiClient();
      const model = client.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
      const prompt = `Based on this environmental telemetry: ${JSON.stringify(telemetryPayload)} at coordinates ${lat}, ${lng}, provide a reforestation and conservation recommendation in 2-3 professional sentences. Suggest specific tree species or conservation actions suited to the local climate conditions indicated by the data.`;
      const result = await model.generateContent(prompt);
      setReforestationResult(result.response.text() ?? 'No response.');
    } catch (err: any) {
      setReforestationResult(`Error: ${err.message}`);
    } finally { setReforestationLoading(false); }
  };

  /* ---------------------------------------------------------------- */
  /*  Send chat message                                               */
  /* ---------------------------------------------------------------- */
  const sendChat = async () => {
    if (!chatInput.trim() || chatLocked) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatLoading(true);
    try {
      const client = getGeminiClient();
      const model = client.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
      const recentHistory = chatMessages.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');
      const contextPrompt = `Current environmental telemetry: ${JSON.stringify(telemetryPayload)}.\n\nRecent conversation:\n${recentHistory}\n\nUser: ${userMsg}\nAnswer concisely and professionally.`;
      const result = await model.generateContent(contextPrompt);
      setChatMessages(prev => [...prev, { role: 'assistant', text: result.response.text() ?? 'No response.' }]);
    } catch (err: any) {
      setChatMessages(prev => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally { setChatLoading(false); }
  };

  /* ---------------------------------------------------------------- */
  /*  Delete journal entry                                             */
  /* ---------------------------------------------------------------- */
  const deleteJournal = async (entryId: string) => {
    if (!user) return;
    const { error } = await supabase.from('bio_journal').delete().eq('id', entryId).eq('user_id', user.id);
    if (!error) loadJournal();
  };

  /* ---------------------------------------------------------------- */
  /*  Save journal entry                                               */
  /* ---------------------------------------------------------------- */
  const saveJournal = async () => {
    if (!user || !journalContent.trim()) return;
    setJournalSaving(true);
    const { error } = await supabase.from('bio_journal').insert({
      user_id: user.id, content: journalContent.trim(), metric_snapshot: telemetryPayload,
    });
    if (!error) { setJournalContent(''); loadJournal(); }
    setJournalSaving(false);
  };

  /* ---------------------------------------------------------------- */
  /*  Close drawer                                                    */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) setDrawerOpen(false);
    };
    if (drawerOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [drawerOpen]);

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */
  if (authLoading) {
    return (
      <div      className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-ivory)', fontFamily: 'Inter, sans-serif' }}>
        <p            className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading ...</p>
      </div>
    );
  }

  return (
    <motion.div
      className="dashboard-page min-h-screen"
      style={{ background: 'var(--bg-ivory)', color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* ============================================================ */}
      {/*  Top Navigation Bar                                          */}
      {/* ============================================================ */}
      <motion.header
        className="sticky top-0 z-40 px-6 py-4 flex items-center justify-between border-b"
        style={{ background: 'var(--bg-ivory)', borderColor: 'var(--border-light)' }}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-lg tracking-tight hover:opacity-70 transition-opacity"
          style={{ fontFamily: '"Instrument Serif", serif', color: 'var(--text-primary)' }}
        >
          TerraPulse
        </button>
        <div className="flex items-center gap-5">
          <button onClick={() => navigate('/')} className="text-xs uppercase tracking-widest font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-primary)' }}>Home</button>
          <button onClick={() => setChatOpen(!chatOpen)} className="text-xs uppercase tracking-widest font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-primary)' }}>
            {chatOpen ? 'Close' : 'AI Chat'}
          </button>
          <button
            onClick={toggle}
            className="text-xs tracking-widest uppercase font-mono hover:opacity-70 transition-opacity flex items-center"
            style={{ color: 'var(--text-primary)' }}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
          <motion.button
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium"
            style={{ background: 'var(--text-primary)', color: 'var(--bg-ivory)' }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {userInitials}
          </motion.button>
        </div>
      </motion.header>

      {/* ============================================================ */}
      {/*  CONTROLS BAR — Nothing OS minimal (interval only)          */}
      {/* ============================================================ */}
      <motion.div
        className="max-w-7xl mx-auto px-6 pt-6 pb-3"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-center gap-4 flex-wrap" style={{ fontFamily: 'Inter, sans-serif' }}>
          {/* Interval select — minimal */}            <span className="text-xs uppercase tracking-wider font-mono" style={{ color: 'var(--text-muted)' }}>Interval</span>
          <select
            value={logInterval}
            onChange={(e) => setLogInterval(Number(e.target.value))}
            className="bg-transparent border-b border-stone-300 focus:border-[#1B2A1B] focus:outline-none px-1 pb-1 text-xs rounded-none transition-colors"                    style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}
                  >
            <option value={30}>30s</option>
            <option value={60}>1m</option>
            <option value={300}>5m</option>
            <option value={900}>15m</option>
            <option value={3600}>1h</option>
            <option value={86400}>24h</option>
          </select>

          {geoLoading && (
            <span className="text-xs text-stone-400 font-mono">detecting location ...</span>
          )}
        </div>
      </motion.div>

      {/* ============================================================ */}
      {/*  Profile Drawer                                              */}
      {/* ============================================================ */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/20" />
            <motion.div
              ref={drawerRef}
              className="absolute top-0 right-0 h-full w-72 p-6 shadow-xl flex flex-col"
              style={{ background: 'var(--bg-ivory)', borderLeft: '1px solid var(--border-light)' }}
              initial={{ x: 300 }}
              animate={{ x: 0 }}
              exit={{ x: 300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className="flex items-center justify-between mb-6">
                <span className="text-base" style={{ fontFamily: '"Instrument Serif", serif', color: 'var(--text-primary)' }}>Profile</span>
                <button onClick={() => setDrawerOpen(false)} className="text-xs tracking-widest uppercase font-mono hover:opacity-70" style={{ color: 'var(--text-primary)' }}>Close</button>
              </div>
              <p            className="text-xs mb-8" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
              <div className="flex-1" />
              <button onClick={signOut} className="text-xs tracking-widest uppercase font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>
                Sign Out
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================ */}
      {/*  AI Chatbot Panel                                            */}
      {/* ============================================================ */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            className="fixed bottom-0 right-0 z-40 w-full sm:w-96 h-[60vh] sm:rounded-t-xl flex flex-col"
            style={{ background: 'var(--bg-ivory)', border: '1px solid var(--border-light)', borderBottom: 'none', fontFamily: 'Inter, sans-serif', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border-light)' }}>
              <span className="text-xs tracking-widest uppercase font-mono" style={{ color: 'var(--text-primary)' }}>
                AI Assistant {userChatCount}/{MAX_CHATS}
              </span>
              <button onClick={() => setChatOpen(false)} className="text-xs font-mono hover:opacity-70" style={{ color: 'var(--text-primary)' }}>close</button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {chatMessages.map((msg, i) => (
                <motion.div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} items-end gap-1.5`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user' ? 'text-white' : 'text-stone-700'
                    }`}
                    style={{
                      background: msg.role === 'user' ? 'var(--text-primary)' : 'var(--border-light)',
                      fontFamily: 'Inter, sans-serif',
                      borderRadius: 6,
                    }}
                  >
                    {msg.text}
                  </div>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => speakText(msg.text)}
                      className="transition-colors bg-transparent border-0 p-0 cursor-pointer flex-shrink-0 mb-0.5"
                      style={{ color: 'var(--text-muted-light)' }}
                      aria-label="Read aloud"
                      title="Read aloud"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      </svg>
                    </button>
                  )}
                </motion.div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-3 py-2 text-xs" style={{ background: 'var(--border-light)', borderRadius: 6, fontFamily: 'Inter, sans-serif' }}>
                    <span className="inline-block animate-pulse">thinking ...</span>
                  </div>
                </div>
              )}
              {chatLocked && !chatLoading && (
                <div className="flex justify-center">
                  <p className="text-[10px] text-stone-400 font-mono uppercase tracking-wider">
                    Chat limit reached · {MAX_CHATS} messages max
                  </p>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="px-4 py-3 border-t flex gap-2" style={{ borderColor: 'var(--border-light)' }}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder={chatLocked ? 'Limit reached' : 'Ask about your data ...'}
                disabled={chatLocked}
                className="flex-1 bg-transparent px-1 pb-1 text-xs rounded-none transition-colors disabled:opacity-40"
                style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif', borderBottomColor: 'var(--border-light)', borderBottomStyle: 'solid', borderBottomWidth: 1 }}
              />
              <button
                onClick={sendChat}
                disabled={chatLoading || !chatInput.trim() || chatLocked}
                className="text-xs tracking-widest uppercase font-mono disabled:opacity-30 hover:opacity-70 transition-opacity"
                style={{ color: 'var(--text-primary)' }}
              >
                send
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================ */}
      {/*  Main Content                                                */}
      {/* ============================================================ */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        {/* Error */}
        <AnimatePresence>
          {dataError && (
            <motion.div
              className="mb-6 px-4 py-3 text-xs rounded"
              style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {dataError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ========================================================== */}
        {/*  TOP METRIC ROW — white cards, soft shadow                 */}
        {/* ========================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {dataLoading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="p-5"><Shimmer className="h-8 w-16 mb-1" /><Shimmer className="h-3 w-12" /></Card>
              ))}
            </>
          ) : (
            <>
              <MetricCard value={weather?.current.temperature_2m !== null ? `${Math.round(weather!.current.temperature_2m!)}°C` : '--'} label="temperature" />
              <MetricCard value={weather?.current.relative_humidity_2m !== null ? `${weather!.current.relative_humidity_2m}%` : '--'} label="humidity" />
              <MetricCard value={airQuality?.current.pm2_5 !== null ? `${airQuality!.current.pm2_5!.toFixed(0)} AQI` : '--'} label="pm2.5 index" />
              <MetricCard value={`${ecoScore}`} label={`eco-score · ${ecoLabel}`} />
            </>
          )}
        </div>

        {/* ========================================================== */}
        {/*  LOCATION MAP                                              */}
        {/* ========================================================== */}
        <motion.div className="mb-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
            Location
          </h2>
          <Card className="overflow-hidden" style={{ padding: 0, position: 'relative' as const, zIndex: 1 }}>
            <div style={{ height: 'min(40vw, 320px)' }}>
            <MapContainer
              center={[lat, lng]}
              zoom={10}
              scrollWheelZoom={true}
              className="w-full h-full"
              zoomControl={false}
            >
              <DarkTileLayer dark={dark} />
              <LocationMarker lat={lat} lng={lng} dark={dark} onMove={(newLat, newLng) => {
                setLat(newLat); setLng(newLng);
                if (user) {
                  supabase.from('user_coordinates').upsert({
                    user_id: user.id, latitude: newLat, longitude: newLng, updated_at: new Date().toISOString(),
                }, { onConflict: 'user_id' }).then(() => {}, () => {});
              }
            }} />
              <MapFlyTo lat={lat} lng={lng} />
            </MapContainer>
            </div>
          </Card>
        </motion.div>

        {/* ========================================================== */}
        {/*  TWO-COLUMN LAYOUT                                         */}
        {/* ========================================================== */}
        <div className="flex flex-col lg:flex-row gap-5">

          {/* -------------------------------------------------------- */}
          {/*  LEFT COLUMN — Chart + Heatmap + What-If + Reforestation */}
          {/* -------------------------------------------------------- */}
          <div className="flex-1 lg:w-[65%] flex flex-col gap-5">

            {/* --- Chart --- */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs tracking-widest uppercase font-mono" style={{ color: 'var(--text-muted-strong)' }}>
                  24-hour air quality
                </h2>
                <div className="flex gap-3">
                  <button onClick={() => exportCSV(chartData)} className="text-[10px] tracking-widest uppercase font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-muted)' }}>csv</button>
                  <button onClick={() => exportJSON(chartData)} className="text-[10px] tracking-widest uppercase font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-muted)' }}>json</button>
                  <button onClick={() => exportPDF(chartData)} className="text-[10px] tracking-widest uppercase font-mono hover:opacity-70 transition-opacity" style={{ color: 'var(--text-muted)' }}>pdf</button>
                </div>
              </div>
              {dataLoading ? (
                <Card className="p-4"><Shimmer className="w-full h-72" /></Card>
              ) : (
                <Card className="p-4">
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="pm25Grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#166534" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="#166534" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="pm10Grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#78350f" stopOpacity={0.15} />
                          <stop offset="100%" stopColor="#78350f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a8a29e' }} interval={0} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a8a29e' }} width={40} />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#e7e5e4', strokeDasharray: '3 3' }} />
                      <Area type="monotone" dataKey="pm2_5" stroke="#166534" strokeWidth={1.5} fill="url(#pm25Grad)" name="PM2.5" />
                      <Area type="monotone" dataKey="pm10" stroke="#78350f" strokeWidth={1.5} fill="url(#pm10Grad)" name="PM10" />
                    </AreaChart>
                  </ResponsiveContainer>
                </Card>
              )}
            </motion.div>

            {/* --- Emission Hotspots Heatmap --- */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>                  <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
                Emission Hotspots
              </h2>
              <Card className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  <HeatmapCell label="PM2.5" value={airQuality?.current.pm2_5 ?? null} threshold={12} unit="µg/m³" />
                  <HeatmapCell label="PM10" value={airQuality?.current.pm10 ?? null} threshold={25} unit="µg/m³" />
                  <HeatmapCell label="NO₂" value={airQuality?.current.nitrogen_dioxide ?? null} threshold={40} unit="µg/m³" />
                  <HeatmapCell label="O₃" value={airQuality?.current.ozone ?? null} threshold={50} unit="µg/m³" />
                </div>
              </Card>
            </motion.div>

            {/* --- What-If Scenario Simulator --- */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
              <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
                What-If Scenario
              </h2>
              <Card className="p-4">
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={whatIfInput}
                    onChange={(e) => setWhatIfInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && runWhatIf()}
                    placeholder='e.g. "temperature rises by 3°C" or "CO2 levels double"'
                className="flex-1 bg-transparent border-b px-1 pb-1 text-xs rounded-none transition-colors"
                style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif', borderBottomColor: 'var(--border-light)', borderBottomStyle: 'solid', borderBottomWidth: 1 }}
                  />
                  <button
                    onClick={runWhatIf}
                    disabled={whatIfLoading || !whatIfInput.trim()}
                    className="text-xs tracking-widest uppercase font-mono disabled:opacity-30 hover:opacity-70 transition-opacity flex-shrink-0"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {whatIfLoading ? '...' : 'simulate'}
                  </button>
                </div>
                {whatIfResult && (
                  <p className="text-xs leading-relaxed"                    style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{whatIfResult}</p>
                )}
              </Card>
            </motion.div>

            {/* --- Reforestation Recommendation --- */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
              <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
                Reforestation & Conservation
              </h2>
              <Card className="p-4">
                <button
                  onClick={runReforestation}
                  disabled={reforestationLoading}
                  className="text-xs tracking-widest uppercase font-mono disabled:opacity-30 hover:opacity-70 transition-opacity mb-3"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {reforestationLoading ? 'analysing ...' : 'get recommendation'}
                </button>
                {reforestationResult && (
                  <p className="text-xs leading-relaxed"                  style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{reforestationResult}</p>
                )}
              </Card>
            </motion.div>

          </div>

          {/* -------------------------------------------------------- */}
          {/*  RIGHT COLUMN — Ecosystem AI + Bio-Journal (35%)        */}
          {/* -------------------------------------------------------- */}
          <div className="w-full lg:w-[35%] flex flex-col gap-5">

            {/* --- Ecosystem AI --- */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
              <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
                Ecosystem AI
              </h2>
              <Card className="p-4">
                <pre className="text-xs leading-relaxed mb-4 overflow-x-auto whitespace-pre-wrap" style={{ color: 'var(--text-muted)', fontFamily: 'Inter, sans-serif' }}>
{JSON.stringify(telemetryPayload, null, 2)}
                </pre>
                <button
                  onClick={runAIAnalysis}
                  disabled={aiLoading}
                  className="text-xs tracking-widest uppercase font-mono disabled:opacity-30 hover:opacity-70 transition-opacity"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {aiLoading ? 'analysing ...' : 'run analytical model'}
                </button>
                {aiError && <p className="text-xs mt-3" style={{ color: '#991b1b' }}>{aiError}</p>}
                <AnimatePresence>
                  {aiResult && (
                    <motion.div
                      className="mt-4 pt-4 border-t"                          style={{ borderColor: 'var(--border-light)' }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <p className="text-xs leading-relaxed"                      style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{aiResult}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>

            {/* --- Bio-Journal --- */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="text-xs tracking-widest uppercase font-mono mb-4" style={{ color: 'var(--text-muted-strong)' }}>
                Bio-Journal
              </h2>
              <Card className="p-4">
                <textarea
                  value={journalContent}
                  onChange={(e) => setJournalContent(e.target.value)}
                  placeholder="Record an observation ..."
                  rows={2}
                  className="w-full text-sm resize-none outline-none transition-all mb-3 bg-transparent rounded-none"
                  style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif', borderBottomColor: 'var(--border-light)', borderBottomStyle: 'solid', borderBottomWidth: 1 }}
                />
                <button
                  onClick={saveJournal}
                  disabled={journalSaving || !journalContent.trim()}
                  className="text-xs tracking-widest uppercase font-mono disabled:opacity-30 hover:opacity-70 transition-opacity"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {journalSaving ? 'saving ...' : 'save note'}
                </button>

                <div className="mt-4 space-y-3">
                  {journalLoading ? (
                    <><Shimmer className="h-10 w-full" /><Shimmer className="h-10 w-full" /></>
                  ) : journalEntries.length === 0 ? (
                    <p className="text-xs" style={{ color: '#a8a29e' }}>No entries yet.</p>
                  ) : (
                    journalEntries.map((entry) => (
                      <motion.div
                        key={entry.id}
                        className="border-t pt-2 flex items-start justify-between gap-2"
                        style={{ borderColor: '#e7e5e4' }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{entry.content}</p>
                          <p className="text-[10px] mt-1" style={{ color: '#a8a29e' }}>{new Date(entry.created_at).toLocaleString()}</p>
                        </div>
                        <button
                          onClick={() => deleteJournal(entry.id)}
                          className="text-stone-400 hover:text-stone-700 transition-colors bg-transparent border-0 p-0 cursor-pointer flex-shrink-0 mt-0.5"
                          aria-label="Delete entry"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </motion.div>
                    ))
                  )}
                </div>
              </Card>
            </motion.div>

          </div>
        </div>
      </main>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/*  Heatmap Cell                                                      */
/* ------------------------------------------------------------------ */

function HeatmapCell({ label, value, threshold, unit }: { label: string; value: number | null; threshold: number; unit: string }) {
  const level = value !== null ? value / threshold : 0;
  const bgColor =
    value === null ? '#f5f5f0' :
    level <= 0.5 ? '#ecfdf5' :
    level <= 0.8 ? '#fefce8' :
    level <= 1.2 ? '#ffedd5' :
    '#fef2f2';
  const textColor =
    value === null ? '#a8a29e' :
    level <= 0.5 ? '#166534' :
    level <= 0.8 ? '#854d0e' :
    level <= 1.2 ? '#9a3412' :
    '#991b1b';

  return (
    <div className="rounded-lg p-3 text-xs" style={{ background: bgColor }}>
      <p style={{ color: textColor, fontFamily: '"Instrument Serif", serif' }} className="text-lg">
        {value !== null ? value.toFixed(1) : '--'}
      </p>
      <p style={{ color: 'var(--text-muted)', fontFamily: 'Inter, sans-serif' }} className="text-[10px] uppercase tracking-wider mt-0.5">
        {label} · {unit}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Metric Card (Nothing OS)                                          */
/* ------------------------------------------------------------------ */

function MetricCard({ value, label }: { value: string; label: string }) {
  return (
    <div
      className="bg-white rounded-xl p-5"
      style={{ boxShadow: 'var(--card-shadow)' }}
    >
      <motion.p
        className="text-3xl leading-tight"
        style={{ fontFamily: '"Instrument Serif", serif', color: 'var(--text-primary)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {value}
      </motion.p>
      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)', fontFamily: 'Inter, sans-serif' }}>{label}</p>
    </div>
  );
}

export default DashboardPage;
