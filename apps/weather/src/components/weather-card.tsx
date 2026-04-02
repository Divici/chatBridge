import type { ForecastDay } from "@/lib/weather-service";

interface WeatherCardProps {
  day: ForecastDay;
}

export function WeatherCard({ day }: WeatherCardProps) {
  return (
    <div className="flex min-w-[120px] flex-col items-center gap-1 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
      <span className="text-xs font-medium text-white/70">{day.date}</span>
      <span className="text-3xl">{day.icon}</span>
      <span className="text-xs text-white/80">{day.description}</span>
      <div className="flex gap-2 text-sm">
        <span className="font-semibold text-white">{day.tempHigh}°</span>
        <span className="text-white/50">{day.tempLow}°</span>
      </div>
      <div className="mt-1 flex gap-3 text-xs text-white/50">
        <span>{day.humidity}%</span>
        <span>{day.windSpeed} mph</span>
      </div>
    </div>
  );
}
