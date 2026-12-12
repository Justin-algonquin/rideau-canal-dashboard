# Rideau Canal dashboard

The Node.js/Express server reads five-minute aggregates from Azure Cosmos DB. Its browser interface displays three station cards, an overall status and Chart.js trends for ice thickness and surface temperature over the last hour. It refreshes every 30 seconds.

## Run locally

1. Install Node.js and npm compatible with the dependencies in `package-lock.json`. Run `npm ci` from the repository root.
2. Copy `.env.example` to `.env`. Set `COSMOS_ENDPOINT` to the account endpoint, `COSMOS_DATABASE` to `RideauCanalDB`, and `COSMOS_CONTAINER` to `SensorAggregations`.
3. Authenticate with an identity that can read the container through Cosmos DB's data plane. For local development, a signed-in Azure CLI user can be used by `DefaultAzureCredential`.
4. Run `npm start` and open [the local dashboard](http://localhost:3000). The server uses `PORT` when supplied and defaults to 3000.

## API

| Request | Response |
|---|---|
| `GET /api/latest` | One latest document per station, ordered by configured station. A station with no document returns its location and a `No data` status. |
| `GET /api/history` | Documents from the last hour, grouped by station and ordered by window end within each group. |

For example, open [latest](http://localhost:3000/api/latest) or [history](http://localhost:3000/api/history) while the server runs. An empty history returns `[]`. A database error returns HTTP 503 with `{"error":"Database unavailable"}`.

## Deploy to App Service

1. Configure a Node.js App Service with a runtime compatible with the locked dependencies. Enable a managed identity and grant it a Cosmos DB data-plane role that can read the target container.
2. Set the three Cosmos environment variables in the app settings. Deploy this repository with package installation enabled and use `npm start` as the startup command.
3. Open [the deployed dashboard](https://rideau-dashboard-justin-8916.azurewebsites.net) and inspect both API routes. If either returns 503, check the endpoint, database, container, network access and the identity's data permissions.

## Reading the display

A missing window or a window older than 12 minutes yields Unknown. For the overall badge, Unsafe takes precedence over Unknown, followed by Caution and Safe. On a failed refresh the page marks the overall status Unavailable. If readings appear unchanged, compare the last refresh time with the five-minute window end.

ChatGPT drafted this guide from the server and browser source.
