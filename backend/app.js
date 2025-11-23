const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
// OSRM doesn't require an API key - it's open source and free
const OSRM_API_URL = 'http://router.project-osrm.org';

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', server: process.env.SERVER_NAME || 'unknown' });
});

// API Route endpoint
app.get('/api/route', async (req, res) => {
  try {
    const { from, to, mode } = req.query;

    // Validate inputs
    if (!from || !to) {
      return res.status(400).json({
        error: 'Missing required parameters: from and to (format: lat,lng)'
      });
    }

    const fromCoords = from.split(',').map(Number);
    const toCoords = to.split(',').map(Number);

    if (
      fromCoords.length !== 2 || toCoords.length !== 2 ||
      isNaN(fromCoords[0]) || isNaN(fromCoords[1]) ||
      isNaN(toCoords[0]) || isNaN(toCoords[1])
    ) {
      return res.status(400).json({
        error: 'Invalid coordinates format. Use: lat,lng'
      });
    }

    // Call OSRM API (free, no key required)
    // OSRM expects coordinates as: lon,lat;lon,lat
    const coordinates = `${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}`;
    const externalResponse = await axios.get(
      `${OSRM_API_URL}/route/v1/foot/${coordinates}`,
      {
        params: {
          overview: 'full',
          steps: 'true',
          geometries: 'geojson'
        }
      }
    );

    // Extract and format route data from OSRM
    const routes = externalResponse.data.routes.map(route => ({
      distance: route.distance, // in meters
      duration: route.duration, // in seconds
      geometry: route.geometry,
      legs: route.legs || []
    }));

    res.json({
      success: true,
      from: { lat: fromCoords[0], lng: fromCoords[1] },
      to: { lat: toCoords[0], lng: toCoords[1] },
      mode: mode || 'transit',
      routes: routes
    });

  } catch (error) {
    console.error('Error fetching route:', error.message);
    res.status(500).json({
      error: 'Failed to fetch route',
      details: error.message
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
