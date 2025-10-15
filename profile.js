// Firebase Firestore and Authentication are initialized externally
const db = firebase.firestore();

async function loadUserProfile() {
  const user = firebase.auth().currentUser;
  if (!user) return window.location.href = 'login.html';

  document.getElementById('userAvatar').src = user.photoURL || 'https://in.images.search.yahoo.com/images/view;_ylt=AwrPrxfaIepo25skaQS9HAx.;_ylu=c2VjA3NyBHNsawNpbWcEb2lkA2EyYTVjZjViODNmY2QyNGVmYzZlNWI5NjdjNWU5ODA4BGdwb3MDMgRpdANiaW5n?back=https%3A%2F%2Fin.images.search.yahoo.com%2Fsearch%2Fimages%3Fp%3Dpilot%2Banimi%2Bpic%26type%3DE210IN826G0-E210IN826G0%26fr%3Dmcafee%26fr2%3Dpiv-web%26tab%3Dorganic%26ri%3D2&w=1600&h=1335&imgurl=thumbs.dreamstime.com%2Fz%2Fanime-pilot-portrait-cockpit-confident-aircrew-modern-aircraft-concept-328872705.jpg&rurl=https%3A%2F%2Fwww.dreamstime.com%2Fanime-pilot-portrait-cockpit-confident-aircrew-modern-aircraft-concept-image328872705&size=215KB&p=pilot+animi+pic&oid=a2a5cf5b83fcd24efc6e5b967c5e9808&fr2=piv-web&fr=mcafee&tt=Anime+Pilot+Portrait+in+Cockpit+Confident+Aircrew+in+Modern+Aircraft+...&b=0&ni=21&no=2&ts=&tab=organic&sigr=XAIgWOQZ7tI3&sigb=1Cc8ki323wfn&sigi=MbpViaYmE6Sc&sigt=S3VgzM2aXTZ_&.crumb=ScQEtMR4yCZ&fr=mcafee&fr2=piv-web&type=E210IN826G0-E210IN826G0';
  document.getElementById('userName').textContent = user.displayName || user.email;
  document.getElementById('userEmail').textContent = user.email;

  // Fetch pilot license and subscription status from Firestore
  const doc = await db.collection('users').doc(user.uid).get();
  if (doc.exists) {
    const data = doc.data();
    document.getElementById('pilotLicense').textContent = data.pilotLicense || 'Not provided';
    const isPremium = data.subscriptionStatus === 'premium';
    const badge = document.getElementById('premiumBadge');
    const statusText = document.getElementById('subscriptionStatus');
    const upgradeButton = document.getElementById('upgradeBtn');

    if (isPremium) {
      badge.style.display = 'inline-block';
      statusText.textContent = 'You have an active Premium subscription.';
      upgradeButton.style.display = 'none';
    } else {
      badge.style.display = 'none';
      statusText.textContent = 'You are a free user.';
      upgradeButton.style.display = 'inline-block';
      upgradeButton.onclick = async () => {
        // For demo, just immediately make user premium
        await db.collection('users').doc(user.uid).set({ subscriptionStatus: 'premium' }, { merge: true });
        alert('Subscription upgraded to Premium!');
        loadUserProfile();
      };
    }
  } else {
    document.getElementById('pilotLicense').textContent = 'Not available';
    document.getElementById('subscriptionStatus').textContent = 'Subscription info not available.';
  }
}

// Run load on page load
window.onload = () => {
  loadUserProfile();
};
