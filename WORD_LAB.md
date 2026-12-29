# Word Creator: Real Words and Word Lab

Two related experiences, inspired by the Amalgamator's encounter, accretion,
cognitive primacy and lineage principles. No backend or credential required.

## Real Words

- Choose one listed word against one or three plausible constructions.
- Themes: Everyday, Science, Language and society, Astronomy.
- Every curated word matches the local lexicon. Each distractor is made by
  substituting exactly one compatible element and rejecting known list
  members. Unlisted does **not** mean no person has ever used a word.
- Reveals the real word's authored gloss and its components; allows transfer
  of that ordered configuration to Word Lab.
- Scores/streaks are session-local. No repeated challenge until the theme
  pool is exhausted.

## Word Lab

- 274 curated word parts, with original glosses, across five classifications.
- Search, filter, add up to eight elements, introduce custom elements,
  reorder, shuffle, clear, undo part changes and edit the proposed spelling.
- Capture a hypothesis, intended meaning and context before revealing the
  local lexicon result. Save the configuration, time, notes and result.
- Discoveries and custom elements are stored in browser-local storage.
  A JSON export/import provides portable backups; import merges by ID and
  ignores duplicates. No community or cross-device activity is simulated.

## Source and boundaries

The English **spelling reference**, not a dictionary of definitions, is the
official SCOWL/English Speller Database American English standard and large lists from
[en-wl/wordlist-diff](https://github.com/en-wl/wordlist-diff/tree/rel-2026.02.25),
release 2026.02.25, filtered to unique lowercase ASCII alphabetic spellings
of length 2 or greater: **126,738** entries. Copyright 2000–2026 Kevin Atkinson;
the full applicable upstream notice is in
[data/SCOWL-Copyright.txt](data/SCOWL-Copyright.txt).
The 124 game records are curated for straightforward literal component
assembly and use independently written short glosses. Classifications are
educational and not exhaustive linguistic or etymological claims. There is
no claim that the dataset covers Merriam-Webster's Twelfth Edition.
Optional Merriam-Webster links are ordinary human-driven lookup links.

## Verification

Run from the repository root:

```sh
node --test tests/word-lab.test.mjs tests/word-lab-ui.test.mjs
```

The tests check the source list, data uniqueness, every starter round's
ordered assembly, exactly one listed choice at both difficulty settings
across multiple seeds, and DOM-controller interaction using a lightweight
test harness. It is not a visual browser test.

To try locally, serve the root directory (`python -m http.server 8080`),
then open `http://localhost:8080/real-words.html` or
`http://localhost:8080/word-lab.html`.

The original Word Creator and legacy game remain intact; homepage
navigation adds the two new experiences.
