// Airport ICAO codes sample for suggestions
const TOP_10_ICAO_CODES = ['VOBL', 'KJFK', 'KLAX', 'EGLL', 'EDDF'];

// Populate datalist for ICAO suggestions
function populateAirportSuggestions() {
  const datalist = document.getElementById('icaoOptions');
  TOP_10_ICAO_CODES.forEach(code => {
    const opt = document.createElement('option');
    opt.value = code;
    datalist.appendChild(opt);
  });
}
populateAirportSuggestions();

// Simple heuristic risk evaluator (replace with real ML model)
function evaluateRisk(text) {
  const dangerWords = ['closure', 'restricted', 'hazard', 'emergency', 'danger', 'prohibited'];
  let score = 0;
  dangerWords.forEach(word => {
    if (text.toLowerCase().includes(word)) score += 25;
  });
  return Math.min(score, 100);
}

// Summarize array of NOTAM descriptions into flight safety overview
function summarizeNotams(notams) {
  const wordCounts = {};
  notams.forEach(n => {
    const words = n.description.toLowerCase().split(/\W+/);
    words.forEach(w => {
      if (w.length > 3) wordCounts[w] = (wordCounts[w] || 0) + 1;
    });
  });
  const sortedWords = Object.entries(wordCounts).sort((a,b) => b[1] - a[1]);
  const topKeywords = sortedWords.slice(0,5).map(kv => kv[0]);
  return `Flight Safety Overview: Key terms - ${topKeywords.join(', ') || 'None'}. Total NOTAMs: ${notams.length}.`;
}

// Fetch NOTAMs for an ICAO
async function fetchNotams(icao) {
  try {
    const response = await fetch(`https://api.sampleapis.com/aviation/notams?icao=${icao}`);
    if (!response.ok) throw new Error('Failed to fetch NOTAM data');
    return await response.json();
  } catch (e) {
    return [];
  }
}

// Filter NOTAMs based on user input and risk score
async function filterNotams(notams, category, fromDate, toDate) {
  return notams.filter(n => {
    let categoryMatch = category ? n.category === category : true;
    let dateMatch = true;
    if (fromDate) {
      const notamDate = new Date(n.startDate || Date.now());
      dateMatch = dateMatch && notamDate >= new Date(fromDate);
    }
    if (toDate) {
      const notamDate = new Date(n.endDate || Date.now());
      dateMatch = dateMatch && notamDate <= new Date(toDate);
    }
    return categoryMatch && dateMatch;
  });
}

// Check predictive alerts based on risk score threshold
function checkPredictiveAlerts(notams, threshold = 50) {
  const alerts = notams.filter(n => evaluateRisk(n.description) >= threshold);
  if (alerts.length > 0) {
    const alertMsg = `Predictive Alert: ${alerts.length} high-risk NOTAM(s) found matching your criteria.`;
    alert(alertMsg);
  }
}

// Render filtered NOTAM results
function renderFilterResults(notams) {
  const list = document.getElementById('filterList');
  list.innerHTML = '';
  if (notams.length === 0) {
    list.textContent = 'No NOTAMs found for the applied filters.';
    return;
  }
  notams.forEach(n => {
    const riskScore = evaluateRisk(n.description);
    const li = document.createElement('li');
    li.style.borderLeft = `6px solid ${riskScore > 70 ? '#ff3b2f' : riskScore > 40 ? '#ffce56' : '#7ed957'}`;
    li.innerHTML = `
      <strong>[${n.category}]</strong> ${n.description} <br/>
      Risk: ${riskScore}%
    `;
    list.appendChild(li);
  });

  // Show flight safety overview
  const overviewDiv = document.getElementById('filterDetails');
  overviewDiv.textContent = summarizeNotams(notams);
}

document.getElementById('filterForm').addEventListener('submit', async e => {
  e.preventDefault();
  const icao = document.getElementById('filterAirportInput').value.trim().toUpperCase();
  const category = document.getElementById('categoryFilter').value;
  const fromDate = document.getElementById('dateFrom').value;
  const toDate = document.getElementById('dateTo').value;

  if (!icao) {
    alert('Please enter a valid ICAO code');
    return;
  }

  const allNotams = await fetchNotams(icao);
  let filteredNotams = await filterNotams(allNotams, category, fromDate, toDate);

  checkPredictiveAlerts(filteredNotams, 50);
  renderFilterResults(filteredNotams);
});
