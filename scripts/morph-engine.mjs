export const kinds = ["prefix", "root / base", "suffix", "initial combining form", "final combining form"];
export const normalize = word => String(word ?? "").trim().toLowerCase();
export const labelPart = p => {
  if (p.kind === "prefix" || p.kind === "initial combining form") return p.term + "–";
  if (p.kind === "suffix" || p.kind === "final combining form") return "–" + p.term;
  return p.term;
};
export const parseLexicon = text => new Set(text.split(/\r?\n/).map(s => s.trim()).filter(s => /^[a-z]{2,}$/.test(s)));
export function shuffled(items, random = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function assemble(parts) { return parts.map(p => p.term).join(""); }
export function checkWord(word, lexicon) {
  const n = normalize(word);
  if (!/^[a-z]{2,}$/.test(n)) return "unsupported";
  return lexicon.has(n) ? "listed" : "unlisted";
}
export function createChoices(round, bank, lexicon, count = 2, random = Math.random) {
  const byId = new Map(bank.map(p => [p.id, p]));
  const realParts = round.parts.map(id => byId.get(id));
  if (realParts.some(p => !p) || assemble(realParts) !== round.word || !lexicon.has(round.word)) throw Error("Invalid real-word record");
  if (![2, 4].includes(count)) throw Error("Unsupported choice count");
  const candidates = new Map();
  realParts.forEach((p, i) => {
    for (const alternate of bank) {
      if (alternate.kind !== p.kind || alternate.term === p.term) continue;
      const parts = [...realParts];
      parts[i] = alternate;
      const word = assemble(parts);
      if (!/^[a-z]{5,24}$/.test(word) || lexicon.has(word) || candidates.has(word)) continue;
      const distance = Math.abs(alternate.term.length - p.term.length);
      candidates.set(word, {word, parts: parts.map(item => item.id), distance, listed: false});
    }
  });
  // Similar-length alternatives made by substituting exactly one compatible part.
  // This is a membership test, not proof that an unlisted word has never been used.
  const pool = [...candidates.values()].sort((a, b) => a.distance - b.distance);
  if (pool.length < count - 1) throw Error("Not enough safe choices");
  const shortlist = pool.slice(0, Math.max(count - 1, Math.min(24, pool.length)));
  const wrong = shuffled(shortlist, random).slice(0, count-1);
  return shuffled([{word: round.word, parts: round.parts, listed:true}, ...wrong], random);
}
export async function loadResources() {
  const [bank, words, extra] = await Promise.all([
    fetch(new URL("../data/word-lab-bank.json", import.meta.url)),
    fetch(new URL("../data/scowl-us.txt", import.meta.url)),
    fetch(new URL("../data/scowl-us-large-extra.txt", import.meta.url))
  ]);
  if (!bank.ok || !words.ok || !extra.ok) throw Error("Word resources could not be loaded.");
  const data = await bank.json(), lexicon = parseLexicon((await words.text()) + "\n" + (await extra.text()));
  const byId = new Map(data.parts.map(p => [p.id,p]));
  // Fail closed if the game bank and reference list ever drift apart.
  const rounds = data.rounds.filter(r => r.parts.every(id => byId.has(id)) &&
     assemble(r.parts.map(id=>byId.get(id))) === r.word && lexicon.has(r.word));
  if (!rounds.length || !lexicon.size) throw Error("No valid word rounds found.");
  return {bank:data.parts, rounds, lexicon};
}
