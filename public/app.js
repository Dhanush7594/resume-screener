const resumeInput = document.getElementById('resumeInput');
const uploadArea = document.getElementById('uploadArea');
const fileList = document.getElementById('fileList');
const form = document.getElementById('screeningForm');
const errorBox = document.getElementById('errorBox');
let selectedFiles = [];

function validFile(file) {
  return ['pdf', 'doc', 'docx'].includes(file.name.split('.').pop().toLowerCase()) && file.size <= 10 * 1024 * 1024;
}

function addFiles(files) {
  const incoming = [...files].filter(validFile);
  selectedFiles = [...selectedFiles, ...incoming]
    .filter((file, index, all) => all.findIndex((item) => item.name === file.name && item.size === file.size) === index)
    .slice(0, 20);
  renderFiles();
}

function renderFiles() {
  fileList.innerHTML = selectedFiles.map((file, index) =>
    `<span class="file-tag">${escapeHtml(file.name)} <button class="remove" type="button" data-index="${index}" aria-label="Remove file">&times;</button></span>`
  ).join('');
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

uploadArea.addEventListener('click', (event) => {
  if (event.target.tagName !== 'LABEL') resumeInput.click();
});
uploadArea.addEventListener('keydown', (event) => { if (event.key === 'Enter') resumeInput.click(); });
resumeInput.addEventListener('change', () => addFiles(resumeInput.files));
['dragenter', 'dragover'].forEach((name) => uploadArea.addEventListener(name, (event) => {
  event.preventDefault();
  uploadArea.classList.add('drag-over');
}));
['dragleave', 'drop'].forEach((name) => uploadArea.addEventListener(name, (event) => {
  event.preventDefault();
  uploadArea.classList.remove('drag-over');
}));
uploadArea.addEventListener('drop', (event) => addFiles(event.dataTransfer.files));
fileList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-index]');
  if (!button) return;
  selectedFiles.splice(Number(button.dataset.index), 1);
  renderFiles();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const jd = document.getElementById('jdInput').value.trim();
  const jdFile = document.getElementById('jdFile').files[0];
  if (!selectedFiles.length || (!jd && !jdFile)) return showError('Add at least one resume and a job description.');

  const data = new FormData();
  selectedFiles.forEach((file) => data.append('resumes', file));
  data.append('jobDescription', jd);
  if (jdFile) data.append('jdFile', jdFile);
  setLoading(true);
  try {
    const response = await fetch('/api/screenings', { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    window.location.href = `/results.html?id=${encodeURIComponent(result.id)}`;
  } catch (error) {
    showError(error.message || 'Unable to analyze the resumes.');
    setLoading(false);
  }
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
}

function setLoading(loading) {
  document.getElementById('analyzeBtn').disabled = loading;
  document.getElementById('btnText').classList.toggle('hidden', loading);
  document.getElementById('btnLoader').classList.toggle('hidden', !loading);
  if (loading) errorBox.classList.add('hidden');
}
