const API_BASE_URL = '/api'; // Will work with both local and proxied backends

let allRoutes = [];

// DOM Elements
const routeForm = document.getElementById('routeForm');
const originInput = document.getElementById('origin');
const destinationInput = document.getElementById('destination');
const modeSelect = document.getElementById('mode');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const resultsDiv = document.getElementById('results');
const routesListDiv = document.getElementById('routesList');
const sortBySelect = document.getElementById('sortBy');

// Event Listeners
routeForm.addEventListener('submit', handleSearch);
sortBySelect.addEventListener('change', handleSort);

async function handleSearch(e) {
    e.preventDefault();

    const from = originInput.value.trim();
    const to = destinationInput.value.trim();
    const mode = modeSelect.value;

    // Clear previous results
    errorDiv.style.display = 'none';
    resultsDiv.style.display = 'none';
    allRoutes = [];

    // Show loading
    loadingDiv.style.display = 'block';

    try {
        const response = await fetch(
            `${API_BASE_URL}/route?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&mode=${mode}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to fetch route');
        }

        allRoutes = data.routes || [];

        if (allRoutes.length === 0) {
            showError('No routes found for the given coordinates.');
            return;
        }

        displayRoutes(allRoutes);
        resultsDiv.style.display = 'block';

    } catch (error) {
        showError(error.message);
    } finally {
        loadingDiv.style.display = 'none';
    }
}

function displayRoutes(routes) {
    routesListDiv.innerHTML = '';

    routes.forEach((route, index) => {
        const durationMinutes = Math.round(route.duration / 60);
        const distanceKm = (route.distance / 1000).toFixed(2);

        const routeCard = document.createElement('div');
        routeCard.className = 'route-card';
        routeCard.innerHTML = `
            <div class="route-header">
                <span class="route-title">Route ${index + 1}</span>
                <span class="route-badge">${durationMinutes} min</span>
            </div>
            <div class="route-details">
                <div class="detail-item">
                    <span class="detail-label">Duration</span>
                    <span class="detail-value">${durationMinutes} minutes</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Distance</span>
                    <span class="detail-value">${distanceKm} km</span>
                </div>
            </div>
            <div class="route-instructions">
                <h4 style="margin-bottom: 10px; color: #333;">Instructions:</h4>
                ${formatInstructions(route.legs || [])}
            </div>
        `;

        routesListDiv.appendChild(routeCard);
    });
}

function formatInstructions(legs) {
    if (!legs || legs.length === 0) {
        return '<div class="instruction">No detailed instructions available</div>';
    }

    return legs
        .map((leg, i) => {
            const distance = (leg.distance / 1000).toFixed(2);
            const duration = Math.round(leg.duration / 60);
            return `
                <div class="instruction">
                    <strong>Step ${i + 1}:</strong> Travel ${distance} km in ${duration} min
                </div>
            `;
        })
        .join('');
}

function handleSort(e) {
    const sortBy = e.target.value;

    allRoutes.sort((a, b) => {
        if (sortBy === 'duration') {
            return a.duration - b.duration;
        } else if (sortBy === 'distance') {
            return a.distance - b.distance;
        }
        return 0;
    });

    displayRoutes(allRoutes);
}

function showError(message) {
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

// Auto-fill with example coordinates on page load
window.addEventListener('load', () => {
    originInput.value = '40.7128,-74.0060'; // New York
    destinationInput.value = '40.7580,-73.9855'; // Times Square
});
