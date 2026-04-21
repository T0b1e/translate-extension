// ── Message listener ──────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "TRANSLATE") {
    translateWord(message.word, message.sourceLang, message.targetLang)
      .then((result) => sendResponse({ success: true, data: result }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true; // keep message channel open for async sendResponse
  }
});

// ── Translation ───────────────────────────────────────────────────────────

async function translateWord(word, sourceLang, targetLang) {
  const url = buildTranslationUrl(word, sourceLang, targetLang);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Translation API error (${response.status})`);
  }

  const responseData = await response.json();

  const translation = parseMainTranslation(responseData);
  if (!translation) {
    throw new Error("Empty translation response");
  }

  const detectedLang = responseData[2] || sourceLang;
  const phonetic = responseData[0]?.[0]?.[3] ?? null;
  const { partOfSpeech, alternatives } = parseDictionary(responseData, translation);

  return { word, translation, phonetic, partOfSpeech, alternatives, sourceLang: detectedLang, targetLang };
}

// ── URL builder ───────────────────────────────────────────────────────────

function buildTranslationUrl(word, sourceLang, targetLang) {
  const encodedWord = encodeURIComponent(word);
  return (
    `https://translate.googleapis.com/translate_a/single` +
    `?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&dt=bd&dt=rm&q=${encodedWord}`
  );
}

// ── Response parsers ──────────────────────────────────────────────────────

// json[0] = array of translation chunks, each chunk[0] is the translated text
function parseMainTranslation(responseData) {
  if (!Array.isArray(responseData[0])) {
    return null;
  }

  return responseData[0]
    .map((chunk) => chunk[0])
    .filter(Boolean)
    .join("")
    .trim() || null;
}

// json[1] = [ [pos, [[alt, synonyms], ...], base_word], ... ]
function parseDictionary(responseData, translation) {
  if (!Array.isArray(responseData[1])) {
    return { partOfSpeech: null, alternatives: [] };
  }

  const dictionaryEntries = responseData[1];
  const partOfSpeech = dictionaryEntries[0]?.[0] ?? null;

  const seen = new Set([translation.toLowerCase()]);
  const alternatives = [];

  for (const posGroup of dictionaryEntries) {
    const groupEntries = posGroup[1] || [];
    for (const entry of groupEntries) {
      const alternativeWord = entry[0];
      if (alternativeWord && !seen.has(alternativeWord.toLowerCase())) {
        seen.add(alternativeWord.toLowerCase());
        alternatives.push(alternativeWord);
        if (alternatives.length >= 3) {
          break;
        }
      }
    }
    if (alternatives.length >= 3) {
      break;
    }
  }

  return { partOfSpeech, alternatives };
}
