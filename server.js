require('dotenv').config();

const express = require('express');
const { CosmosClient } = require('@azure/cosmos');
const { DefaultAzureCredential } = require('@azure/identity');

const app = express();

const client = new CosmosClient({
    endpoint: process.env.COSMOS_ENDPOINT,
    aadCredentials: new DefaultAzureCredential()
});

const container = client
    .database(process.env.COSMOS_DATABASE)
    .container(process.env.COSMOS_CONTAINER);

const locations = ["Dow's Lake", "Fifth Avenue", "NAC"];

app.use(express.static('public'));

// Return the latest aggregation for each location.
app.get('/api/latest', async (req, res) => {
    try {
        const results = await Promise.all(
            locations.map(async location => {
                const { resources } = await container.items.query({
                    query: 'SELECT TOP 1 * FROM c WHERE c.location = @location ORDER BY c.windowEnd DESC',
                    parameters: [
                        { name: '@location', value: location }
                    ]
                }, { partitionKey: location }).fetchAll();

                return resources[0] || {
                    location,
                    safetyStatus: 'No data'
                };
            })
        );

        res.set('Cache-Control', 'no-store');
        res.json(results);
    } catch (error) {
        console.error(error.message);
        res.status(503).json({ error: 'Database unavailable' });
    }
});

// Return historical aggregations from the last hour.
app.get('/api/history', async (req, res) => {
    try {
        const cutoff = new Date(
            Date.now() - 3600000
        ).toISOString();

        const results = await Promise.all(
            locations.map(async location => {
                const { resources } = await container.items.query({
                    query: 'SELECT * FROM c WHERE c.location = @location AND c.windowEnd >= @cutoff ORDER BY c.windowEnd ASC',
                    parameters: [
                        { name: '@location', value: location },
                        { name: '@cutoff', value: cutoff }
                    ]
                }, { partitionKey: location }).fetchAll();

                return resources;
            })
        );

        res.set('Cache-Control', 'no-store');
        res.json(results.flat());
    } catch (error) {
        console.error(error.message);
        res.status(503).json({ error: 'Database unavailable' });
    }
});

app.listen(process.env.PORT || 3000, () => {
    console.log('Rideau Canal Dashboard is running');
});
