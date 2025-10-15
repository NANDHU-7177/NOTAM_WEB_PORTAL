// API endpoints and key - replace with your real key
const AIRPORTS_API_KEY = 'YOUR_API_NINJAS_API_KEY';
const AIRPORTS_API_URL = 'https://api.api-ninjas.com/v1/airports?icao=';
const NOTAM_API_URL = 'https://api.sampleapis.com/aviation/notams?icao=';

// Populate datalist common ICAOs
const TOP_10_ICAOS = ['KJFK', 'KLAX', 'VOBL', 'VOMM', 'EGLL', 'EDDF'];
const datalist = document.getElementById('icaoOptions');
TOP_10_ICAOS.forEach(code => {
  let opt = document.createElement('option');
  opt.value = code;
  datalist.appendChild(opt);
});

// Initialize Leaflet map
let map = L.map('map').setView([20, 0], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let airportMarker = null;
let notamMarkers = [];

// Fetch airport data
async function fetchAirport(icao) {
  try {
    const response = await fetch(`${AIRPORTS_API_URL}${icao}`, { headers: { 'X-Api-Key': AIRPORTS_API_KEY } });
    if (!response.ok) throw new Error('Airport data fetch failed');
    const data = await response.json();
    if (!data.length) throw new Error('No airport info found');
    return data[0];
  } catch (err) {
    alert(err.message);
    return null;
  }
}

// Fetch NOTAMs for airport
async function fetchNotams(icao) {
  try {
    const res = await fetch(`${NOTAM_API_URL}${icao}`);
    if (!res.ok) throw new Error('NOTAMs fetch failed');
    return await res.json();
  } catch {
    return [];
  }
}

// Add markers for NOTAM locations with popup info
function addNotamMarkers(notams) {
  // Clear previous markers
  notamMarkers.forEach(m => map.removeLayer(m));
  notamMarkers = [];

  notams.forEach(n => {
    // For demo: random coords near airport, ideally use real NOTAM coord if available
    const latOffset = (Math.random() - 0.5) * 0.1;
    const lngOffset = (Math.random() - 0.5) * 0.1;
    const lat = airportMarker.getLatLng().lat + latOffset;
    const lng = airportMarker.getLatLng().lng + lngOffset;

    const marker = L.marker([lat, lng]).addTo(map);
    marker.bindPopup(`<b>Category:</b> ${n.category}<br/><b>Status:</b> ${n.status}<br/><b>Description:</b> ${n.description}`);
    notamMarkers.push(marker);
  });
}

// Update airport marker and zoom map
function updateAirportMarker(airport) {
  if (airportMarker) map.removeLayer(airportMarker);
  airportMarker = L.marker([airport.latitude, airport.longitude]).addTo(map)
    .bindPopup(`${airport.name} (${airport.icao})`).openPopup();
  map.setView([airport.latitude, airport.longitude], 11);
}

document.getElementById('searchBtn').addEventListener('click', async () => {
  const icao = document.getElementById('icaoInput').value.trim().toUpperCase();
  if (!icao) {
    alert('Please enter a valid ICAO code');
    return;
  }

  const airport = await fetchAirport(icao);
  if (!airport) return;
  updateAirportMarker(airport);

  const notams = await fetchNotams(icao);
  addNotamMarkers(notams);

  // Show summary info
  const mapInfo = document.getElementById('mapInfo');
  mapInfo.textContent = `Found ${notams.length} NOTAMs for ${icao}`;
});
