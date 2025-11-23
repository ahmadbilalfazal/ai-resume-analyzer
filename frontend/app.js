/* Place the provided HTML, CSS, and JS in their respective files:
   - index.html
   - style.css
   - app.js
   This is the app.js file. */

const uploadForm = document.getElementById('uploadForm');
const resumeFile = document.getElementById('resumeFile');
const progressBar = document.getElementById('progressBar');
const progress = document.querySelector('.progress');
const resultSection = document.getElementById('resultSection');
const scoreElem = document.getElementById('score');
const suggestionsList = document.getElementById('suggestionsList');
const copySuggestions = document.getElementById('copySuggestions');
const downloadReport = document.getElementById('downloadReport');
const extractedText = document.getElementById('extractedText');
const newAnalysis = document.getElementById('newAnalysis');
const historySection = document.getElementById('historySection');
const historyList = document.getElementById('historyList');
const clearHistory = document.getElementById('clearHistory');

let analysisHistory = JSON.parse(localStorage.getItem('resumeAnalysisHistory') || '[]');

function renderHistory() {
  historyList.innerHTML = '';
  if (analysisHistory.length === 0) {
    historyList.innerHTML = '<div style="opacity:0.7;">No analysis history yet.</div>';
    return;
  }
  analysisHistory.slice().reverse().forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'history-card';
    card.innerHTML = `
      <div class="score">${item.score}/100 <span style="font-size:0.95rem;opacity:0.7;">- ${item.date}</span></div>
      <div style="margin:6px 0 10px 0;"><b>Suggestions:</b> ${item.suggestions.join(', ')}</div>
      <button class="secondary-btn" data-idx="${analysisHistory.length-1-idx}" data-action="copy">Copy Suggestions</button>
      <button class="secondary-btn" data-idx="${analysisHistory.length-1-idx}" data-action="download">Download Report</button>
      <details style="margin-top:8px;">
        <summary>Show Extracted Text</summary>
        <pre>${item.extractedText}</pre>
      </details>
    `;
    historyList.appendChild(card);
  });
}

function saveHistory() {
  localStorage.setItem('resumeAnalysisHistory', JSON.stringify(analysisHistory));
  renderHistory();
}

function showProgress(percent) {
  progressBar.style.display = 'block';
  progress.style.width = percent + '%';
}

function hideProgress() {
  progressBar.style.display = 'none';
  progress.style.width = '0';
}

uploadForm.onsubmit = async (e) => {
  e.preventDefault();
  if (!resumeFile.files.length) return;
  showProgress(10);

  const formData = new FormData();
  formData.append('resume', resumeFile.files[0]);

  showProgress(40);
  const res = await fetch('http://localhost:4000/analyze', {
    method: 'POST',
    body: formData
  });
  showProgress(70);

  const data = await res.json();
  showProgress(100);

  setTimeout(() => {
    hideProgress();
    showResult(data);
  }, 400);
};

function showResult(data) {
  scoreElem.textContent = `${data.score}/100`;
  suggestionsList.innerHTML = '';
  data.suggestions.forEach(s => {
    const li = document.createElement('li');
    li.textContent = s;
    suggestionsList.appendChild(li);
  });
  extractedText.textContent = data.extractedText;
  resultSection.style.display = 'block';

  // Save to history
  const historyItem = {
    score: data.score,
    suggestions: data.suggestions,
    extractedText: data.extractedText,
    date: new Date().toLocaleString()
  };
  analysisHistory.push(historyItem);
  saveHistory();
}

copySuggestions.onclick = () => {
  const text = Array.from(suggestionsList.children).map(li => li.textContent).join('\n');
  navigator.clipboard.writeText(text);
};

downloadReport.onclick = () => {
  const score = scoreElem.textContent;
  const suggestions = Array.from(suggestionsList.children).map(li => li.textContent).join('\n');
  const text = `Resume Score: ${score}\n\nSuggestions:\n${suggestions}\n\nExtracted Text:\n${extractedText.textContent}`;
  const blob = new Blob([text], {type: 'text/plain'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'resume-analysis.txt';
  a.click();
};

newAnalysis.onclick = () => {
  resultSection.style.display = 'none';
  uploadForm.reset();
};

historyList.onclick = (e) => {
  if (e.target.tagName !== 'BUTTON') return;
  const idx = +e.target.getAttribute('data-idx');
  const item = analysisHistory[idx];
  if (e.target.getAttribute('data-action') === 'copy') {
    navigator.clipboard.writeText(item.suggestions.join('\n'));
  } else if (e.target.getAttribute('data-action') === 'download') {
    const text = `Resume Score: ${item.score}/100\n\nSuggestions:\n${item.suggestions.join('\n')}\n\nExtracted Text:\n${item.extractedText}`;
    const blob = new Blob([text], {type: 'text/plain'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'resume-analysis.txt';
    a.click();
  }
};

clearHistory.onclick = () => {
  analysisHistory = [];
  saveHistory();
};

renderHistory();
