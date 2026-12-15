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

export function selectSpoken(transcripts, targets, language) {
  const words = targets.map((target) => phrase(target.word));
  for (const transcript of transcripts) {
    if (typeof transcript !== 'string') continue;
    const heard = phrase(transcript);
    if (!heard) continue;
    const index = words.indexOf(heard);
    if (index >= 0) return targets[index];
    if (language === 'de') {
      const folded = german(heard);
      const matches = targets.filter((_, i) => german(words[i]) === folded);
      if (matches.length === 1) return matches[0];
    }
  }
}
