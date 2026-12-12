# Dashboard REST API
Base URLs: `http://localhost:3000` locally and `https://rideau-dashboard-justin-8916.azurewebsites.net` on Azure. Endpoints return JSON; no client login is implemented for this educational dashboard. Database access is authenticated server-side through Azure Identity.

## GET /api/latest
Returns an array with one latest record per configured location. No parameters. If a location has no document, its object contains `location` and `safetyStatus: "No data"`.

## GET /api/history
Returns an array of aggregation documents for the last hour, using `windowEnd` and sorting each location ascending. No parameters. Empty results return `[]`.

## Example response
Illustrative single record in the response array (Cosmos system metadata omitted):
```json
[
  {
    "id": "Dow's Lake-2026-12-12T19:20:00.0000000Z",
    "location": "Dow's Lake",
    "windowEnd": "2026-12-12T19:20:00.0000000Z",
    "avgIceThickness": 33.88,
    "minIceThickness": 33.04,
    "maxIceThickness": 34.79,
    "avgSurfaceTemperature": -5.03,
    "minSurfaceTemperature": -5.50,
    "maxSurfaceTemperature": -4.58,
    "maxSnowAccumulation": 4.74,
    "avgExternalTemperature": -7.95,
    "readingCount": 30,
    "safetyStatus": "Safe"
  }
]
```
Ice and snow are in cm, temperatures in °C, timestamps UTC, count integer. The actual backend returns full Cosmos documents, including service metadata such as `_rid`, `_etag`, `_ts`, `_self` and `_attachments`. These are not used by the dashboard; a production API should project only required fields.

## Status codes
- 200: successful JSON response.
- 503: database unavailable; body `{"error":"Database unavailable"}`.

Successful responses use `Cache-Control: no-store`. The frontend polls both endpoints every 30 seconds. The API is read-only. No secrets are sent to the browser.
