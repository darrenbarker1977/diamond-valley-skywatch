# Hourly cloud cover in the reading view

The shared full-screen forecast reader now shows Time, Cloud, Temp, Wind and Feels for the seven local hours from 6 p.m. through next-day midnight. Home and every Forecast day use the same reader and hourly payload. The table remains five compact columns on small phones, with existing close/Back behaviour, source age, wind chill and red night mode.

`temperatureHours()` adds `cloudCover` and `cloudSource` from the exact matching `lastWeatherData.hourly.cloud_cover` index. Values must be finite numbers between 0 and 100. Missing hours, invalid percentages and older payloads without these fields show an unavailable dash. The actual next calendar day supplies midnight; the evening mean, cloud artwork and official condition wording never fill missing percentages.

Cloud uses the selected-place numerical hourly forecast already used by the app: Canadian GEM through Open-Meteo where supplied, otherwise Open-Meteo. Environment Canada retains its existing priority for actual hourly temperature and wind. The new column has its own source credit so a model percentage is not attributed to a qualitative official condition. Forecast retrieval, coordinates, timezone rules, weather thresholds and cached-data age handling are unchanged.

Browser checks cover Home and standalone Forecast, selected-day updates, actual next-day midnight, an open-reader refresh, missing/invalid values, official/model source separation, red mode and a 320-pixel phone layout. The existing reading-view navigation checks remain in the test suite.
