// ── State ─────────────────────────────────────────────────────────────────

let popup = null;

// ── Event listeners ───────────────────────────────────────────────────────

document.addEventListener("dblclick", async () => {
  const { enabled } = await getSetting("enabled", true);
  if (!enabled) return;

  const selection = window.getSelection();
  const word = selection?.toString().trim();
  if (!word || word.length === 0) return;

  removePopup();

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  showLoading(rect);

  const { sourceLang, targetLang } = await getSettings();

  chrome.runtime.sendMessage(
    { type: "TRANSLATE", word, sourceLang, targetLang },
    (response) => {
      removePopup();
      if (!response || !response.success) {
        showErrorPopup(rect, word);
        return;
      }
      showPopup(rect, response.data);
    }
  );
});

document.addEventListener("click", (event) => {
  if (popup && !popup.contains(event.target)) {
    removePopup();
  }
});

// ── Storage helpers ───────────────────────────────────────────────────────

function getSetting(key, defaultValue) {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ [key]: defaultValue }, (result) => resolve(result));
  });
}

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(
      { sourceLang: "auto", targetLang: "th" },
      (settings) => resolve(settings)
    );
  });
}

// ── Popup rendering ───────────────────────────────────────────────────────

function showLoading(rect) {
  popup = createPopupElement(rect);
  popup.innerHTML = `<span class="tl-loading">Translating…</span>`;
  document.body.appendChild(popup);
}

function showErrorPopup(rect, word) {
  popup = createPopupElement(rect);
  popup.innerHTML = `
    <div class="tl-word">${escapeHtml(word)}</div>
    <div class="tl-error">Translation failed. Try again.</div>
  `;
  document.body.appendChild(popup);
}

function showPopup(rect, data) {
  const { word, translation, phonetic, partOfSpeech, alternatives } = data;

  popup = createPopupElement(rect);

  let posHtml = "";
  if (partOfSpeech) {
    posHtml = `<span class="tl-pos">${escapeHtml(partOfSpeech)}</span>`;
  }

  let phoneticHtml = "";
  if (phonetic) {
    phoneticHtml = `<div class="tl-phonetic">/${escapeHtml(phonetic)}/</div>`;
  }

  let altsHtml = "";
  if (alternatives && alternatives.length > 0) {
    const altTags = alternatives
      .map((alternative) => `<span class="tl-alt">${escapeHtml(alternative)}</span>`)
      .join("");
    altsHtml = `
      <div class="tl-alts">
        <span class="tl-alts-label">Also: </span>
        ${altTags}
      </div>
    `;
  }

  popup.innerHTML = `
    <div class="tl-header">
      <div class="tl-word">${escapeHtml(word)}</div>
      ${posHtml}
    </div>
    <div class="tl-translation">${escapeHtml(translation)}</div>
    ${phoneticHtml}
    ${altsHtml}
    <div class="tl-divider"></div>
    <button class="tl-save-btn">＋ Save to Notes</button>
  `;

  const saveButton = popup.querySelector(".tl-save-btn");
  saveButton.addEventListener("click", () => {
    saveWord(word, translation, phonetic, partOfSpeech);
    saveButton.textContent = "✓ Saved";
    saveButton.classList.add("saved");
  });

  document.body.appendChild(popup);
}

function createPopupElement(rect) {
  const element = document.createElement("div");
  element.id = "tl-popup";
  element.style.left = `${rect.left + window.scrollX}px`;
  element.style.top = `${rect.top + window.scrollY - 8}px`;
  return element;
}

function removePopup() {
  if (popup) {
    popup.remove();
    popup = null;
  }
}

// ── Notes ─────────────────────────────────────────────────────────────────

function saveWord(word, translation, phonetic, partOfSpeech) {
  chrome.storage.local.get({ notes: [] }, ({ notes }) => {
    const alreadySaved = notes.some((note) => note.word === word);
    if (!alreadySaved) {
      notes.unshift({ word, translation, phonetic, partOfSpeech, savedAt: Date.now() });
      chrome.storage.local.set({ notes });
    }
  });
}

// ── Utility ───────────────────────────────────────────────────────────────

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
