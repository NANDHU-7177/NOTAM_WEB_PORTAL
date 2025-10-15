const db = firebase.firestore();

// Load historical NOTAMs (demo uses Firestore collection 'historicalNotams')
async function loadHistoricalNotams() {
  const tableBody = document.querySelector('#historicalTable tbody');
  tableBody.innerHTML = '<tr><td colspan="4">Loading...</td></tr>';

  try {
    const snapshot = await db.collection('historicalNotams').orderBy('issuedAt', 'desc').limit(50).get();

    if (snapshot.empty) {
      tableBody.innerHTML = '<tr><td colspan="4">No historical data available.</td></tr>';
      return;
    }

    tableBody.innerHTML = '';
    snapshot.forEach(doc => {
      const n = doc.data();
      const tr = document.createElement('tr');
      const issuedDate = n.issuedAt ? n.issuedAt.toDate().toLocaleDateString() : 'Unknown';

      tr.innerHTML = `
        <td>${n.airportCode || '-'}</td>
        <td>${n.category || '-'}</td>
        <td>${n.description || '-'}</td>
        <td>${issuedDate}</td>
      `;
      tableBody.appendChild(tr);
    });
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="4">Error loading data: ${err.message}</td></tr>`;
  }
}

window.onload = () => {
  loadHistoricalNotams();
};
