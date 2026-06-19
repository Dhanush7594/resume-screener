const screeningId = new URLSearchParams(window.location.search).get('id');
const candidateList = document.getElementById('candidateList');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
let candidates = [];

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function recommendation(score) {
  if (score >= 80) return ['Strong match', 'rec-strong'];
  if (score >= 65) return ['Good match', 'rec-good'];
  if (score >= 45) return ['Partial match', 'rec-partial'];
  return ['Low match', 'rec-poor'];
}

function scoreClass(score) {
  return score >= 70 ? 'score-high' : score >= 45 ? 'score-mid' : 'score-low';
}

function tags(items, type, fallback) {
  return items.length
    ? items.map((item) => `<span class="skill-tag ${type}">${escapeHtml(item)}</span>`).join('')
    : `<span class="muted small">${fallback}</span>`;
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = candidates.filter((candidate) => `${candidate.name} ${candidate.originalName} ${candidate.matchedSkills.join(' ')}`.toLowerCase().includes(query));
  if (sortSelect.value === 'desc') visible.sort((a, b) => b.score - a.score);
  if (sortSelect.value === 'asc') visible.sort((a, b) => a.score - b.score);
  if (sortSelect.value === 'name') visible.sort((a, b) => a.name.localeCompare(b.name));

  candidateList.innerHTML = visible.length ? visible.map((candidate) => {
    const originalRank = candidates.slice().sort((a, b) => b.score - a.score).findIndex((item) => item._id === candidate._id) + 1;
    const [label, recClass] = recommendation(candidate.score);
    const rankClass = ['gold', 'silver', 'bronze'][originalRank - 1] || '';
    const color = candidate.score >= 70 ? '#10b981' : candidate.score >= 45 ? '#f59e0b' : '#ef4444';
    return `<article class="candidate-card ${originalRank === 1 ? 'top' : ''}">
      <div class="card-top">
        <div class="rank-badge ${rankClass}">#${originalRank}</div>
        <div class="candidate-info">
          <div class="candidate-name">${escapeHtml(candidate.name)}</div>
          <div class="candidate-file">${escapeHtml(candidate.originalName)}</div>
        </div>
        <div class="score-block">
          <div class="score-number ${scoreClass(candidate.score)}">${candidate.score}%</div>
          <div class="score-bar-wrap"><div class="score-bar" style="width:${candidate.score}%;background:${color}"></div></div>
        </div>
      </div>
      <span class="recommendation ${recClass}">${label}</span>
      <p class="summary">${escapeHtml(candidate.summary)}</p>
      <div class="factor-grid">
        <span>Skills <b>${candidate.factors.skills}%</b></span><span>Experience <b>${candidate.factors.experience}%</b></span>
        <span>Education <b>${candidate.factors.education}%</b></span><span>Keywords <b>${candidate.factors.keywords}%</b></span>
      </div>
      <div class="skills-section">
        <div class="skills-group"><div class="skills-label">Matching skills</div><div class="skills-tags">${tags(candidate.matchedSkills, 'skill-match', 'No exact skills identified')}</div></div>
        <div class="skills-group"><div class="skills-label">Missing skills</div><div class="skills-tags">${tags(candidate.missingSkills, 'skill-missing', 'No missing skills identified')}</div></div>
      </div>
      <a class="preview-link" href="/api/screenings/${encodeURIComponent(screeningId)}/candidates/${candidate._id}/resume" target="_blank">Preview resume</a>
    </article>`;
  }).join('') : '<div class="no-results">No candidates match your search.</div>';
}

async function loadResults() {
  if (!screeningId) return showError('No screening was selected. Start a new screening.');
  try {
    const response = await fetch(`/api/screenings/${encodeURIComponent(screeningId)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    candidates = data.candidates;
    const average = candidates.length ? Math.round(candidates.reduce((sum, candidate) => sum + candidate.score, 0) / candidates.length) : 0;
    const topScore = candidates.length ? Math.max(...candidates.map((candidate) => candidate.score)) : 0;
    document.getElementById('statsRow').innerHTML = `
      <div class="stat-card"><div class="stat-value">${candidates.length}</div><div class="stat-label">Candidates</div></div>
      <div class="stat-card"><div class="stat-value">${average}%</div><div class="stat-label">Average score</div></div>
      <div class="stat-card"><div class="stat-value">${topScore}%</div><div class="stat-label">Top score</div></div>`;
    document.getElementById('exportBtn').href = `/api/screenings/${encodeURIComponent(screeningId)}/export`;
    render();
  } catch (error) {
    showError(error.message || 'Unable to load results.');
  }
}

function showError(message) {
  candidateList.innerHTML = '';
  const box = document.getElementById('errorBox');
  box.textContent = message;
  box.classList.remove('hidden');
}

searchInput.addEventListener('input', render);
sortSelect.addEventListener('change', render);
loadResults();
