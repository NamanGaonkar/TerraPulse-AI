export interface AirQualityData {
  current: {
    pm2_5: number | null;
    pm10: number | null;
    nitrogen_dioxide: number | null;
    ozone: number | null;
  };
  hourly: {
    time: string[];
    pm2_5: (number | null)[];
    pm10: (number | null)[];
  };
}

export interface WeatherData {
  current: {
    temperature_2m: number | null;
    relative_humidity_2m: number | null;
    uv_index: number | null;
  };
}

/**
 * Fetch air-quality readings from the Open-Meteo API.
 */
export async function fetchAirQuality(
  lat: number,
  lng: number
): Promise<AirQualityData> {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5,pm10,nitrogen_dioxide,ozone&hourly=pm2_5,pm10&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Air Quality API error: ${res.status}`);
  }

  const json = await res.json();

  return {
    current: {
      pm2_5: json.current?.pm2_5 ?? null,
      pm10: json.current?.pm10 ?? null,
      nitrogen_dioxide: json.current?.nitrogen_dioxide ?? null,
      ozone: json.current?.ozone ?? null,
    },
    hourly: {
      time: json.hourly?.time ?? [],
      pm2_5: json.hourly?.pm2_5 ?? [],
      pm10: json.hourly?.pm10 ?? [],
    },
  };
}

/**
 * Fetch weather & atmospheric data from the Open-Meteo API.
 */
export async function fetchWeather(
  lat: number,
  lng: number
): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,uv_index&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API error: ${res.status}`);
  }

  const json = await res.json();

  return {
    current: {
      temperature_2m: json.current?.temperature_2m ?? null,
      relative_humidity_2m: json.current?.relative_humidity_2m ?? null,
      uv_index: json.current?.uv_index ?? null,
    },
  };
}
