import { useEffect, useState } from 'react';

interface WeatherState {
  tempC: number;
  precipitationMm: number;
  maxRainProb: number;
}

const OPEN_METEO_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-6.2416&longitude=106.9924&current=temperature_2m,precipitation&hourly=precipitation_probability&forecast_days=1&timezone=Asia%2FJakarta';

export default function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(OPEN_METEO_URL, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('Weather unavailable');
        return (await res.json()) as {
          current?: { temperature_2m?: number; precipitation?: number };
          hourly?: { precipitation_probability?: number[] };
        };
      })
      .then((json) => {
        const probs = json.hourly?.precipitation_probability ?? [];
        setWeather({
          tempC: Math.round(json.current?.temperature_2m ?? 0),
          precipitationMm: json.current?.precipitation ?? 0,
          maxRainProb: probs.length > 0 ? Math.max(...probs) : 0,
        });
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') {
          setFailed(true);
        }
      });

    return () => controller.abort();
  }, []);

  if (failed) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-3.5 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="font-semibold text-slate-800">
          Cuaca Bekasi (Open-Meteo)
        </div>
        {weather ? (
          <div className="flex items-center gap-2 text-slate-700 font-medium">
            <span>{weather.tempC}°C</span>
            <span>·</span>
            <span>Hujan {weather.precipitationMm} mm</span>
            <span>·</span>
            <span className="text-brand-teal">
              Peluang {weather.maxRainProb}%
            </span>
          </div>
        ) : (
          <span className="text-slate-400">Memuat...</span>
        )}
      </div>
      <p className="text-[10px] text-slate-500 mt-1">
        Konteks prakiraan hujan harian dari Open-Meteo, bukan peringatan dini
        resmi BMKG/BPBD.
      </p>
    </div>
  );
}
