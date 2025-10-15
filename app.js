// ==================================================================
// Initialization and Constants
// ==================================================================
const db = firebase.firestore();
const AIRPORTS_API_KEY = 'YOUR_API_NINJAS_API_KEY';
const AIRPORTS_API_URL = 'https://api.api-ninjas.com/v1/airports?icao=';
const NOTAM_API_URL = 'https://api.sampleapis.com/aviation/notams?icao=';

const TOP_10_ICAO_CODES = ["KJFK","EGLL","ZBAA","RJTT","LFPG","YSSY","OMDB","RJAA","KLAX","EDDF"];

const HARDCODED_AIRPORTS = {
  VOBL: { name: "Kempegowda International Airport", city: "Bangalore", country: "India", icao: "VOBL", latitude: 13.1986, longitude: 77.7066, rating: 4.3, description: "Major international airport - busy with full utilities and good runway lighting." },
  VOMM: { name: "Chennai International Airport", city: "Chennai", country: "India", icao: "VOMM", latitude: 12.990005, longitude: 80.169296, rating: 4.0, description: "Primary airport serving Chennai, well equipped and well maintained." }
};

// ==================================================================
// Utility Functions
// ==================================================================

function getUID() {
  return (firebase.auth().currentUser || {}).uid;
}

function showLoading() {
  const spinner = document.getElementById('loadingSpinner');
  if (spinner) spinner.style.display = 'block';
}

function hideLoading() {
  const spinner = document.getElementById('loadingSpinner');
  if (spinner) spinner.style.display = 'none';
}

function showError(msg) {
  alert(msg);
}

function debounce(fn, delay = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function populateIcaoDropdown() {
  const selects = document.querySelectorAll("select#airportCode, input#icaoInput, input#filterAirportInput");
  selects.forEach(select => {
    if (select.tagName.toLowerCase() === 'select') {
      select.innerHTML = "";
      TOP_10_ICAO_CODES.forEach(code => {
        const opt = document.createElement("option");
        opt.value = code;
        opt.textContent = code;
        select.appendChild(opt);
      });
    } else if (select.tagName.toLowerCase() === 'input' && select.list) {
      const list = document.getElementById(select.getAttribute('list'));
      if (list) {
        list.innerHTML = "";
        TOP_10_ICAO_CODES.forEach(code => {
          const opt = document.createElement("option");
          opt.value = code;
          list.appendChild(opt);
        });
      }
    }
  });
}

// ==================================================================
// Fetch NOTAMs and Airport Data
// ==================================================================

async function fetchNotams(icao) {
  try {
    showLoading();
    const response = await fetch(`${NOTAM_API_URL}${icao}`);
    if (!response.ok) throw new Error("Failed to fetch NOTAMs");
    const data = await response.json();
    hideLoading();
    return data.length > 0 ? data.map(n => ({
      ...n,
      status: Math.random() > 0.5 ? "Active" : "Inactive",
      description: n.text || "No description"
    })) : [];
  } catch (err) {
    hideLoading();
    showError(err.message);
    return [
      { id: "demo01", airportCode: icao, category: "Runway", description: "Runway closure 12:00-17:00", status: "Active" },
      { id: "demo02", airportCode: icao, category: "Equipment", description: "ILS functionality impaired", status: "Inactive" }
    ];
  }
}

async function fetchAirportData(icaoOrName) {
  if (HARDCODED_AIRPORTS[icaoOrName]) return HARDCODED_AIRPORTS[icaoOrName];
  if (!/^[A-Z]{4}$/.test(icaoOrName)) {
    for (const code in HARDCODED_AIRPORTS) {
      const a = HARDCODED_AIRPORTS[code];
      if ((a.name && a.name.toLowerCase().includes(icaoOrName.toLowerCase())) ||
          (a.city && a.city.toLowerCase().includes(icaoOrName.toLowerCase())))
        return a;
    }
    return null;
  }
  try {
    showLoading();
    const response = await fetch(`${AIRPORTS_API_URL}${icaoOrName}`, { headers: { 'X-Api-Key': AIRPORTS_API_KEY } });
    if (!response.ok) throw new Error("Failed to fetch airport data");
    const data = await response.json();
    hideLoading();
    if (data.length > 0) {
      return {
        name: data[0].name,
        city: data[0].city,
        country: data[0].country,
        icao: data[0].icao,
        latitude: data[0].latitude,
        longitude: data[0].longitude,
        elevation_ft: data[0].elevation_ft,
        rating: 4.0,
        description: [data[0].type, data[0].region, data[0].icao].filter(Boolean).join(', ')
      };
    }
    return null;
  } catch (err) {
    hideLoading();
    showError(err.message);
    return null;
  }
}

// ==================================================================
// Firebase Bookmarks CRUD and Notifications
// ==================================================================

function addBookmarkToFirestore(notam) {
  const uid = getUID();
  if (!uid) return;
  db.collection('users').doc(uid).collection('bookmarks').doc(notam._id).set(notam);
}

function removeBookmarkFromFirestore(_id) {
  const uid = getUID();
  if (!uid) return;
  db.collection('users').doc(uid).collection('bookmarks').doc(_id).delete();
}

async function getBookmarksFromFirestore() {
  const uid = getUID();
  if (!uid) return [];
  const collection = await db.collection('users').doc(uid).collection('bookmarks').get();
  return collection.docs.map(doc => doc.data());
}

async function notifyPilot(bookmarkData) {
  const user = firebase.auth().currentUser;
  if (!user) return;
  const message = `Pilot ${bookmarkData.bookmarkedByPilot}, you bookmarked NOTAM on ${bookmarkData.airportCode}: "${bookmarkData.description}"`;
  alert(message);
}

// ==================================================================
// TensorFlow.js Based Machine Learning for Risk Evaluation
// ==================================================================

const wordIndex = {
  'runway':1, 'closure':2, 'hazard':3, 'emergency':4, 'restricted':5, 'danger':6, 'prohibited':7, 'maintenance':8
};

function textToSequence(text, maxLen=20) {
  const tokens = (text.toLowerCase() || "").split(/[\W_]+/);
  const seq = tokens.map(t => wordIndex[t] || 0);
  if (seq.length > maxLen) seq.splice(maxLen);
  while (seq.length < maxLen) seq.unshift(0);
  return seq;
}

let riskModelPromise = null;

async function createModel() {
  const model = tf.sequential();
  model.add(tf.layers.embedding({inputDim: 50, outputDim: 8, inputLength: 20}));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({units: 1, activation: 'sigmoid'}));
  model.compile({loss:'binaryCrossentropy', optimizer:'adam'});
  
  const xs = tf.tensor2d([
    textToSequence('runway closure hazard'),
    textToSequence('equipment running fine'),
    textToSequence('restricted area emergency'),
    textToSequence('clear skies weather')
  ]);
  const ys = tf.tensor2d([[1],[0],[1],[0]]);
  await model.fit(xs, ys, {epochs:20});
  return model;
}

