const API_KEY = process.env.OPENWEATHERMAP_API_KEY;
const BASE_URL = "https://api.openweathermap.org/data/2.5";

export interface WeatherData {
  location: string;
  country: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  description: string;
  icon: string;
  windSpeed: number;
  pressure: number;
  visibility: number;
  sunrise: string;
  sunset: string;
}

export interface ForecastDay {
  date: string;
  tempHigh: number;
  tempLow: number;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
}

function getWeatherEmoji(iconCode: string): string {
  const prefix = iconCode.slice(0, 2);
  switch (prefix) {
    case "01":
      return "\u2600\uFE0F";
    case "02":
      return "\u{1F324}\uFE0F";
    case "03":
      return "\u2601\uFE0F";
    case "04":
      return "\u2601\uFE0F";
    case "09":
      return "\u{1F326}\uFE0F";
    case "10":
      return "\u{1F327}\uFE0F";
    case "11":
      return "\u26C8\uFE0F";
    case "13":
      return "\u{1F328}\uFE0F";
    case "50":
      return "\u{1F32B}\uFE0F";
    default:
      return "\u{1F324}\uFE0F";
  }
}

function formatTime(timestamp: number, timezoneOffset: number): string {
  const date = new Date((timestamp + timezoneOffset) * 1000);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}

function getMockWeatherData(): WeatherData {
  return {
    location: "San Francisco",
    country: "US",
    temperature: 62,
    feelsLike: 59,
    humidity: 72,
    description: "Partly Cloudy",
    icon: "\u{1F324}\uFE0F",
    windSpeed: 12,
    pressure: 1013,
    visibility: 10,
    sunrise: "6:45 AM",
    sunset: "7:30 PM",
  };
}

function getMockForecastData(): ForecastDay[] {
  const today = new Date();
  return Array.from({ length: 5 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() + i + 1);
    const descriptions = [
      "Sunny",
      "Partly Cloudy",
      "Cloudy",
      "Light Rain",
      "Clear",
    ];
    const icons = [
      "\u2600\uFE0F",
      "\u{1F324}\uFE0F",
      "\u2601\uFE0F",
      "\u{1F327}\uFE0F",
      "\u2600\uFE0F",
    ];
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      tempHigh: 65 - i * 2,
      tempLow: 52 - i,
      description: descriptions[i],
      icon: icons[i],
      humidity: 60 + i * 3,
      windSpeed: 8 + i,
    };
  });
}

export async function getCurrentWeather(
  location: string
): Promise<WeatherData> {
  if (!API_KEY) {
    return getMockWeatherData();
  }

  const url = `${BASE_URL}/weather?q=${encodeURIComponent(location)}&appid=${API_KEY}&units=imperial`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `OpenWeatherMap API error (${response.status}): ${errorBody}`
    );
  }

  const data = await response.json();

  return {
    location: data.name,
    country: data.sys.country,
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    description: data.weather[0].description
      .split(" ")
      .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    icon: getWeatherEmoji(data.weather[0].icon),
    windSpeed: Math.round(data.wind.speed),
    pressure: data.main.pressure,
    visibility: Math.round(data.visibility / 1609.34), // meters to miles
    sunrise: formatTime(data.sys.sunrise, data.timezone),
    sunset: formatTime(data.sys.sunset, data.timezone),
  };
}

export async function getForecast(location: string): Promise<ForecastDay[]> {
  if (!API_KEY) {
    return getMockForecastData();
  }

  const url = `${BASE_URL}/forecast?q=${encodeURIComponent(location)}&appid=${API_KEY}&units=imperial`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `OpenWeatherMap API error (${response.status}): ${errorBody}`
    );
  }

  const data = await response.json();

  // Group forecast entries by day and extract daily high/low
  const dailyMap = new Map<
    string,
    { temps: number[]; entries: Array<Record<string, unknown>> }
  >();

  for (const entry of data.list) {
    const date = new Date(entry.dt * 1000);
    const dayKey = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

    if (!dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, { temps: [], entries: [] });
    }
    const day = dailyMap.get(dayKey)!;
    day.temps.push(entry.main.temp);
    day.entries.push(entry);
  }

  const forecast: ForecastDay[] = [];
  for (const [date, { temps, entries }] of dailyMap) {
    if (forecast.length >= 5) break;

    // Use midday entry for description/icon, or the first one
    const midEntry =
      entries.find((e: Record<string, unknown>) => {
        const dt = new Date((e.dt as number) * 1000);
        return dt.getHours() >= 11 && dt.getHours() <= 14;
      }) || entries[0];

    const weather = (
      midEntry.weather as Array<{ description: string; icon: string }>
    )[0];

    forecast.push({
      date,
      tempHigh: Math.round(Math.max(...temps)),
      tempLow: Math.round(Math.min(...temps)),
      description: weather.description
        .split(" ")
        .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      icon: getWeatherEmoji(weather.icon),
      humidity: (midEntry.main as { humidity: number }).humidity,
      windSpeed: Math.round((midEntry.wind as { speed: number }).speed),
    });
  }

  return forecast;
}
