// CHAINFIRE — core game logic. Pure and DOM-free so it can be unit-tested in Node.
//
// The twist: the alphabet burns. Every letter inside a word you play gets hotter
// (the opening letter is the fireproof chain link and does not heat up); once a
// letter has been used inside BURN_THRESHOLD different played words, it burns
// out and may never appear inside a word again — it can only open one, as the
// chain link. The playable space shrinks every turn, so routes through the
// alphabet must be planned.

const RARE_LETTERS = new Set(['j', 'q', 'x', 'z']);
const BURN_THRESHOLD = 6;      // default uses in distinct played words before a letter burns out
                               // (balance-swept: threshold 3 ended every game at ~8 words;
                               //  6 gives a perfect player a ~20-word chain while the fire
                               //  visibly closes in — humans end sooner on strikes/time)
const MAX_STRIKES = 3;         // invalid words / timeouts allowed
const MIN_WORD_LEN = 3;
const HINT_COST = 10;

function turnSeconds(chain) {
  // Turns get a little tighter as the chain grows: 45s down to a 20s floor.
  return Math.max(20, 45 - Math.floor(chain / 2));
}

function createGame(words, rng, opts) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  const options = opts || {};
  const burnThreshold = options.burnThreshold || BURN_THRESHOLD;
  // The opening letter is the fireproof chain link: by default it does not heat up.
  // Only letters inside the word (positions 1..n) feed the fire.
  const heatInsideOnly = options.heatInsideOnly !== false;
  // Harden the dictionary: nothing under the minimum length or outside a-z can
  // ever be offered as playable (a stray short token in the list must not create
  // a "playable" word the validator would then reject).
  const clean = words.filter((w) => /^[a-z]+$/.test(w) && w.length >= MIN_WORD_LEN);
  const dict = new Set(clean);
  const byFirst = new Map(); // first letter -> array of words
  for (const w of clean) {
    if (!byFirst.has(w[0])) byFirst.set(w[0], []);
    byFirst.get(w[0]).push(w);
  }

  const state = {
    started: false,
    over: false,
    overReason: null,      // 'strikes' | 'burned-out'
    currentWord: null,
    requiredLetter: null,
    used: new Set(),
    heat: {},              // letter -> number of played words containing it
    burned: new Set(),
    score: 0,
    strikes: 0,
    chain: 0,              // words played by the player (start word not counted)
  };

  function isPlayable(w) {
    if (state.used.has(w)) return false;
    for (let i = 1; i < w.length; i++) {
      if (state.burned.has(w[i])) return false;
    }
    return true;
  }

  function playableWords() {
    const pool = byFirst.get(state.requiredLetter) || [];
    return pool.filter(isPlayable);
  }

  function pickStartWord() {
    // A fair start: at least 5 letters, and an ending letter with a healthy pool.
    const candidates = clean.filter((w) => {
      if (w.length < 5) return false;
      const next = w[w.length - 1];
      const pool = (byFirst.get(next) || []).filter((x) => x !== w);
      return pool.length >= 6;
    });
    return candidates[Math.floor(rand() * candidates.length)];
  }

  function start() {
    const w = pickStartWord();
    state.started = true;
    state.currentWord = w;
    state.requiredLetter = w[w.length - 1];
    state.used.add(w);
    return w;
  }

  function fail(message) {
    state.strikes += 1;
    if (state.strikes >= MAX_STRIKES) {
      state.over = true;
      state.overReason = 'strikes';
    }
    return { ok: false, message, strikes: state.strikes, over: state.over };
  }

  function submit(raw) {
    if (state.over) return { ok: false, message: 'The game is over.', over: true };
    const word = String(raw || '').trim().toLowerCase();

    if (!/^[a-z]+$/.test(word) || word.length < MIN_WORD_LEN) {
      return fail('Words are at least 3 letters, A–Z only.');
    }
    if (word[0] !== state.requiredLetter) {
      return fail(`Your word must start with “${state.requiredLetter.toUpperCase()}” — the last letter of ${state.currentWord.toUpperCase()}.`);
    }
    if (!dict.has(word)) {
      return fail(`“${word.toUpperCase()}” is not in the game's dictionary.`);
    }
    if (state.used.has(word)) {
      return fail(`“${word.toUpperCase()}” has already been played.`);
    }
    for (let i = 1; i < word.length; i++) {
      if (state.burned.has(word[i])) {
        return fail(`The letter “${word[i].toUpperCase()}” has burned out — it can only open a word now, never appear inside one.`);
      }
    }

    // --- accept the word ---
    const multiplier = 1 + Math.floor(state.chain / 5);
    let rareBonus = 0;
    for (const ch of word) if (RARE_LETTERS.has(ch)) rareBonus += 2;
    const gained = (word.length + rareBonus) * multiplier;
    state.score += gained;
    state.chain += 1;
    state.used.add(word);

    const burnedNow = [];
    const heated = heatInsideOnly ? word.slice(1) : word;
    for (const ch of new Set(heated)) {
      state.heat[ch] = (state.heat[ch] || 0) + 1;
      if (state.heat[ch] >= burnThreshold && !state.burned.has(ch)) {
        state.burned.add(ch);
        burnedNow.push(ch);
      }
    }

    state.currentWord = word;
    state.requiredLetter = word[word.length - 1];

    const remaining = playableWords().length;
    if (remaining === 0) {
      state.over = true;
      state.overReason = 'burned-out';
    }
    return {
      ok: true,
      word,
      gained,
      multiplier,
      burnedNow,
      remaining,
      over: state.over,
      message: burnedNow.length
        ? `+${gained}. The letter${burnedNow.length > 1 ? 's' : ''} ${burnedNow.map((c) => c.toUpperCase()).join(', ')} burned out!`
        : `+${gained}.`,
    };
  }

  function timeout() {
    if (state.over) return { ok: false, over: true };
    return fail('Time! The word got away from you.');
  }

  function hint() {
    const pool = playableWords();
    if (!pool.length) return null;
    state.score = Math.max(0, state.score - HINT_COST);
    return pool[Math.floor(rand() * pool.length)];
  }

  return {
    state,
    burnThreshold,
    start,
    submit,
    timeout,
    hint,
    playableWords,
    remainingCount: () => playableWords().length,
    turnSeconds: () => turnSeconds(state.chain),
  };
}

const ChainfireCore = { createGame, turnSeconds, BURN_THRESHOLD, MAX_STRIKES, HINT_COST };
if (typeof window !== 'undefined') window.ChainfireCore = ChainfireCore;
if (typeof module !== 'undefined' && module.exports) module.exports = ChainfireCore;
