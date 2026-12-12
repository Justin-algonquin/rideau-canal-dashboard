# Rideau Canal Web Dashboard
CST8916 educational monitoring interface. [Live deployment](https://rideau-dashboard-justin-8916.azurewebsites.net). Displays three locations, safety badges, overall status, latest averages/min/max, reading counts and last-hour charts. Refreshes every 30 seconds. Data is simulated, not official skating advice.

## Technologies and prerequisites
Node.js 22, npm, Express, @azure/cosmos, @azure/identity, dotenv, HTML/CSS/JavaScript and Chart.js. Requires Azure CLI, a populated Cosmos DB and appropriate Cosmos DB data-plane read permissions.

## Local installation and configuration
```bash
git clone https://github.com/Justin-algonquin/rideau-canal-dashboard.git
cd rideau-canal-dashboard
npm ci
cp .env.example .env
az login
npm start
```
Set `COSMOS_ENDPOINT`, `COSMOS_DATABASE=RideauCanalDB`, `COSMOS_CONTAINER=SensorAggregations`, `PORT=3000` in `.env`. Grant the local Azure user Cosmos DB Built-in Data Reader (role ID ending in 0001). Open `http://127.0.0.1:3000` in the machine running the server. Never commit `.env` or `node_modules`.

## API endpoints
| Method and path | Description |
|---|---|
| GET / | Static dashboard |
| GET /api/latest | Latest aggregation per location |
| GET /api/history | Last-hour aggregations |

```bash
curl -s http://localhost:3000/api/latest
curl -s http://localhost:3000/api/history
```
Example response (excerpt): `{"location":"Dow's Lake","avgIceThickness":33.88,"safetyStatus":"Safe","readingCount":30}`. See [API documentation](docs/api-documentation.md) for complete fields and error behavior.

## Azure App Service deployment
The following commands describe the successful configuration. Names are globally unique where required; use your own for a new installation.
```bash
RG=CST8916-Final-RG
APP=rideau-dashboard-justin-8916
az appservice plan create -g "$RG" -n rideau-plan-8916 --location belgiumcentral --sku F1 --is-linux
az webapp create -g "$RG" --plan rideau-plan-8916 -n "$APP" --runtime 'NODE:22-lts'
APP_ID=$(az webapp identity assign -g "$RG" -n "$APP" --query principalId -o tsv)
az cosmosdb sql role assignment create -g "$RG" -a rideau-cosmos-be-8916 --role-definition-id 00000000-0000-0000-0000-000000000001 --principal-id "$APP_ID" --scope / 
az webapp config appsettings set -g "$RG" -n "$APP" --settings COSMOS_ENDPOINT=https://rideau-cosmos-be-8916.documents.azure.com:443/ COSMOS_DATABASE=RideauCanalDB COSMOS_CONTAINER=SensorAggregations SCM_DO_BUILD_DURING_DEPLOYMENT=true
git archive --format=zip --output=/tmp/rideau-dashboard.zip HEAD
az webapp deploy -g "$RG" -n "$APP" --src-path /tmp/rideau-dashboard.zip --type zip
```
Open the HTTPS site and verify both API endpoints and charts. The ZIP contains committed files only; Azure installs dependencies. `DefaultAzureCredential` uses the Azure CLI identity locally and managed identity on Azure.

## Features and code structure
`server.js` serves static files and queries Cosmos DB using parameterized, location-specific queries. `public/index.html` defines the page, `styles.css` provides responsive layout, and `app.js` fetches the two endpoints and updates cards and Chart.js charts. Safety status originates from Stream Analytics; overall status is the worst known status. Data older than 12 minutes is shown as Unknown, with Unsafe prioritized when present. The refresh interval is 30 seconds; new aggregation windows close every five minutes.

## Troubleshooting
- 503: verify Cosmos endpoint, database/container and data reader role; allow role propagation.
- Local URL not accessible: open browser inside the same VM or check `npm start` and port 3000.
- No recent data: verify simulator and Stream Analytics are running, check Cosmos DB documents.
- Charts missing: verify Chart.js CDN access and browser console.
- Azure startup issues: inspect App Service logs, runtime and build settings. Verify the ZIP contains `package.json` and `server.js` at its root.

## AI disclosure
ChatGPT drafted the API, frontend and documentation and assisted with deployment troubleshooting. Justin executed the setup and deployment, tested real pipeline outputs and captured the dashboard evidence. Review and understand the implementation before submission.