async function evaluateRiskTF(text) {
  if (!riskModelPromise) riskModelPromise = createModel();
  const model = await riskModelPromise;
  const seq = textToSequence(text);
  const input = tf.tensor2d([seq]);
  const pred = model.predict(input);
  const predArray = await pred.data();
  input.dispose();
  pred.dispose();
  return Math.round(predArray[0]*100);
}

// ==================================================================
// UI Rendering helpers and Map functions
// ==================================================================

function getRiskColor(score) {
  if (score > 70) return '#FF3B30';
  if (score > 40) return '#FFCC00';
  return '#4CD964';
}

async function fetchAndRenderNotams(icao) {
  const listEl = document.getElementById('notamList');
  const infoEl = document.getElementById('airportInfo');
  listEl.innerHTML = 'Loading NOTAMs...';
  infoEl.innerHTML = '';

  let notams = await fetchNotams(icao);
  for (const n of notams) {
    n.riskScore = await evaluateRiskTF(n.description);
  }

  renderSummary(notams);
  renderCategoryChart(notams);
  renderNotamList(notams);

  const airport = await fetchAirportData(icao);
  if (airport) {
    infoEl.innerHTML = `<strong>${airport.name} (${airport.icao})</strong><br>${airport.city}, ${airport.country}<br>Elevation: ${airport.elevation_ft} ft`;
    updateMap(airport);
  } else {
    infoEl.innerHTML = '<em>Airport info not found, showing world map.</em>';
    updateMap(null);
  }
}

function renderSummary(notams) {
  const total = notams.length;
  const avgRisk = total ? (notams.reduce((a,n) => a+n.riskScore,0)/total).toFixed(2) : 0;
  const summaryEl = document.getElementById('summaryInfo');
  if (summaryEl) summaryEl.textContent = `Total NOTAMs: ${total} | Average Risk Score: ${avgRisk}% - Airspace Status: ${getAirspaceStatus(notams)}`;
}

