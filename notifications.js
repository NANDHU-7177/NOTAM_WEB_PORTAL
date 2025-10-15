const db = firebase.firestore();

async function fetchNotifications() {
  const user = firebase.auth().currentUser;
  if (!user) {
    alert("Please login to see notifications.");
    return [];
  }
  const snapshot = await db.collection('users').doc(user.uid).collection('notifications').orderBy('timestamp', 'desc').get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

async function markAllAsRead() {
  const user = firebase.auth().currentUser;
  if (!user) return;
  const batch = db.batch();
  const snapshot = await db.collection('users').doc(user.uid).collection('notifications').where('read', '==', false).get();
  snapshot.forEach(doc => batch.update(doc.ref, { read: true }));
  await batch.commit();
  renderNotifications();
}

async function renderNotifications() {
  const notificationsList = document.getElementById('notificationsList');
  notificationsList.innerHTML = "<li>Loading notifications...</li>";

  try {
    const notifications = await fetchNotifications();
    if(notifications.length === 0){
      notificationsList.innerHTML = "<li>No new notifications.</li>";
      return;
    }
    notificationsList.innerHTML = "";
    notifications.forEach(n => {
      const li = document.createElement('li');
      li.textContent = `${n.message} (${n.timestamp ? n.timestamp.toDate().toLocaleString() : 'some time ago'})`;
      if(!n.read) li.classList.add('unread');
      notificationsList.appendChild(li);
    });
  } catch(err) {
    notificationsList.innerHTML = `<li>Error loading notifications: ${err.message}</li>`;
  }
}

document.getElementById('markAllReadBtn').addEventListener('click', markAllAsRead);

window.onload = renderNotifications;
