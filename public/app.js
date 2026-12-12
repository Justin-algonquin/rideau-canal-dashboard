const locations = ["Dow's Lake", "Fifth Avenue", "NAC"];
const colors = ['#168aad', '#d97706', '#dc2626'];
const charts = {};

function format(value, unit) {
    return typeof value === 'number'
        ? value.toFixed(2) + ' ' + unit
        : 'N/A';
}

function getStatus(data) {
    if (!data.windowEnd ||
        Date.now() - Date.parse(data.windowEnd) > 720000) {
        return 'Unknown';
    }

    return ['Safe', 'Caution', 'Unsafe'].includes(data.safetyStatus)
        ? data.safetyStatus
        : 'Unknown';
}

function renderCards(data) {
    const cards = document.getElementById('cards');
    cards.replaceChildren();

    data.forEach(sensor => {
        const status = getStatus(sensor);
        const card = document.createElement('article');

        const heading = document.createElement('h2');
        heading.textContent = sensor.location;
        card.appendChild(heading);

        card.insertAdjacentHTML('beforeend', `
            <span class="status ${status.toLowerCase()}">
                ${status}
            </span>

            <div class="metrics">
                <div class="metric">
                    <small>Average Ice Thickness</small>
                    <strong>${format(sensor.avgIceThickness, 'cm')}</strong>
                    <p>Min: ${format(sensor.minIceThickness, 'cm')}</p>
                    <p>Max: ${format(sensor.maxIceThickness, 'cm')}</p>
                </div>

                <div class="metric">
                    <small>Surface Temperature</small>
                    <strong>${format(sensor.avgSurfaceTemperature, '°C')}</strong>
                    <p>Min: ${format(sensor.minSurfaceTemperature, '°C')}</p>
                    <p>Max: ${format(sensor.maxSurfaceTemperature, '°C')}</p>
                </div>

                <div class="metric">
                    <small>Maximum Snow</small>
                    <strong>${format(sensor.maxSnowAccumulation, 'cm')}</strong>
                </div>

                <div class="metric">
                    <small>External Temperature</small>
                    <strong>${format(sensor.avgExternalTemperature, '°C')}</strong>
                </div>
            </div>
        `);

        const details = document.createElement('p');
        details.textContent =
            'Readings: ' + (sensor.readingCount ?? 0);

        const time = document.createElement('small');
        time.textContent = sensor.windowEnd
            ? 'Window: ' + new Date(sensor.windowEnd).toLocaleString()
            : 'No measurements available';

        card.append(details, time);
        cards.appendChild(card);
    });

    const statuses = data.map(getStatus);

    const overall = statuses.includes('Unsafe')
        ? 'Unsafe'
        : statuses.includes('Unknown') || data.length !== 3
        ? 'Unknown'
        : statuses.includes('Caution')
        ? 'Caution'
        : 'Safe';

    const badge = document.getElementById('overall');
    badge.textContent = overall;
    badge.className = 'status ' + overall.toLowerCase();
}

function renderChart(id, field, history, unit) {
    const times = [...new Set(
        history.map(item => item.windowEnd)
    )].sort();

    const datasets = locations.map((location, index) => ({
        label: location,
        data: times.map(time =>
            history.find(item =>
                item.location === location &&
                item.windowEnd === time
            )?.[field] ?? null
        ),
        borderColor: colors[index],
        backgroundColor: colors[index],
        tension: 0.3,
        spanGaps: false
    }));

    const data = {
        labels: times.map(time =>
            new Date(time).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            })
        ),
        datasets
    };

    if (charts[id]) {
        charts[id].data = data;
        charts[id].update();
    } else {
        charts[id] = new Chart(document.getElementById(id), {
            type: 'line',
            data,
            options: {
                responsive: true,
                animation: false,
                scales: {
                    y: {
                        title: {
                            display: true,
                            text: unit
                        }
                    }
                }
            }
        });
    }
}

let refreshing = false;

async function refreshDashboard() {
    if (refreshing) return;
    refreshing = true;

    try {
        const responses = await Promise.all([
            fetch('/api/latest', { cache: 'no-store' }),
            fetch('/api/history', { cache: 'no-store' })
        ]);

        if (responses.some(response => !response.ok)) {
            throw new Error('API unavailable');
        }

        const [latest, history] = await Promise.all(
            responses.map(response => response.json())
        );

        renderCards(latest);

        renderChart('iceChart', 'avgIceThickness', history, 'cm');
        renderChart('tempChart', 'avgSurfaceTemperature', history, '°C');

        document.getElementById('updated').textContent =
            'Last refreshed: ' + new Date().toLocaleTimeString();

        document.getElementById('error').textContent = '';

    } catch (error) {
        document.getElementById('error').textContent =
            'Unable to refresh dashboard. Data may be stale.';

        const badge = document.getElementById('overall');
        badge.textContent = 'Unavailable';
        badge.className = 'status unknown';

        console.error(error);
    } finally {
        refreshing = false;
    }
}

refreshDashboard();
setInterval(refreshDashboard, 30000);
