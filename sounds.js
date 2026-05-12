// =============================================
//  SOUND EFFECTS — Web Audio API (no files needed)
//  Tropical / Ko Olina theme
// =============================================
const SFX = (() => {
  let actx = null;

  function getCtx() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    return actx;
  }

  function ready() {
    const c = getCtx();
    if (c.state === 'running') return Promise.resolve(c);
    return c.resume().then(() => c);
  }

  function tone(c, freq, type, start, dur, vol) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  function playStart() {
    ready().then(c => {
      const now = c.currentTime;
      // Ascending tropical fanfare
      [523, 784, 880, 1047, 1319].forEach((f, i) =>
        tone(c, f, 'triangle', now + i * 0.09, 0.18, 0.25)
      );
    });
  }

  function playCaught() {
    ready().then(c => {
      const now = c.currentTime;
      [440, 370, 311, 220].forEach((f, i) =>
        tone(c, f, 'sawtooth', now + i * 0.13, 0.2, 0.22)
      );
    });
  }

  function playRoomTransition() {
    ready().then(c => {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.connect(gain);
      gain.connect(c.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  function playBlobSplat() {
    ready().then(c => {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      const filter = c.createBiquadFilter();
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      filter.type = 'lowpass';
      filter.frequency.value = 600;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  // Whoosh when entering shade (hide activated)
  function playHide() {
    ready().then(c => {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.connect(gain);
      gain.connect(c.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.3);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
      // Second high chime
      tone(c, 1319, 'triangle', now + 0.05, 0.25, 0.12);
      tone(c, 1047, 'triangle', now + 0.15, 0.2, 0.1);
    });
  }

  // Chime when hide wears off
  function playHideEnd() {
    ready().then(c => {
      const now = c.currentTime;
      tone(c, 523, 'triangle', now, 0.15, 0.18);
      tone(c, 392, 'triangle', now + 0.12, 0.18, 0.15);
    });
  }

  function playGameOver() {
    ready().then(c => {
      const now = c.currentTime;
      [370, 349, 311, 220].forEach((f, i) =>
        tone(c, f, 'triangle', now + i * 0.2, 0.28, 0.28)
      );
    });
  }

  let _lastStep = 0;
  function playFootstep() {
    const now = Date.now();
    if (now - _lastStep < 280) return;
    _lastStep = now;
    ready().then(c => {
      const t = c.currentTime;
      const samples = Math.floor(c.sampleRate * 0.05);
      const buf = c.createBuffer(1, samples, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < samples; i++) data[i] = (Math.random() * 2 - 1);
      const src = c.createBufferSource();
      src.buffer = buf;
      const gain = c.createGain();
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1400;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.start(t);
      src.stop(t + 0.06);
    });
  }

  // ---- Background music — tropical/ukulele-ish ----
  // C major pentatonic: C(523) D(587) E(659) G(784) A(880) C5(1047)
  const MELODY = [
    [880,0.2],[1047,0.2],[880,0.2],[784,0.2],
    [659,0.4],[523,0.4],
    [784,0.2],[880,0.2],[1047,0.2],[880,0.2],
    [784,0.6],[659,0.2],
    [659,0.2],[784,0.2],[880,0.2],[1047,0.2],
    [880,0.4],[784,0.4],
    [659,0.2],[523,0.2],[659,0.2],[784,0.2],
    [523,0.8]
  ];

  const BASS = [
    [131,0.8],[165,0.8],[196,0.8],[220,0.8],
    [196,0.8],[165,0.8],[131,0.8],[131,0.8]
  ];

  let _bgActive = false;
  let _bgTimeouts = [];
  let _bgStep = 0;
  let _bassStep = 0;

  function startBgMusic() {
    if (_bgActive) return;
    _bgActive = true;
    _bgStep = 0;
    _bassStep = 0;
    ready().then(c => {
      (function melodyLoop() {
        if (!_bgActive) return;
        const [freq, dur] = MELODY[_bgStep % MELODY.length];
        _bgStep++;
        const now = c.currentTime;
        tone(c, freq * 0.5, 'triangle', now, dur * 0.78, 0.07);
        const id = setTimeout(melodyLoop, dur * 1000);
        _bgTimeouts.push(id);
      })();
      setTimeout(() => {
        (function bassLoop() {
          if (!_bgActive) return;
          const [freq, dur] = BASS[_bassStep % BASS.length];
          _bassStep++;
          const now = c.currentTime;
          tone(c, freq, 'sine', now, dur * 0.65, 0.055);
          const id = setTimeout(bassLoop, dur * 1000);
          _bgTimeouts.push(id);
        })();
      }, 300);
    });
  }

  function stopBgMusic() {
    _bgActive = false;
    _bgTimeouts.forEach(clearTimeout);
    _bgTimeouts = [];
  }

  return {
    getCtx,
    playStart,
    playCaught,
    playRoomTransition,
    playBlobSplat,
    playHide,
    playHideEnd,
    playGameOver,
    playFootstep,
    startBgMusic,
    stopBgMusic
  };
})();
