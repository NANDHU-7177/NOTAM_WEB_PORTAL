// Firebase Firestore instance assumed available as db

const NOTAM_API_URL = 'https://api.sampleapis.com/aviation/notams?icao=';

let realtimeTimer = null;
let chartInstance = null;

// Fetch NOTAMs
async function fetchNotams(icao) {
  try {
    const res = await fetch(`${NOTAM_API_URL}${icao}`);
    if (!res.ok) throw new Error('Failed to fetch NOTAMs');
    return await res.json();
  } catch {
    return [];
  }
}

// Render NOTAM list
function renderNotamList(notams) {
  const list = document.getElementById('realTimeNotamList');
  list.innerHTML = '';
  notams.forEach(n => {
    const li = document.createElement('li');
    li.textContent = `[${n.category}] ${n.description}`;
    list.appendChild(li);
  });
}

// Update chart data
function updateChart(notams) {
  const categories = {};
  notams.forEach(n => {
    categories[n.category] = (categories[n.category] || 0) +1;
  });

  if (chartInstance) chartInstance.destroy();

  const ctx = document.getElementById('realTimeChart').getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categories),
      datasets: [{
        data: Object.values(categories),
        backgroundColor: ['#ff6384','#36a2eb','#ffce56','#4bc0c0','#9966ff']
      }]
    },
    options: { responsive: true }
  });
}

// Subscribe and poll NOTAMs every 1 minute
document.getElementById('subscribeBtn').addEventListener('click', () => {
  const icao = document.getElementById('icaoInput').value.trim().toUpperCase();
  if (!icao) return alert('Enter ICAO code');

  if (realtimeTimer) clearInterval(realtimeTimer);

  async function pollNotams() {
    const notams = await fetchNotams(icao);
    document.getElementById('realTimeInfo').textContent = `Latest NOTAM count: ${notams.length} for ${icao}`;
    renderNotamList(notams);
    updateChart(notams);
  }

  pollNotams();

  realtimeTimer = setInterval(pollNotams, 60000);
});

window.addEventListener('beforeunload', () => {
  if (realtimeTimer) clearInterval(realtimeTimer);
});
