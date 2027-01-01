# Ridgeline | Live Weather Dashboard

Search for a city to see the current temperature, what it feels like, humidity, wind speed and a five-day forecast. The app remembers the last successful city search in `localStorage`.

## Weather data

JavaScript uses `fetch()` and `async/await` to look up the city's coordinates, then requests current conditions and daily highs and lows. City search and weather data come from [Open-Meteo](https://open-meteo.com/). Live results require an internet connection.

## Error handling

- Empty searches show a prompt before any request is sent.
- A search with no matches asks the visitor to check the city name.
- The app checks each HTTP response and cancels requests that take longer than 12 seconds.
- The Search button is disabled while loading and becomes available again after success or failure.

## Run locally

Open the project folder in VS Code and launch `index.html` with Live Server.

**Author** — Debendu Sardar