// Mesma abertura em CSS 3D, para navegadores sem WebGL (ou com aceleração gráfica desligada).
window.AberturaCSS = function(caixa, cb){
  const EW = 768, EH = 1366, SX = 382, SY = 703;
  const c01 = t => Math.min(1, Math.max(0, t)), suave = (a, b, t) => { t = c01((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const abre = (a, b, t) => { t = c01((t - a) / (b - a)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const pct = l => "polygon(" + l.map(([x, y]) => (x / EW * 100).toFixed(2) + "% " + (y / EH * 100).toFixed(2) + "%").join(",") + ")";
  const ABAS = [
    { p: [[0,148],[334,690],[0,1222]], o: "0 50%", r: a => `rotateY(${-a}deg)`, t0: 1.95, t1: 3.35 },
    { p: [[768,158],[442,690],[768,1232]], o: "100% 50%", r: a => `rotateY(${a}deg)`, t0: 2.05, t1: 3.45 },
    { p: [[0,1366],[0,1215],[388,586],[768,1225],[768,1366]], o: "50% 100%", r: a => `rotateX(${-a}deg)`, t0: 1.75, t1: 3.2 },
    { p: [[0,0],[768,0],[768,165],[391,778],[0,155]], o: "50% 0", r: a => `rotateX(${a}deg)`, t0: 1.45, t1: 2.95 }
  ];
  const cria = (cls, pai) => { const d = document.createElement("div"); d.className = cls; (pai || caixa).appendChild(d); return d; };
  const cena = cria("c3d"), tras = cria("c3d-luz", cena);
  const abas = ABAS.map(a => { const d = cria("c3d-aba", cena); d.style.clipPath = d.style.webkitClipPath = pct(a.p); d.style.transformOrigin = a.o; return { d, r: cria("c3d-relevo", d), a }; });
  const topo = cria("c3d-topo", cena), selo = cria("c3d-selo", topo), feixes = cria("c3d-feixes", cena), clarao = cria("c3d-clarao", cena);
  let ab = null, T0 = null, parou = false, esc = 1; const feito = {};
  const tam = () => { const w = innerWidth, h = innerHeight; esc = w <= h ? Math.max(w / EW, h / EH) : h * .92 / EH;
    cena.style.width = EW * esc + "px"; cena.style.height = EH * esc + "px"; cena.style.perspective = 2100 * esc + "px"; caixa.style.setProperty("--envh", EH * esc + "px"); caixa.style.setProperty("--envw", EW * esc + "px"); };
  addEventListener("resize", tam); tam();
  const vez = (n, q, t) => { if (!feito[n] && t >= q){ feito[n] = 1; cb[n] && cb[n](); } };
  function quadro(agora){
    if (parou) return; if (T0 === null) T0 = agora;
    const t = (agora - T0) / 1000, o = ab === null ? -1 : (agora - ab) / 1000;
    const luz = suave(.9, 2.1, o) * (1 - suave(3.1, 4.7, o)), cl = suave(1.35, 2, o) * (1 - suave(2.3, 3.9, o));
    const raio = o < 0 ? 0 : (90 + 950 * suave(.15, 1.75, o)) * esc;
    for (const { d, r, a } of abas){
      const g = abre(a.t0, a.t1, o) * 100; d.style.transform = a.r(g); d.style.visibility = g > 90 ? "hidden" : "visible";
      const m = o < 0 ? `linear-gradient(115deg,transparent ${(t * 22) % 160 - 40}%,rgba(0,0,0,.55) ${(t * 22) % 160 - 30}%,transparent ${(t * 22) % 160 - 20}%)` : `radial-gradient(circle at 49.7% 51.5%,#000 ${raio * .75}px,transparent ${raio}px)`;
      r.style.maskImage = r.style.webkitMaskImage = m; r.style.opacity = o < 0 ? .6 : .85;
    }
    const gt = abre(1.45, 2.95, o) * 100; topo.style.transform = `rotateX(${gt}deg)`; topo.style.visibility = gt > 90 ? "hidden" : "visible";
    selo.style.transform = `scale(${1 + .012 * Math.sin(t * 2.2) + .07 * suave(0, .35, o) - .03 * suave(.35, .8, o)})`;
    selo.style.filter = `brightness(${1.12 + .08 * Math.sin(t * 2.2) + .4 * suave(0, .5, o)}) drop-shadow(0 0 ${(6 + 26 * suave(0, .5, o)) * esc * 1.6}px rgba(255,222,150,${.35 + .6 * suave(0, .5, o)}))`;
    feixes.style.opacity = luz * .8; feixes.style.transform = `translate(-50%,-50%) rotate(${t * 5}deg)`; clarao.style.opacity = cl; tras.style.opacity = cl;
    vez("luz", .15, o); vez("revoada", .85, o); vez("mostra", 1.3, o); vez("fim", 4.75, o);
    if (o >= 4.75){ parou = true; return; }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  return {
    abrir(){ if (ab === null) ab = performance.now(); },
    centro(){ return { x: innerWidth / 2 + (SX - EW / 2) * esc, y: innerHeight / 2 + (SY - EH / 2) * esc, r: 95 * esc, esc: Math.max(.8, Math.min(1.5, EH * esc / 844)) }; }
  };
};