function getAirspaceStatus(notams) {
  const activeCount = notams.filter(n => n.status === "Active").length;
  return activeCount > 5 ? "Busy" : "Empty";
}

let categoryChart = null;

function renderCategoryChart(notams) {
  const ctx = document.getElementById('notamCategoryChart')?.getContext('2d');
  if (!ctx) return;
  const counts = {};
  notams.forEach(n => counts[n.category] = (counts[n.category]||0)+1);
  
  if (categoryChart) categoryChart.destroy();

  categoryChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(counts),
      datasets: [{label:'NOTAM count', data:Object.values(counts), backgroundColor:['#ff6384','#36a2eb','#ffce56','#7ed957','#cc65fe']}]
    },
    options: {responsive:true}
  });
}

function renderNotamList(notams) {
  const listEl = document.getElementById('notamList');
  if (!listEl) return;
  listEl.innerHTML = '';
  notams.forEach(n => {
    const li = document.createElement('li');
    li.style.borderLeft = `6px solid ${getRiskColor(n.riskScore)}`;
    li.innerHTML = `
      <b>${n.category}</b>: ${n.description}<br>
      <strong>Status:</strong> <span style="color: ${n.status === 'Active' ? '#4cd964' : '#ff3b30'}">${n.status}</span><br>
      Risk Score: ${n.riskScore}% 
      <button class="bookmark-btn">Bookmark</button>
    `;
    li.querySelector('button').onclick = () => {
      addBookmarkWithPilot(n);
      li.querySelector('button').textContent = 'Bookmarked';
      li.querySelector('button').disabled = true;
    };
    listEl.appendChild(li);
  });
}

async function addBookmarkWithPilot(notam) {
  const user = firebase.auth().currentUser;
  if (!user) {
    alert("User not logged in to bookmark.");
    return;
  }
  const pilotName = user.displayName || user.email || "Unknown";

  const bookmarkData = {
    ...notam,
    _id: notam.id || notam._id || `demo_${Date.now()}`,
    bookmarkedByPilot: pilotName,
    bookmarkedAt: new Date().toISOString()
  };

  await addBookmarkToFirestore(bookmarkData);

  notifyPilot(bookmarkData);
}

function notifyPilot(bookmarkData) {
  alert(`Pilot ${bookmarkData.bookmarkedByPilot}, you bookmarked NOTAM on ${bookmarkData.airportCode}: "${bookmarkData.description}"`);
}

// ==================================================================
// Map functions with Leaflet.js
// ==================================================================

let map, lastMarker;

function initMap() {
  if (!map) {
    map = L.map('map').setView([20,0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
  }
  if (lastMarker) {
    map.removeLayer(lastMarker);
    lastMarker = null;
  }
}

function updateMap(airport) {
  initMap();
  if (airport) {
    map.setView([airport.latitude, airport.longitude], 11);
    if(lastMarker) map.removeLayer(lastMarker);
    lastMarker = L.marker([airport.latitude, airport.longitude]).addTo(map).bindPopup(`${airport.name} (${airport.icao})`).openPopup();
  } else {
    map.setView([20,0], 2);
    if(lastMarker) {
      map.removeLayer(lastMarker);
      lastMarker = null;
    }
  }
}

// ==================================================================
// Real-time refresh mechanism
// ==================================================================

let realtimeInterval = null;

function startRealtimeUpdates(icao) {
  if (realtimeInterval) clearInterval(realtimeInterval);
  fetchAndRenderNotams(icao);
  realtimeInterval = setInterval(() => fetchAndRenderNotams(icao), 300000); // every 5 mins
}

function stopRealtimeUpdates() {
  if (realtimeInterval) clearInterval(realtimeInterval);
}

window.addEventListener('beforeunload', stopRealtimeUpdates);

// ==================================================================
// Authentication state handling
// ==================================================================

firebase.auth().onAuthStateChanged(user => {
  if (user) {
    document.getElementById('userName')?.textContent = user.displayName || user.email || '(No name)';
    document.getElementById('userAvatar')?.setAttribute('src', user.photoURL || 'https://www.gravatar.com/avatar/?d=mp');
  } else {
    window.location.href = 'login.html';
  }
});

document.getElementById('logoutBtn')?.addEventListener('click', () => {
  firebase.auth().signOut().then(() => window.location.href = 'login.html');
});

// ==================================================================
// Initialization on page load
// ==================================================================

window.onload = () => {
  populateIcaoDropdown();
};
