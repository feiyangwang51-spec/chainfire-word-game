// CHAINFIRE — browser wiring: screens, timer, heat-map alphabet, sounds.
// All game rules live in game.js (ChainfireCore); this file only presents them.

(function () {
  'use strict';

  const words = window.CF_WORDS.split(/\s+/).filter(Boolean);
  const $ = (id) => document.getElementById(id);
  const els = {
    title: $('screen-title'), game: $('screen-game'), over: $('screen-over'),
    score: $('hud-score'), chain: $('hud-chain'), mult: $('hud-mult'), strikes: $('hud-strikes'),
    timerBar: $('timer-bar'), lastWord: $('last-word'), nextLetter: $('next-letter'),
    remaining: $('remaining'), input: $('word-input'), message: $('message'),
    alphabet: $('alphabet'), history: $('history'),
    overTitle: $('over-title'), overReason: $('over-reason'),
    finalScore: $('final-score'), finalChain: $('final-chain'),
    finalBurned: $('final-burned'), finalBest: $('final-best'), overChain: $('over-chain'),
    overlay: $('rules-overlay'),
  };

  let game = null;
  let timerId = null;
  let timeLeft = 0; // seconds, fractional
  let audioCtx = null;

  // ---- tiny generated sounds (no audio files) ----
  function beep(freq, dur, type, when) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime + (when || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + dur);
    } catch (e) { /* sound is decoration; never break the game */ }
  }
  const sndAccept = () => { beep(520, 0.09, 'triangle'); beep(780, 0.12, 'triangle', 0.07); };
  const sndError = () => beep(140, 0.18, 'sawtooth');
  const sndBurn = () => { beep(300, 0.15, 'square'); beep(190, 0.22, 'square', 0.1); };
  const sndOver = () => { beep(392, 0.16, 'triangle'); beep(330, 0.16, 'triangle', 0.15); beep(262, 0.3, 'triangle', 0.3); };

  // ---- alphabet heat map ----
  const tiles = {};
  function buildAlphabet() {
    els.alphabet.innerHTML = '';
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c);
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.innerHTML = ch.toUpperCase() + '<span class="heat-dots"></span>';
      tile.title = 'Click to spell';
      tile.addEventListener('click', () => onTileClick(ch));
      els.alphabet.appendChild(tile);
      tiles[ch] = tile;
    }
  }

  function onTileClick(ch) {
    if (!game || game.state.over) return;
    const st = game.state;
    if (st.burned.has(ch) && !(els.input.value.length === 0 && ch === st.requiredLetter)) {
      setMessage(`“${ch.toUpperCase()}” has burned out — it can only open a word now.`, 'bad');
      sndError();
      return;
    }
    els.input.value += ch;
    els.input.focus();
  }

  function renderAlphabet() {
    const st = game.state;
    for (const ch of Object.keys(tiles)) {
      const heat = st.heat[ch] || 0;
      const tile = tiles[ch];
      tile.className = 'tile'
        + (st.burned.has(ch) ? ' burned' : heat > 0 ? ' heat-' + heat : '')
        + (ch === st.requiredLetter && !st.over ? ' required' : '');
      tile.querySelector('.heat-dots').textContent = '●'.repeat(heat) + '○'.repeat(Math.max(0, game.burnThreshold - heat));
    }
  }

  // ---- rendering ----
  function setMessage(text, kind) {
    els.message.textContent = text;
    els.message.className = 'message' + (kind ? ' ' + kind : '');
  }

  function render() {
    const st = game.state;
    els.score.textContent = st.score;
    els.chain.textContent = st.chain;
    els.mult.textContent = '×' + (1 + Math.floor(st.chain / 5));
    els.strikes.textContent = '✕'.repeat(st.strikes) + '·'.repeat(3 - st.strikes);
    els.lastWord.textContent = st.currentWord.toUpperCase();
    els.nextLetter.textContent = st.requiredLetter.toUpperCase();
    const rem = game.remainingCount();
    els.remaining.innerHTML = `<b>${rem}</b> word${rem === 1 ? '' : 's'} still possible from “${st.requiredLetter.toUpperCase()}” — the fire is closing in.`;
    renderAlphabet();
  }

  function addChip(word, pts, isStart) {
    const chip = document.createElement('span');
    chip.className = 'chip' + (isStart ? ' start' : '');
    chip.textContent = word;
    if (pts != null) {
      const s = document.createElement('span');
      s.className = 'pts';
      s.textContent = '+' + pts;
      chip.appendChild(s);
    }
    els.history.appendChild(chip);
  }

  // ---- timer ----
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function startTimer() {
    stopTimer();
    timeLeft = game.turnSeconds();
    paintTimer();
    timerId = setInterval(() => {
      timeLeft -= 0.1;
      paintTimer();
      if (timeLeft <= 0) {
        stopTimer();
        const res = game.timeout();
        sndError();
        if (res.over) return endGame();
        setMessage(res.message + ` Strike ${res.strikes} of 3 — same letter, fresh clock.`, 'bad');
        render();
        startTimer();
      }
    }, 100);
  }
  function paintTimer() {
    const total = game ? game.turnSeconds() : 45;
    const pct = Math.max(0, (timeLeft / total) * 100);
    els.timerBar.style.width = pct + '%';
    els.timerBar.className = pct < 25 ? 'low' : '';
    els.timerBar.id = 'timer-bar';
  }

  // ---- flow ----
  function show(screen) {
    for (const s of [els.title, els.game, els.over]) s.classList.add('hidden');
    screen.classList.remove('hidden');
  }

  function newGame() {
    game = window.ChainfireCore.createGame(words);
    els.history.innerHTML = '';
    const startWord = game.start();
    addChip(startWord, null, true);
    setMessage(`The chain opens with ${startWord.toUpperCase()}. Your word must start with “${game.state.requiredLetter.toUpperCase()}”.`, '');
    show(els.game);
    render();
    startTimer();
    els.input.value = '';
    els.input.focus();
  }

  function submitCurrent() {
    if (!game || game.state.over) return;
    const res = game.submit(els.input.value);
    if (res.ok) {
      sndAccept();
      if (res.burnedNow && res.burnedNow.length) sndBurn();
      addChip(res.word, res.gained, false);
      els.input.value = '';
      setMessage(res.message + (res.over ? '' : ` Next: start with “${game.state.requiredLetter.toUpperCase()}”.`), 'good');
      render();
      if (res.over) return endGame();
      startTimer();
    } else {
      sndError();
      setMessage(res.message + (res.over ? '' : ` Strike ${res.strikes} of 3.`), 'bad');
      render();
      if (res.over) return endGame();
      els.input.focus();
    }
  }

  function endGame() {
    stopTimer();
    sndOver();
    const st = game.state;
    let best = st.score;
    try {
      best = Math.max(st.score, Number(localStorage.getItem('chainfire-best') || 0));
      localStorage.setItem('chainfire-best', String(best));
    } catch (e) { /* storage may be unavailable in a sandbox; ignore */ }
    if (st.overReason === 'burned-out') {
      els.overTitle.textContent = 'You out-burned the dictionary!';
      els.overReason.textContent = 'No legal word remains — the alphabet burned down around your chain. That is the rarest ending in CHAINFIRE: the fire did not beat you, it ran out of fuel.';
    } else {
      els.overTitle.textContent = 'Three strikes — the chain breaks.';
      els.overReason.textContent = `The fire wins this round. Watch the heat dots under each letter: a letter used inside ${game.burnThreshold} words burns out, so spread your words across the alphabet.`;
    }
    els.finalScore.textContent = st.score;
    els.finalChain.textContent = st.chain;
    els.finalBurned.textContent = st.burned.size;
    els.finalBest.textContent = best;
    els.overChain.textContent = Array.from(st.used).join(' → ').toUpperCase();
    show(els.over);
  }

  // ---- events ----
  $('btn-start').addEventListener('click', newGame);
  $('btn-again').addEventListener('click', newGame);
  $('btn-play').addEventListener('click', submitCurrent);
  els.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitCurrent(); });
  $('btn-hint').addEventListener('click', () => {
    if (!game || game.state.over) return;
    const hint = game.hint();
    if (hint) {
      els.input.value = hint;
      setMessage(`Hint: “${hint.toUpperCase()}” works. Press Enter to play it (−10 points).`, '');
      render();
      els.input.focus();
    } else {
      setMessage('No hint — no word is possible. The fire has won.', 'bad');
    }
  });
  $('btn-rules').addEventListener('click', () => { stopTimer(); els.overlay.classList.remove('hidden'); });
  $('btn-close-rules').addEventListener('click', () => {
    els.overlay.classList.add('hidden');
    if (game && !game.state.over && !timerId) startTimer();
    els.input.focus();
  });

  buildAlphabet();
})();
