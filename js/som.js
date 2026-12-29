// ---------- som do jardim (repete sem emenda) ----------
(function(){
  const SOM_SRC = "som.mp3", LOOP_SAMPLES = 502740, LOOP_RATE = 44100, VOLUME = 0.6;
  const btn = document.getElementById("som");
  let ctx = null, gain = null, src = null, buf = null, loading = null, on = false, fallback = null, wantOn = false;

  function ui(){ btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on); btn.setAttribute("aria-label", on ? "Desligar o som" : "Ligar o som"); }

  async function carregar(){
    if (loading) return loading;
    loading = (async () => {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error("sem webaudio");
      ctx = new AC();
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(_){} // iPhone no silencioso
      gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
      const data = await (await fetch(SOM_SRC)).arrayBuffer();
      buf = await new Promise((res, rej) => { const p = ctx.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
    })();
    return loading;
  }
  function inicioReal(b){ // pula o silêncio que alguns navegadores colocam no começo do mp3
    const d = b.getChannelData(0), lim = Math.min(d.length, 8192);
    for (let i = 0; i < lim; i++) if (Math.abs(d[i]) > 1e-4) return i / b.sampleRate;
    return 0;
  }
  function tocarWeb(){
    if (src) return;
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const ini = inicioReal(buf), dur = LOOP_SAMPLES / LOOP_RATE;
    src.loopStart = ini; src.loopEnd = Math.min(buf.duration, ini + dur);
    src.connect(gain); src.start(0, ini);
  }
  function fade(to, s){ const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(to, t + s); }

  async function ligar(){
    wantOn = true; on = true; ui();
    try {
      if (!ctx){ const pr = carregar(); if (ctx && ctx.state === "suspended") ctx.resume(); await pr; }
      if (!wantOn) return;
      if (ctx.state === "suspended") await ctx.resume();
      tocarWeb(); fade(VOLUME, 1.2);
    } catch(_){
      // reserva: player comum do navegador
      if (!fallback){ fallback = new Audio(SOM_SRC); fallback.loop = true; fallback.volume = VOLUME; }
      try { await fallback.play(); } catch(e){ on = false; wantOn = false; ui(); }
    }
  }
  function desligar(){
    wantOn = false; on = false; ui();
    if (ctx && gain){ fade(0, 0.5); setTimeout(() => { if (!wantOn && ctx.state === "running") ctx.suspend(); }, 600); }
    if (fallback) fallback.pause();
  }
  btn.addEventListener("click", e => { e.stopPropagation(); primeiro = false; (on ? desligar : ligar)(); });

  // o primeiro toque em qualquer lugar da página já liga o som
  let primeiro = true;
  const EVS = ["touchend", "click", "keydown"];
  const primeiroToque = e => {
    if (!primeiro || btn.contains(e.target)) return; primeiro = false;
    EVS.forEach(ev => document.removeEventListener(ev, primeiroToque, true));
    if (!on) ligar();
  };
  EVS.forEach(ev => document.addEventListener(ev, primeiroToque, true));

  // pausa quando a pessoa sai da página e volta quando ela retorna
  document.addEventListener("visibilitychange", () => {
    if (!on) return;
    if (document.hidden){ if (ctx) ctx.suspend(); if (fallback) fallback.pause(); }
    else { if (ctx) ctx.resume(); if (fallback) fallback.play().catch(() => {}); }
  });
  // sininhos na hora em que o envelope acende
  window.Sininhos = function(){
    if (!on || !ctx || ctx.state === "closed") return;
    const t0 = ctx.currentTime + .08;
    [659.3, 830.6, 987.8, 1318.5, 1661.2, 1975.5, 2637].forEach((f, i) => {
      const t = t0 + i * .13;
      [[1, .07], [2.76, .018]].forEach(([k, v]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 1.9);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 2);
      });
    });
  };
  ui();
})();

