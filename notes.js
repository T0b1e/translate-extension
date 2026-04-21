// ── DOM references ────────────────────────────────────────────────────────

const notesList = document.getElementById("notesList");
const emptyMsg  = document.getElementById("empty");
const searchEl  = document.getElementById("search");
const clearBtn  = document.getElementById("clearBtn");
const wordCount = document.getElementById("wordCount");

// ── State ─────────────────────────────────────────────────────────────────

let allNotes = [];

// ── Data functions ────────────────────────────────────────────────────────

function loadNotes() {
  chrome.storage.local.get({ notes: [] }, ({ notes }) => {
    allNotes = notes;
    render(notes);
  });
}

function render(notes) {
  notesList.innerHTML = "";
  wordCount.textContent = allNotes.length > 0 ? `(${allNotes.length})` : "";

  if (notes.length === 0) {
    emptyMsg.style.display = "block";
    return;
  }

  emptyMsg.style.display = "none";

  notes.forEach((note, index) => {
    let posHtml = "";
    if (note.partOfSpeech) {
      posHtml = `<span class="note-pos">${escapeHtml(note.partOfSpeech)}</span>`;
    }

    let phoneticHtml = "";
    if (note.phonetic) {
      phoneticHtml = `<div class="note-phonetic">/${escapeHtml(note.phonetic)}/</div>`;
    }

    const listItem = document.createElement("li");
    listItem.innerHTML = `
      <div class="note-body">
        <div class="note-word-row">
          <span class="note-word">${escapeHtml(note.word)}</span>
          ${posHtml}
        </div>
        <div class="note-translation">${escapeHtml(note.translation)}</div>
        ${phoneticHtml}
        <div class="note-date">${formatDate(note.savedAt)}</div>
      </div>
      <button class="note-delete" data-index="${index}" title="Delete">×</button>
    `;
    notesList.appendChild(listItem);
  });
}

// ── Event handlers ────────────────────────────────────────────────────────

searchEl.addEventListener("input", () => {
  const query = searchEl.value.toLowerCase();
  const filtered = allNotes.filter((note) => {
    return (
      note.word.toLowerCase().includes(query) ||
      note.translation.toLowerCase().includes(query)
    );
  });
  render(filtered);
});

notesList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".note-delete");
  if (!deleteButton) return;
  const index = parseInt(deleteButton.dataset.index, 10);
  allNotes.splice(index, 1);
  chrome.storage.local.set({ notes: allNotes }, loadNotes);
});

clearBtn.addEventListener("click", () => {
  if (!confirm("Clear all saved words?")) return;
  chrome.storage.local.set({ notes: [] }, loadNotes);
});

// ── Utility ───────────────────────────────────────────────────────────────

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// ── Initialize ────────────────────────────────────────────────────────────

loadNotes();
