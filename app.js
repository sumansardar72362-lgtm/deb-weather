const geoURL = "https://geocoding-api.open-meteo.com/v1/search";
const weatherURL = "https://api.open-meteo.com/v1/forecast";
const storageKey = "deb-sardar-ridgeline-v1";
const id = (name) => document.getElementById("deb-sardar-" + name);
const form = document.querySelector("form");
const input = id("city");
const search = form.querySelector("button");
const conditions = {
  clear: ["Clear", 0],
  partly: ["Partly cloudy", 1, 2],
  overcast: ["Overcast", 3],
  fog: ["Fog", 45, 48],
  drizzle: ["Drizzle", 51, 53, 55, 56, 57],
  rain: ["Rain", 61, 63, 65, 66, 67, 80, 81, 82],
  snow: ["Snow", 71, 73, 75, 77, 85, 86],
  storm: ["Thunderstorm", 95, 96, 99],
};
function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function condition(code, day = true) {
  let icon = Object.keys(conditions).find((key) => conditions[key].includes(code)) || "unknown";
  const label = conditions[icon]?.[0] || "Unavailable";
  if (!day && code === 0) icon = "night";
  const img = element("img");
  img.src = "images/" + icon + ".png";
  img.alt = "";
  return { img, label };
}
class WeatherError extends Error {}
async function request(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new WeatherError("Weather service unavailable. Try again shortly.");
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
async function findCity(name) {
  const data = await request(geoURL + "?count=1&language=en&name=" + encodeURIComponent(name));
  if (!data.results?.length)
    throw new WeatherError("City not found. Check the spelling and try again.");
  return data.results[0];
}
async function getWeather(lat, lon) {
  const current =
    "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day";
  const daily = "temperature_2m_max,temperature_2m_min,weather_code";
  const url =
    weatherURL +
    "?latitude=" +
    lat +
    "&longitude=" +
    lon +
    "&current=" +
    current +
    "&daily=" +
    daily +
    "&timezone=auto&forecast_days=5";
  const result = await request(url);
  if (!Number.isFinite(result.current?.temperature_2m) || result.daily?.time?.length !== 5)
    throw new WeatherError("Forecast incomplete. Please try again.");
  return result;
}
const degrees = (n) => (Number.isFinite(n) ? Math.round(n) + "°" : "—");
function render(city, { current, daily }) {
  const place = element("h2", [city.name, city.country].filter(Boolean).join(", "));
  const date = new Date(current.time.slice(0, 10) + "T12:00:00");
  const stamp = date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const summary = element("div", "", "deb-sardar-condition");
  const { img, label } = condition(current.weather_code, current.is_day);
  const description = element("div");
  description.append(img, element("span", label));
  summary.append(element("strong", degrees(current.temperature_2m) + "C"), description);
  const details = element("dl");
  const fields = [
    ["Feels like", degrees(current.apparent_temperature) + "C"],
    ["Humidity", current.relative_humidity_2m + "%"],
    ["Wind", Math.round(current.wind_speed_10m) + " km/h"],
  ];
  for (const [title, value] of fields) {
    const pair = element("div");
    pair.append(element("dt", title), element("dd", value));
    details.append(pair);
  }
  id("current").replaceChildren(
    place,
    element("p", stamp + " · " + current.time.slice(11, 16)),
    summary,
    details,
  );
  const cards = daily.time.map((day, i) => {
    const card = element("article");
    const name = new Date(day + "T12:00:00").toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
    });
    const forecast = condition(daily.weather_code[i]);
    const range = element("div", "", "deb-sardar-range");
    range.append(
      element("strong", degrees(daily.temperature_2m_max[i])),
      element("span", degrees(daily.temperature_2m_min[i])),
    );
    range.setAttribute("aria-label", "High and low in Celsius");
    card.append(
      element("h3", i === 0 ? "Today" : name),
      forecast.img,
      element("p", forecast.label),
      range,
    );
    return card;
  });
  id("days").replaceChildren(...cards);
  id("outlook").hidden = false;
}
async function lookup(name) {
  if (search.disabled) return;
  if (!name) {
    id("status").textContent = "Type a city name.";
    input.focus();
    return;
  }
  if (name.length < 2 || !/[\p{L}]/u.test(name)) {
    id("status").textContent = "Enter a city name with at least two characters.";
    return;
  }
  search.disabled = true;
  search.textContent = "Loading…";
  id("status").textContent = "Loading weather for " + name + "…";
  try {
    const city = await findCity(name);
    const weather = await getWeather(city.latitude, city.longitude);
    render(city, weather);
    id("status").textContent = "";
    try {
      localStorage.setItem(storageKey, name);
    } catch {}
  } catch (error) {
    id("status").textContent =
      error instanceof WeatherError
        ? error.message
        : "Network problem. Check your connection and try again.";
  } finally {
    search.disabled = false;
    search.textContent = "Search";
  }
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  lookup(input.value.trim());
});
let start = "Kolkata";
try {
  const last = localStorage.getItem(storageKey)?.trim();
  if (last && last.length <= 85) start = last;
} catch {}
lookup(start);
