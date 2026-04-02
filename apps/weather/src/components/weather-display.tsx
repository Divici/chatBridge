import type { WeatherData } from "@/lib/weather-service";

interface WeatherDisplayProps {
  weather: WeatherData;
}

export function WeatherDisplay({ weather }: WeatherDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <h2 className="text-lg font-medium text-white/70">
          {weather.location}, {weather.country}
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-6xl">{weather.icon}</span>
        <div className="text-center">
          <p className="text-7xl font-light text-white">
            {weather.temperature}°
          </p>
          <p className="mt-1 text-lg text-white/70">{weather.description}</p>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Feels Like</span>
          <span className="font-medium text-white">{weather.feelsLike}°F</span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Humidity</span>
          <span className="font-medium text-white">{weather.humidity}%</span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Wind</span>
          <span className="font-medium text-white">
            {weather.windSpeed} mph
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Pressure</span>
          <span className="font-medium text-white">
            {weather.pressure} hPa
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Visibility</span>
          <span className="font-medium text-white">
            {weather.visibility} mi
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-white/50">Sunrise / Sunset</span>
          <span className="font-medium text-white">
            {weather.sunrise} / {weather.sunset}
          </span>
        </div>
      </div>
    </div>
  );
}
