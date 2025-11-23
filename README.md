# Public Transport Route Finder

A full-stack web application for finding and comparing public transport routes between two locations. Built with Node.js + Express backend and vanilla HTML/CSS/JavaScript frontend.

## Features

- 🗺️ **Route Search**: Find multiple routes between origin and destination coordinates
- ⏱️ **Duration & Distance**: View travel time and distance for each route
- 🔄 **Sorting & Filtering**: Sort routes by duration or distance
- 🎯 **Real-time Results**: Get instant route results with detailed instructions
- 🔒 **API Key Protection**: Backend proxy keeps external API keys secure
- 📱 **Responsive Design**: Works on desktop, tablet, and mobile devices
- ⚖️ **Load Balanced**: Deployable across multiple web servers with load balancing

## Project Structure

```
Public_Transport_Route_Finder/
├── backend/
│   ├── app.js                 # Express server
│   ├── package.json           # Dependencies
│   ├── .env.example           # Environment template
│   └── .env                   # (Local only, not committed)
├── frontend/
│   ├── index.html             # Main UI
│   ├── style.css              # Styling
│   └── script.js              # Client logic
├── .gitignore
├── README.md
└── deployment/                # (Added during deployment phase)
    ├── nginx.conf
    ├── systemd-service.conf
    └── lb-config.conf
```

## Prerequisites

- Node.js 14+ and npm
- External transit API key (e.g., OpenRouteService, Google Maps, etc.)
- Git

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/Public_Transport_Route_Finder.git
cd Public_Transport_Route_Finder
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and add your transit API key:

```
PORT=5000
TRANSIT_API_KEY=your_actual_api_key_here
TRANSIT_API_URL=https://api.openrouteservice.org/v2/directions/foot
NODE_ENV=development
```

Start the backend:

```bash
npm start
# Or with nodemon for development:
npm run dev
```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

Open a new terminal and serve the frontend:

```bash
cd frontend
# Using Python 3
python -m http.server 8000

# Or using Node.js http-server (if installed)
npx http-server -p 8000
```

Visit `http://localhost:8000` in your browser.

## API Documentation

### GET `/api/route`

Find routes between two coordinates.

**Query Parameters:**
- `from` (required): Origin coordinates as `lat,lng` (e.g., `40.7128,-74.0060`)
- `to` (required): Destination coordinates as `lat,lng` (e.g., `40.7580,-73.9855`)
- `mode` (optional): Transport mode - `transit`, `walking`, or `cycling` (default: `transit`)

**Response:**

```json
{
  "success": true,
  "from": { "lat": 40.7128, "lng": -74.0060 },
  "to": { "lat": 40.7580, "lng": -73.9855 },
  "mode": "transit",
  "routes": [
    {
      "distance": 2500,
      "duration": 1200,
      "geometry": "...",
      "legs": [...]
    }
  ]
}
```

**Error Response:**

```json
{
  "error": "Missing required parameters: from and to"
}
```

## Testing

### Local Testing

1. Start both backend and frontend
2. Enter coordinates in the form (default examples provided):
   - Origin: New York (40.7128, -74.0060)
   - Destination: Times Square (40.7580, -73.9855)
3. Click "Find Route"
4. Test sorting and filtering options

### Example curl request:

```bash
curl "http://localhost:5000/api/route?from=40.7128,-74.0060&to=40.7580,-73.9855&mode=transit"
```

## Deployment

### Web Servers (Web01 & Web02)

1. **Install dependencies:**

```bash
sudo apt update
sudo apt install -y nginx nodejs npm git
```

2. **Clone repository:**

```bash
git clone https://github.com/YOUR_USERNAME/Public_Transport_Route_Finder.git /var/www/routefinder
cd /var/www/routefinder/backend
npm install
cp .env.example .env
# Add API key to .env
```

3. **Create systemd service** (`/etc/systemd/system/routefinder-backend.service`):

```ini
[Unit]
Description=Public Transport Route Finder Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/routefinder/backend
ExecStart=/usr/bin/node /var/www/routefinder/backend/app.js
Environment=NODE_ENV=production
Environment=PORT=5000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable routefinder-backend
sudo systemctl start routefinder-backend
```

4. **Configure Nginx** (`/etc/nginx/sites-available/routefinder`):

```nginx
server {
    listen 80;
    server_name _;

    root /var/www/routefinder/frontend;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable and restart:

```bash
sudo ln -s /etc/nginx/sites-available/routefinder /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Load Balancer (Lb01)

1. **Install Nginx:**

```bash
sudo apt install -y nginx
```

2. **Configure load balancer** (`/etc/nginx/sites-available/routefinder-lb`):

```nginx
upstream routefinder_upstream {
    server WEB01_IP:80;
    server WEB02_IP:80;
}

server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://routefinder_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

3. **Enable HTTPS** (optional but recommended):

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## Security Considerations

- ✅ **API Key Protection**: External API keys are stored server-side in `.env`, never exposed to client
- ✅ **CORS Configuration**: Backend allows requests from trusted origins only
- ✅ **Input Validation**: All coordinates and parameters are validated before use
- ✅ **Error Handling**: Sensitive errors are hidden from clients in production
- ✅ **HTTPS**: Use SSL certificates on load balancer for encryption in transit
- ⚠️ **Rate Limiting**: Consider adding rate limiting for production deployments
- ⚠️ **Authentication**: Future versions should include user authentication if needed

## Challenges & Solutions

| Challenge | Solution |
|-----------|----------|
| API key exposure | Use backend proxy to hide keys from client |
| Coordinate format errors | Validate input format on both client and server |
| Route accuracy | Use trusted transit APIs (OpenRouteService, Google Maps) |
| Performance | Cache results and optimize API calls |
| Load balancing | Use Nginx upstream for traffic distribution |
| HTTPS setup | Use Let's Encrypt via Certbot |

## Credits

- **Backend**: Node.js + Express.js
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **Routing API**: OpenRouteService, Google Maps, or similar
- **Infrastructure**: Nginx, Ubuntu, systemd
- **Load Balancing**: Nginx upstream

## Future Enhancements

- [ ] Real-time transit tracking
- [ ] Multiple route optimization
- [ ] User accounts and saved routes
- [ ] Mobile app (React Native / Flutter)
- [ ] Database integration for history
- [ ] Advanced filtering (transfers, price, etc.)
- [ ] Integration with multiple transit APIs
- [ ] Real-time traffic updates

## License

ISC

## Support

For issues or questions, open an issue on GitHub or contact the development team.

---

**Last Updated**: November 2025
