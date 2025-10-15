// Initialize Firestore instance (requires Firebase initialized already)
const db = firebase.firestore();

// Helper to get current user UID
function getUID() {
  return (firebase.auth().currentUser || {}).uid;
}

// Fetch bookmarks from Firestore with pagination
async function getBookmarksFromFirestore(pageSize = 20, lastDoc = null) {
  const uid = getUID();
  if (!uid) return [];
  let query = db.collection('users').doc(uid).collection('bookmarks').orderBy('bookmarkedAt', 'desc').limit(pageSize);
  if (lastDoc) query = query.startAfter(lastDoc);
  const snapshot = await query.get();
  return {
    bookmarks: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })),
    lastDoc: snapshot.docs[snapshot.docs.length - 1] || null
  };
}

// Render bookmarks list in DOM element with id bookmarkList
async function renderBookmarks(pageSize = 20) {
  const list = document.getElementById('bookmarkList');
  if (!list) return;
  list.innerHTML = '<li>Loading bookmarks...</li>';

  try {
    const { bookmarks } = await getBookmarksFromFirestore(pageSize);
    if (bookmarks.length === 0) {
      list.innerHTML = '<li>No bookmarks saved.</li>';
      return;
    }

    list.innerHTML = '';
    bookmarks.forEach(b => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="notam-code">${b.airportCode}</span> <span class="notam-type">${b.category}</span>: ${b.description} <br/>
        <small>Booked by: ${b.bookmarkedByPilot || 'Unknown'} (License: ${b.pilotLicense || 'N/A'})</small>
        <br/>
        <button class="bookmark-btn">Remove</button>
      `;
      li.querySelector('button').addEventListener('click', async () => {
        await removeBookmarkFromFirestore(b.id);
        renderBookmarks(pageSize);
      });
      list.appendChild(li);
    });
  } catch (err) {
    list.innerHTML = `<li>Error loading bookmarks: ${err.message}</li>`;
  }
}

// Remove bookmark document by id
async function removeBookmarkFromFirestore(id) {
  const uid = getUID();
  if (!uid) return;
  await db.collection('users').doc(uid).collection('bookmarks').doc(id).delete();
}

// Clear all bookmarks for the current user
async function clearAllBookmarks() {
  const uid = getUID();
  if (!uid) return;
  const bookmarks = await getBookmarksFromFirestore();
  await Promise.all(bookmarks.bookmarks.map(b => db.collection('users').doc(uid).collection('bookmarks').doc(b.id).delete()));
  renderBookmarks();
}

// Setup event listener for clearing bookmarks button
const clearBtn = document.getElementById('clearBookmarks');
if(clearBtn) {
  clearBtn.addEventListener('click', clearAllBookmarks);
}

// On page load, render bookmarks
window.onload = () => {
  renderBookmarks();
};
