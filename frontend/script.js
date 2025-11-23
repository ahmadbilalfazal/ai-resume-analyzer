const form = document.getElementById('upload-form');
const loader = document.getElementById('loader');
const resultCard = document.getElementById('result-card');
const progressBar = document.getElementById('progress-bar');
const progress = progressBar ? progressBar.querySelector('.progress') : null;
const historySection = document.getElementById('history-section');
const historyList = document.getElementById('history-list');
const newAnalysisBtn = document.getElementById('new-analysis-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');

let analysisHistory = JSON.parse(localStorage.getItem('resumeAnalysisHistory') || '[]');

function renderHistory() {
  if (!analysisHistory.length) {
    historySection.style.display = 'none';
    return;
  }
  historySection.style.display = 'block';
  historyList.innerHTML = '';
  analysisHistory.forEach((item, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div><span class="history-score">${item.score}/100</span> - <span>${item.date}</span></div>
      <div>Suggestions: ${item.suggestions.map(s => `<span>${s}</span>`).join(', ')}</div>
      <div class="history-actions">
        <button class="copy-btn" data-idx="${idx}">Copy Suggestions</button>
        <button class="download-btn" data-idx="${idx}">Download Report</button>
      </div>
      <details>
        <summary>Show Extracted Text</summary>
        <div class="extracted-text">${item.text.replace(/</g, '&lt;')}</div>
      </details>
    `;
    historyList.appendChild(li);
  });
}

function saveHistory() {
  localStorage.setItem('resumeAnalysisHistory', JSON.stringify(analysisHistory));
}

form.onsubmit = async e => {
  e.preventDefault();
  loader.style.display = 'block';
  resultCard.style.display = 'none';
  progressBar.style.display = 'block';
  progress.style.width = '0%';
  const file = document.getElementById('resume').files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('resume', file);

  // Simulate progress
  let prog = 0;
  const progInt = setInterval(() => {
    prog = Math.min(prog + Math.random() * 20, 90);
    progress.style.width = prog + '%';
    if (prog >= 90) clearInterval(progInt);
  }, 300);

  const res = await fetch('http://localhost:4000/api/upload', {
    method: 'POST',
    body: formData
  });
  clearInterval(progInt);
  progress.style.width = '100%';
  setTimeout(() => { progressBar.style.display = 'none'; }, 600);
  const data = await res.json();
  loader.style.display = 'none';
  if (data.error) {
    resultCard.style.display = 'block';
    resultCard.innerHTML = `<div class="result-label">${data.error}</div>`;
    return;
  }
  resultCard.style.display = 'block';
  resultCard.innerHTML = `
    <div class="result-score">${data.score}/100</div>
    <div class="result-label">Resume Score</div>
    <div class="result-label">Suggestions:</div>
    <ul class="result-suggestions">${data.suggestions.map(s => `<li>${s}</li>`).join('')}</ul>
    <button id="copy-suggestions-btn" class="copy-btn">Copy Suggestions</button>
    <button id="download-report-btn" class="download-btn">Download Report</button>
    <details style="margin-top:14px;">
      <summary>Show Extracted Text</summary>
      <div class="extracted-text">${data.text.replace(/</g, '&lt;')}</div>
    </details>
  `;
  // Add to history
  const now = new Date();
  analysisHistory.unshift({
    score: data.score,
    suggestions: data.suggestions,
    text: data.text,
    date: now.toLocaleString()
  });
  if (analysisHistory.length > 10) analysisHistory = analysisHistory.slice(0, 10);
  saveHistory();
  renderHistory();

  // Copy/download handlers
  document.getElementById('copy-suggestions-btn').onclick = () => {
    navigator.clipboard.writeText(data.suggestions.join('\n'));
  };
  document.getElementById('download-report-btn').onclick = () => {
    const blob = new Blob([
      `Resume Score: ${data.score}/100\nSuggestions:\n${data.suggestions.join('\n')}\n\nExtracted Text:\n${data.text}`
    ], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'resume-analysis.txt';
    a.click();
  };
};

// History actions
historyList.onclick = e => {
  if (e.target.classList.contains('copy-btn')) {
    const idx = e.target.getAttribute('data-idx');
    navigator.clipboard.writeText(analysisHistory[idx].suggestions.join('\n'));
  }
  if (e.target.classList.contains('download-btn')) {
    const idx = e.target.getAttribute('data-idx');
    const item = analysisHistory[idx];
    const blob = new Blob([
      `Resume Score: ${item.score}/100\nSuggestions:\n${item.suggestions.join('\n')}\n\nExtracted Text:\n${item.text}`
    ], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'resume-analysis.txt';
    a.click();
  }
};

newAnalysisBtn.onclick = () => {
  resultCard.style.display = 'none';
  form.reset();
};

clearHistoryBtn.onclick = () => {
  analysisHistory = [];
  saveHistory();
  renderHistory();
};

renderHistory();
