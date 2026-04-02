"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { BridgeClient } from "@chatbridge/bridge-types";
import { WeatherDisplay } from "@/components/weather-display";
import { WeatherCard } from "@/components/weather-card";
import type { WeatherData, ForecastDay } from "@/lib/weather-service";

export default function WeatherPage() {
  const bridgeRef = useRef<BridgeClient | null>(null);
  const [location, setLocation] = useState("");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    bridgeRef.current = new BridgeClient({
      pluginId: "weather",
      onInit: (payload) => {
        const initialLocation = payload.initialState?.location;
        if (typeof initialLocation === "string" && initialLocation) {
          setLocation(initialLocation);
        }
      },
      onDestroy: () => {
        // cleanup handled by BridgeClient.destroy()
      },
    });

    return () => {
      bridgeRef.current?.destroy();
    };
  }, []);

  const fetchWeather = useCallback(
    async (query: string) => {
      if (!query.trim()) return;

      setLoading(true);
      setError(null);

      try {
        const [weatherRes, forecastRes] = await Promise.all([
          fetch("/api/weather", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ location: query.trim() }),
          }),
          fetch("/api/forecast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ location: query.trim() }),
          }),
        ]);

        if (!weatherRes.ok) {
          const err = await weatherRes.json();
          throw new Error(err.error || "Failed to fetch weather");
        }

        if (!forecastRes.ok) {
          const err = await forecastRes.json();
          throw new Error(err.error || "Failed to fetch forecast");
        }

        const weatherData: WeatherData = await weatherRes.json();
        const forecastData: { forecast: ForecastDay[] } =
          await forecastRes.json();

        setWeather(weatherData);
        setForecast(forecastData.forecast);

        // Send state update to shell
        bridgeRef.current?.sendStateUpdate(
          {
            location: weatherData.location,
            temperature: weatherData.temperature,
            description: weatherData.description,
          },
          `Weather for ${weatherData.location}: ${weatherData.temperature}°F, ${weatherData.description}`
        );

        // Send completion
        bridgeRef.current?.sendCompletion(
          { weather: weatherData, forecast: forecastData.forecast },
          `Loaded weather for ${weatherData.location}`
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Something went wrong";
        setError(message);
        bridgeRef.current?.sendError("FETCH_ERROR", message);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchWeather(location);
  };

  return (
    <div className="flex min-h-screen flex-col items-center bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 px-4 py-8 text-white">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Weather</h1>

      <form
        onSubmit={handleSubmit}
        className="mb-8 flex w-full max-w-md gap-2"
      >
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Search city..."
          className="flex-1 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-white placeholder-white/40 outline-none backdrop-blur-sm transition focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
        />
        <button
          type="submit"
          disabled={loading || !location.trim()}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600"
        >
          {loading ? "..." : "Search"}
        </button>
      </form>

      {error && (
        <div className="mb-6 w-full max-w-md rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
          {error}
        </div>
      )}

      {loading && !weather && (
        <div className="flex flex-col items-center gap-2 py-12 text-white/50">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-blue-400" />
          <span>Loading weather data...</span>
        </div>
      )}

      {weather && (
        <div className="flex w-full max-w-2xl flex-col items-center gap-8">
          <WeatherDisplay weather={weather} />

          {forecast.length > 0 && (
            <div className="w-full">
              <h3 className="mb-3 text-center text-sm font-medium text-white/50">
                5-Day Forecast
              </h3>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {forecast.map((day) => (
                  <WeatherCard key={day.date} day={day} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!weather && !loading && !error && (
        <div className="py-16 text-center text-white/40">
          <p className="text-5xl mb-4">{"\u2600\uFE0F"}</p>
          <p>Enter a city to see the weather</p>
        </div>
      )}
    </div>
  );
}
