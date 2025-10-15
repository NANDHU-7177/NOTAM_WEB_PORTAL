const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChat');

// Predefined Q&A pairs for simple help
const faq = [
  { q: "how to search notam", a: "Enter the ICAO code of your airport in the search box and click 'Search' to view NOTAMs." },
  { q: "what is notam", a: "NOTAM stands for Notice to Airmen. It provides critical info about potential hazards or changes in airport/airspace." },
  { q: "how can i bookmark", a: "Click the 'Bookmark' button on a NOTAM in the search results or viewer to save it to your personal bookmarks." },
  { q: "how to get realtime updates", a: "Use the Real-time Updates page to subscribe for automatic NOTAM fetch and live visualization." },
  { q: "contact support", a: "Email us at support@notamportal.com or use the chat feature here." }
];

// Append message to chat window
function appendMessage(sender, text) {
  const div = document.createElement('div');
  div.style.marginBottom = '12px';
  div.innerHTML = `<strong>${sender}:</strong> ${text}`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Basic fuzzy match for FAQ
function getAnswer(input) {
  input = input.toLowerCase();
  for (const item of faq) {
    if (input.includes(item.q)) return item.a;
    // Partial keyword matches
    const keywords = item.q.split(' ');
    if (keywords.some(k => input.includes(k))) return item.a;
  }
  return "Sorry, I didn't understand. Please try rephrasing your question.";
}

// Send button handler
sendChatBtn.addEventListener('click', () => {
  const userText = chatInput.value.trim();
  if (!userText) return;
  appendMessage('You', userText);
  chatInput.value = '';

  // Simulate response delay
  setTimeout(() => {
    const answer = getAnswer(userText);
    appendMessage('Bot', answer);
  }, 800);
});

// Enter key handler for input box
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendChatBtn.click();
});
