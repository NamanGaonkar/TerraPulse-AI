# TerraPulse

Environmental monitoring dashboard using open weather and air quality data.

## Features

- Real-time air quality and weather tracking via Open-Meteo APIs
- AI-powered ecosystem analysis using Google Gemini
- What-If scenario simulator for environmental changes
- Reforestation and conservation recommendations
- Interactive Leaflet map with device location and draggable marker
- 24-hour air quality charting with CSV, JSON, and PDF export
- Bio-journal for recording observations
- AI chatbot with text-to-speech
- Dark mode with persistent theme preference

## Tech Stack

React, TypeScript, Tailwind CSS, Framer Motion, Leaflet, Recharts, Supabase, Google Generative AI

## Getting Started

```
npm install
npm run dev
```

### Environment Variables

Create a `.env` file in the project root:

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_GEMINI_API_KEY=your-gemini-api-key
```

Open-Meteo APIs are free and require no API keys.

## Deployment

```
npm run build
```

Deploy the `dist` folder to any static hosting provider.
