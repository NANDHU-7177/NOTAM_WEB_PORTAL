const auth = firebase.auth();
const db = firebase.firestore();

const loginForm = document.getElementById('loginForm');
const resetForm = document.getElementById('resetForm');
const registerForm = document.getElementById('registerForm');
const loginError = document.getElementById('loginError');
const showReset = document.getElementById('showReset');
const showRegister = document.getElementById('showRegister');
const backToLoginFromReset = document.getElementById('backToLoginFromReset');
const backToLoginFromRegister = document.getElementById('backToLoginFromRegister');

// Show/hide relevant forms
showReset.addEventListener('click', e => {
  e.preventDefault();
  loginForm.style.display = 'none';
  resetForm.style.display = 'block';
  registerForm.style.display = 'none';
  loginError.textContent = '';
});

showRegister.addEventListener('click', e => {
  e.preventDefault();
  loginForm.style.display = 'none';
  resetForm.style.display = 'none';
  registerForm.style.display = 'block';
  loginError.textContent = '';
});

backToLoginFromReset.addEventListener('click', () => {
  resetForm.style.display = 'none';
  loginForm.style.display = 'block';
  loginError.textContent = '';
});

backToLoginFromRegister.addEventListener('click', () => {
  registerForm.style.display = 'none';
  loginForm.style.display = 'block';
  loginError.textContent = '';
});

// Login handler
loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  loginError.textContent = '';
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  try {
    await auth.signInWithEmailAndPassword(email, password);
    window.location.href = 'index.html';
  } catch (error) {
    loginError.textContent = error.message;
  }
});

// Password reset handler
resetForm.addEventListener('submit', async e => {
  e.preventDefault();
  loginError.textContent = '';
  const email = document.getElementById('resetEmail').value.trim();
  try {
    await auth.sendPasswordResetEmail(email);
    loginError.style.color = 'lightgreen';
    loginError.textContent = 'Password reset email sent. Check your inbox.';
  } catch (error) {
    loginError.style.color = 'red';
    loginError.textContent = error.message;
  }
});

// Register handler
registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  loginError.textContent = '';
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const pilotLicense = document.getElementById('regLicense').value.trim();

  try {
    const res = await auth.createUserWithEmailAndPassword(email, password);
    await res.user.updateProfile({ displayName: name });
    // Save pilot license in Firestore
    await db.collection('users').doc(res.user.uid).set({ pilotLicense });
    window.location.href = 'index.html';
  } catch (error) {
    loginError.style.color = 'red';
    loginError.textContent = error.message;
  }
});

// Auto redirect if logged in already
auth.onAuthStateChanged(user => {
  if (user) {
    window.location.href = 'index.html';
  }
});
