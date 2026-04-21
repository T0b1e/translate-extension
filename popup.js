// ── DOM references ────────────────────────────────────────────────────────

const sourceLangEl = document.getElementById("sourceLang");
const targetLangEl = document.getElementById("targetLang");
const saveBtnEl    = document.getElementById("saveBtn");
const statusEl     = document.getElementById("status");
const toggleEl     = document.getElementById("enabledToggle");
const recentList   = document.getElementById("recentList");
const noWords      = document.getElementById("noWords");

// ── Initialization ────────────────────────────────────────────────────────

chrome.storage.sync.get(
  { sourceLang: "auto", targetLang: "th", enabled: true },
  (settings) => {
    sourceLangEl.value = settings.sourceLang;
    targetLangEl.value = settings.targetLang;
    toggleEl.checked   = settings.enabled;
    applyDisabledState(settings.enabled);
  }
);

chrome.storage.local.get({ notes: [] }, ({ notes }) => {
  renderRecent(notes.slice(0, 5));
});

// ── Event handlers ────────────────────────────────────────────────────────

toggleEl.addEventListener("change", () => {
  const enabled = toggleEl.checked;
  chrome.storage.sync.set({ enabled });
  applyDisabledState(enabled);
});

saveBtnEl.addEventListener("click", () => {
  chrome.storage.sync.set(
    { sourceLang: sourceLangEl.value, targetLang: targetLangEl.value },
    () => {
      statusEl.textContent = "Saved!";
      setTimeout(() => {
        statusEl.textContent = "";
      }, 1500);
    }
  );
});

// ── Render functions ──────────────────────────────────────────────────────

function applyDisabledState(enabled) {
  document.body.classList.toggle("disabled", !enabled);
}

function renderRecent(notes) {
  recentList.innerHTML = "";

  if (notes.length === 0) {
    noWords.style.display = "block";
    return;
  }

  noWords.style.display = "none";

  notes.forEach((note) => {
    let posHtml = "";
    if (note.partOfSpeech) {
      posHtml = `<span class="rw-pos">${escapeHtml(note.partOfSpeech)}</span>`;
    }

    const listItem = document.createElement("li");
    listItem.innerHTML = `
      <span class="rw-word" title="${escapeHtml(note.word)}">${escapeHtml(note.word)}</span>
      <span class="rw-arrow">→</span>
      <span class="rw-translation" title="${escapeHtml(note.translation)}">${escapeHtml(note.translation)}</span>
      ${posHtml}
    `;
    recentList.appendChild(listItem);
  });
}

// ── Utility ───────────────────────────────────────────────────────────────

function escapeHtml(text = "") {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
