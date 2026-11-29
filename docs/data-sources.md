# BreatheWise AI — Data Sources, Standards & Methodology

## 1. External APIs (HTTPS, Keyless)

- **Open-Meteo Air Quality API:** `https://air-quality-api.open-meteo.com/v1/air-quality`
  - Retrieves `us_aqi`, `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, and `ozone` (current + 4-day hourly forecast).
- **Open-Meteo Weather API:** `https://api.open-meteo.com/v1/forecast`
  - Retrieves `temperature_2m`, `wind_speed_10m`, and `boundary_layer_height` for thermal inversion risk estimation.
- **Open-Meteo Geocoding API:** `https://geocoding-api.open-meteo.com/v1/search`
  - Provides city search autocomplete with `region`, `country`, `timezone`, and coordinates.

> **Model Limitation:** Open-Meteo provides regional atmospheric model estimates, not guaranteed street-level or indoor sensor measurements. Missing (`null`) pollutant values are displayed as `N/A` rather than fabricated.

---

## 2. US AQI Standard vs. India CPCB AQI

BreatheWise AI consistently uses **US AQI (0–500)** categories:

- `0–50`: Good
- `51–100`: Moderate
- `101–150`: Unhealthy for Sensitive Groups
- `151–200`: Unhealthy
- `201–300`: Very Unhealthy
- `301+`: Hazardous

US AQI is **never** presented as India's CPCB National Air Quality Index, which uses different pollutant breakpoints and 24-hour averaging. Links to [https://cpcb.nic.in/](https://cpcb.nic.in/) are provided directly in the UI.

---

## 3. Emission Factors & Exposure Proxies

- **Emission Factors (`src/data/knowledge-base/emission-factors.ts`, v2024.1):**
  - Based on UK DESNZ / DEFRA 2024 GHG Conversion Factors, IEA Grid Electricity Intensity, and European Cyclists' Federation lifecycle estimates.
  - Separates `directTailpipeKgPerUnit` from `upstreamLifecycleKgPerUnit`.
  - Vehicle-km factors divide by `occupancy >= 1`; passenger-km factors do not.
- **Ambient Exposure-Time Proxy:** `PM2.5 (µg/m³) × outdoor duration (hours)` in `µg·h/m³`. Clearly labeled as a simplified environmental proxy, not inhaled dose, indoor exposure, or medical risk.
- **Indoor Air Data Integrity:** Indoor AQI is never derived from outdoor AQI; unmeasured homes explicitly display `"Indoor air quality not measured."`.
