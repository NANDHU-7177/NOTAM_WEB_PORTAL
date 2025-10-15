// Basic word to index map for tokenizer
const wordIndex = {
  runway: 1, closure: 2, restricted: 3, hazard: 4, emergency: 5,
  danger: 6, prohibited: 7, maintenance: 8, weather: 9, obstruction:10
};

function textToSequence(text, maxLen = 20) {
  const tokens = text.toLowerCase().split(/\W+/);
  let seq = tokens.map(t => wordIndex[t] || 0);
  while (seq.length < maxLen) seq.unshift(0);
  return seq.slice(-maxLen);
}

// Create a simple NOTAM urgency classifier model (demo purposes)
async function createUrgencyClassifier() {
  const model = tf.sequential();
  model.add(tf.layers.embedding({ inputDim: 50, outputDim: 8, inputLength: 20 }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({ units: 3, activation: 'softmax' }));
  model.compile({ loss: 'categoricalCrossentropy', optimizer: 'adam' });

  // Training data (small demo sample)
  const xs = tf.tensor2d([
    textToSequence('runway closure hazard emergency'),
    textToSequence('weather clear sky'),
    textToSequence('restricted area danger'),
    textToSequence('routine maintenance scheduled'),
  ]);
  const ys = tf.tensor2d([
    [0, 0, 1], // High urgency
    [1, 0, 0], // Low urgency
    [0, 1, 0], // Medium urgency
    [1, 0, 0]  // Low urgency
  ]);

  await model.fit(xs, ys, { epochs: 30 });
  return model;
}

let urgencyModelPromise = createUrgencyClassifier();

async function classifyUrgency(text) {
  const model = await urgencyModelPromise;
  const seq = textToSequence(text);
  const input = tf.tensor2d([seq]);
  const prediction = model.predict(input);
  const probabilities = await prediction.data();
  input.dispose();
  prediction.dispose();
  const classes = ['Low', 'Medium', 'High'];
  const maxIndex = probabilities.indexOf(Math.max(...probabilities));
  return classes[maxIndex];
}

// Generate a textual summary based on presence of keywords
function generateSummary(text) {
  const alerts = ['closure', 'restricted', 'hazard', 'emergency', 'danger', 'prohibited'];
  const found = alerts.filter(alert => text.toLowerCase().includes(alert));
  if (found.length === 0) return 'No major alerts detected. NOTAM is routine.';
  else return `Alerts: ${found.join(', ')} detected. Review carefully.`;
}

// Risk evaluation with simple heuristic (can link to ML model)
function evaluateRisk(text) {
  const words = ['closure', 'restricted', 'hazard', 'emergency', 'danger', 'prohibited'];
  let score = 0;
  words.forEach(w => { if (text.toLowerCase().includes(w)) score += 20; });
  return Math.min(100, score);
}

// Alert message generation
function generateAlertMessage(riskScore) {
  if (riskScore > 70) return '⚠️ High urgent NOTAM detected! Immediate attention required.';
  if (riskScore > 40) return '⚠️ Moderate urgency NOTAM - review details.';
  return '✅ Low risk NOTAM.';
}

// DOM Elements
const inputEl = document.getElementById('notamInput');
const outputEl = document.getElementById('outputContainer');
const decodeBtn = document.getElementById('decodeBtn');

decodeBtn.addEventListener('click', async () => {
  const rawText = inputEl.value.trim();
  if (!rawText) {
    alert('Please enter NOTAM text for analysis.');
    return;
  }
  const summary = generateSummary(rawText);
  const riskScore = evaluateRisk(rawText);
  const urgency = await classifyUrgency(rawText);
  const alertMessage = generateAlertMessage(riskScore);

  outputEl.textContent = 
    `NOTAM Auto-Summary: ${summary}\n` +
    `Predicted Urgency: ${urgency}\n` +
    `Risk Score: ${riskScore}%\n` +
    `${alertMessage}\n\nFull NOTAM Text:\n${rawText}`;
});
