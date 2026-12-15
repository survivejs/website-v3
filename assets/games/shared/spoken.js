// Recognition may add sentence punctuation or split a compound. Compare the
// complete utterance with the displayed target, including any required article.
function phrase(text) {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '')
    .replace(/[.,;:!?…]?\s+/gu, '');
}

function german(text) {
  return text.replaceAll('ß', 'ss').replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
}

// Speech engines may dictate "l’école" as "l école" or "cœur" as "coeur".
// Keep the article and accents: "ou" and "où" are different answers.
function french(text) {
  return text.replace(/['’ʼ‐‑-]/gu, '').replaceAll('œ', 'oe').replaceAll('æ', 'ae');
}

export function selectSpoken(transcripts, targets, language) {
  const fold = language === 'de' ? german : language === 'fr' ? french : null;
  const words = targets.map((target) => phrase(target.word));
  for (const transcript of transcripts) {
    if (typeof transcript !== 'string') continue;
    const heard = phrase(transcript);
    if (!heard) continue;
    const index = words.indexOf(heard);
    if (index >= 0) return targets[index];
    if (fold) {
      const folded = fold(heard);
      const matches = targets.filter((_, i) => fold(words[i]) === folded);
      if (matches.length === 1) return matches[0];
    }
  }
}
