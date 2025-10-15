// Utility: populate airport ICAO suggestions
async function populateAirportSuggestions() {
  const topIcaos = ['KJFK', 'KLAX', 'EGLL', 'VOBL', 'VOMM'];
  const datalist = document.getElementById('icaoOptions');
  topIcaos.forEach(code => {
    const opt = document.createElement('option');
    opt.value = code;
    datalist.appendChild(opt);
  });
}

populateAirportSuggestions();

// Dummy tokenizer & word index for ML preprocessing
const wordIndex = {
  'runway': 1, 'closure': 2, 'restricted': 3, 'hazard': 4, 'emergency': 5, 'danger': 6, 'prohibited': 7
};

function textToSequence(text, maxLen = 20) {
  const tokens = text.toLowerCase().split(/\W+/);
  let seq = tokens.map(token => wordIndex[token] || 0);
  if (seq.length > maxLen) seq.splice(maxLen);
  while (seq.length < maxLen) seq.unshift(0);
  return seq;
}

// Create & train demo TF.js model
async function createRiskModel() {
  const model = tf.sequential();
  model.add(tf.layers.embedding({ inputDim: 50, outputDim: 8, inputLength: 20 }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
  model.compile({ loss: 'binaryCrossentropy', optimizer: 'adam' });
  
  const samples = tf.tensor2d([
    textToSequence('runway closure hazard'),
    textToSequence('equipment okay running fine'),
    textToSequence('restricted danger emergency'),
    textToSequence('weather clear')
  ]);
  const labels = tf.tensor2d([[1], [0], [1], [0]]);
  
  await model.fit(samples, labels, { epochs: 20 });
  return model;
}

let riskModelPromise = createRiskModel();

async function evaluateRisk(text) {
  const model = await riskModelPromise;
  const seq = textToSequence(text);
  const input = tf.tensor2d([seq]);
  const prediction = model.predict(input);
  const val = (await prediction.data())[0];
  input.dispose();
  prediction.dispose();
  return Math.round(val * 100);
}

function getRiskColor(score) {
  if(score > 70) return '#ff3b2f';
  if(score > 40) return '#ffce56';
  return '#7ed957';
}

async function fetchNotams(icao) {
  try {
    const response = await fetch(`https://api.sampleapis.com/aviation/notams?icao=${icao}`);
    if(!response.ok) throw new Error("Failed to fetch NOTAMs");
    const data = await response.json();
    return data.length > 0 ? data.map(n => ({
      ...n,
      status: Math.random() > 0.5 ? "Active" : "Inactive",
      description: n.text || "No description"
    })) : [];
  } catch(e) {
    console.error(e);
    return [
      { id: "demo01", airportCode: icao, category: "Runway", description: "Runway closure 12:00-17:00", status: "Active" },
      { id: "demo02", airportCode: icao, category: "Equipment", description: "ILS functionality impaired", status: "Inactive" }
    ];
  }
}

async function renderNotamList(notams) {
  const list = document.getElementById('notamList');
  list.innerHTML = '';
  for(const n of notams) {
    const li = document.createElement('li');
    li.style.borderLeft = `4px solid ${getRiskColor(n.riskScore)}`;
    li.innerHTML = `
      <strong>Category:</strong> ${n.category}<br />
      <span>${n.description}</span><br />
      <strong>Risk Score:</strong> ${n.riskScore}%
    `;
    li.onclick = () => showNotamDetails(n);
    list.appendChild(li);
  }
}

function showNotamDetails(notam) {
  const popup = document.getElementById('notamDetailsPopup');
  const content = document.getElementById('notamDetailsContent');
  content.innerHTML = `
    <h3>${notam.category} NOTAM</h3>
    <p><b>Description:</b> ${notam.description}</p>
    <p><b>Status:</b> ${notam.status}</p>
    <p><b>Risk Score:</b> ${notam.riskScore}%</p>
  `;
  popup.style.display = 'block';
}

document.getElementById('closePopupBtn').addEventListener('click', () => {
  document.getElementById('notamDetailsPopup').style.display = 'none';
});

function renderSummary(notams) {
  const total = notams.length;
  const avgRisk = total ? (notams.reduce((acc, n) => acc + n.riskScore, 0) / total).toFixed(2) : 0;
  document.getElementById('summaryInfo').textContent = `Total NOTAMs: ${total} | Average Risk Score: ${avgRisk}`;
}

let categoryChart;

function renderCategoryChart(notams) {
  const ctx = document.getElementById('notamCategoryChart').getContext('2d');
  const categoryCounts = {};
  notams.forEach(n => {
    categoryCounts[n.category] = (categoryCounts[n.category] || 0) + 1;
  });

  if(categoryChart) categoryChart.destroy();

  categoryChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(categoryCounts),
      datasets: [{
        label: 'NOTAM count',
        data: Object.values(categoryCounts),
        backgroundColor: ['#ff6384','#36a2eb','#ffce56','#4bc0c0','#9966ff']
      }]
    },
    options: { responsive: true }
  });
}

document.getElementById('searchForm').addEventListener('submit', async event => {
  event.preventDefault();
  const icao = document.getElementById('icaoInput').value.trim().toUpperCase();
  if(!icao) return;
  
  const notams = await fetchNotams(icao);
  for(const n of notams) {
    n.riskScore = await evaluateRisk(n.description);
  }
  
  renderSummary(notams);
  renderCategoryChart(notams);
  renderNotamList(notams);
});
// ...existing imports, TFJS model, utilities remain unchanged...

// Modified renderNotamList to display Active/Inactive and airspace status
async function renderNotamList(notams) {
  const list = document.getElementById('notamList');
  list.innerHTML = '';

  // Determine airspace busy status (example heuristic)
  const activeCount = notams.filter(n => n.status === "Active").length;
  const airspaceStatus = activeCount > 5 ? "Busy" : "Empty";
  const summaryInfo = document.getElementById('summaryInfo');
  if (summaryInfo) {
    const currentText = summaryInfo.textContent;
    summaryInfo.textContent = `${currentText} | Airspace Status: ${airspaceStatus}`;
  }

  for (const n of notams) {
    const li = document.createElement('li');
    const riskColor = getRiskColor(n.riskScore);
    li.style.borderLeft = `6px solid ${riskColor}`;
    li.innerHTML = `
      <strong>Category:</strong> ${n.category}<br />
      <span>${n.description}</span><br />
      <strong>Status:</strong> <span style="color: ${n.status === 'Active' ? '#4cd964' : '#ff3b30'}">${n.status}</span><br />
      <strong>Risk Score:</strong> ${n.riskScore}% <br />
      <button class="bookmark-btn">Bookmark</button>
    `;

    li.querySelector('button').onclick = () => {
      addBookmarkWithPilot(n);
      li.querySelector('button').textContent = 'Bookmarked';
      li.querySelector('button').disabled = true;
    };

    list.appendChild(li);
  }
}

// Add pilot info on bookmarking and send notification/message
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

// Example notification to pilot (simple UI alert, plug Firebase Cloud Messaging next)
function notifyPilot(bookmarkData) {
  alert(`Pilot ${bookmarkData.bookmarkedByPilot}, you bookmarked NOTAM on ${bookmarkData.airportCode}: "${bookmarkData.description}"`);
}

// Rest of your code including evaluateRiskTF, fetchAndRenderNotams unchanged
