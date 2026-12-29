// Borboletas, pétalas e pontinhos de luz num canvas por cima de tudo.
(function(){
  const cv = document.getElementById("fx"), x = cv.getContext("2d");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const asas = new Image(); let pronta = false; asas.onload = () => { pronta = true; }; asas.src = "img/asas.webp";
  let W = 0, H = 0, D = 1, ult = 0, modo = "envelope", vazio = true;
  const bs = [], luz = [], pet = [];
  const R = (a, b) => a + Math.random() * (b - a);
  // cor: 0 rosa, 1 lilás, 2 dourada, 3 azul, 4 verde-água, 5 roxa
  const CORES = [0, 1, 0, 3, 2, 4, 1, 5];

  function tam(){ D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }
  addEventListener("resize", tam); tam();

  function nova(o){
    const b = Object.assign({ x: 0, y: 0, a: R(0, 6.28), v: 40, cruz: 40, s: 44, cor: 0, f: R(0, 6.28), w: R(13, 18), g: R(0, 6.28), t: 0, vida: Infinity, esc: 1, nasce: 0 }, o);
    bs.push(b); return b;
  }
  function moradora(i){
    const esq = i % 2; nova({ x: esq ? -40 : W + 40, y: H * R(.12, .88), a: esq ? 0 : Math.PI, v: 55, cruz: R(32, 46), s: R(32, 44), cor: CORES[i % 8], w: R(10, 13), mora: true, nasce: i * 1.1 });
  }

  function desenha(b){
    const bate = .5 + .5 * Math.sin(b.f), f = .36 + .64 * bate, s = b.s * b.esc * (.94 + .06 * bate);
    let op = Math.min(1, b.t * 5); if (b.vida !== Infinity) op *= Math.min(1, (b.vida - b.t) / .9);
    if (op <= 0) return;
    x.save(); x.globalAlpha = op; x.translate(b.x, b.y); x.rotate(b.a + Math.PI / 2);
    for (const l of [-1, 1]){
      x.save(); x.scale(l * f, 1); x.drawImage(asas, b.cor * 180 + 3, 0, 177, 360, 0, -s * .5, s * .492, s); x.restore();
    }
    x.strokeStyle = "#54403f"; x.lineCap = "round"; x.lineWidth = Math.max(1.3, s * .045);
    x.beginPath(); x.moveTo(0, -s * .1); x.lineTo(0, s * .2); x.stroke();
    x.lineWidth = Math.max(.6, s * .012); x.beginPath();
    x.moveTo(0, -s * .1); x.quadraticCurveTo(-s * .03, -s * .24, -s * .12, -s * .29);
    x.moveTo(0, -s * .1); x.quadraticCurveTo(s * .03, -s * .24, s * .12, -s * .29); x.stroke();
    x.restore();
  }

  function passo(agora){
    requestAnimationFrame(passo);
    const dt = Math.min(.05, (agora - ult) / 1000 || 0); ult = agora;
    if (modo === "parado"){ if (!vazio){ x.setTransform(1,0,0,1,0,0); x.clearRect(0, 0, cv.width, cv.height); vazio = true; } return; }
    vazio = false;
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);

    for (const p of pet){
      p.t += dt; p.y += p.vy * dt; p.x += Math.sin(p.t * 1.1 + p.g) * 14 * dt;
      if (p.y > H + 20){ p.y = -20; p.x = R(0, W); }
      x.save(); x.translate(p.x, p.y); x.rotate(p.t * p.r + p.g); x.scale(1, .45 + .3 * Math.sin(p.t * 1.7 + p.g)); x.globalAlpha = .5;
      x.fillStyle = p.c; x.beginPath(); x.moveTo(0, -p.s); x.bezierCurveTo(p.s, -p.s * .6, p.s * .8, p.s * .8, 0, p.s); x.bezierCurveTo(-p.s * .8, p.s * .8, -p.s, -p.s * .6, 0, -p.s); x.fill(); x.restore();
    }

    for (let i = luz.length - 1; i >= 0; i--){
      const l = luz[i]; l.t += dt; if (l.t > l.vida){ luz.splice(i, 1); continue; } if (l.t < 0) continue;
      l.x += l.vx * dt; l.y += l.vy * dt; l.vx *= 1 - 1.3 * dt; l.vy = l.vy * (1 - 1.3 * dt) - 7 * dt;
      const u = l.t / l.vida, r = l.s * (.7 + .3 * Math.sin(l.t * 14 + l.g));
      x.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.02)) * .95; x.fillStyle = l.c;
      x.beginPath(); // estrelinha de 4 pontas
      for (let k = 0; k < 8; k++){ const q = k * Math.PI / 4, d = k % 2 ? r * .24 : r; x.lineTo(l.x + Math.cos(q) * d, l.y + Math.sin(q) * d); }
      x.fill();
    }

    if (pronta) for (let i = bs.length - 1; i >= 0; i--){
      const b = bs[i]; if (b.nasce > 0){ b.nasce -= dt; continue; }
      b.t += dt; if (b.t > b.vida){ bs.splice(i, 1); continue; }
      b.f += b.w * dt; b.g += dt;
      let gira = Math.sin(b.g * 1.3) * 1.1 + Math.sin(b.g * 2.9 + 1) * .9;
      if (b.mora){ // volta quando se afasta demais e prefere as bordas
        const m = 30, fora = b.x < -m || b.x > W + m || b.y < m || b.y > H - m;
        if (fora){ let d = Math.atan2(H * .5 - b.y, W * .5 - b.x) - b.a; d = Math.atan2(Math.sin(d), Math.cos(d)); gira = d * 2; }
      }
      b.a += gira * dt; b.v += (b.cruz - b.v) * Math.min(1, 1.5 * dt);
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt + Math.cos(b.f) * 9 * dt;
      if (b.cresce){ b.esc = Math.min(1, .15 + b.t * 1.3); }
      desenha(b);
    }
    x.globalAlpha = 1;
  }
  if (!calmo) requestAnimationFrame(passo);

  const OURO = ["#fff3cf", "#ffe2a0", "#ffd3e2", "#ffffff"];
  window.Borboletas = {
    envelope(){ if (calmo) return; moradora(0); moradora(1); },
    faiscas(cx, cy, r, n, forca){
      if (calmo) return;
      for (let i = 0; i < n; i++){ const q = R(0, 6.28), v = R(.3, 1) * forca; luz.push({ x: cx + Math.cos(q) * r, y: cy + Math.sin(q) * r, vx: Math.cos(q) * v, vy: Math.sin(q) * v, s: R(2.5, 7), t: -R(0, .5), vida: R(.9, 2.3), g: R(0, 6), c: OURO[i % 4] }); }
    },
    revoada(cx, cy, esc){
      if (calmo) return;
      const n = 26;
      for (let i = 0; i < n; i++){
        const q = i * 2.39996 + R(-.2, .2);
        nova({ x: cx + Math.cos(q) * 14, y: cy + Math.sin(q) * 14, a: q, v: R(210, 430) * esc, cruz: R(85, 150) * esc, s: R(24, 52) * esc, cor: CORES[i % 8], w: R(17, 24), vida: R(3, 5.2), cresce: true, esc: .15, nasce: i < 5 ? i * .12 : .55 + (i - 5) * .045 });
      }
    },
    jardim(){
      if (calmo || pet.length) return;
      while (bs.filter(b => b.mora).length < 3) moradora(bs.length);
      for (let i = 0; i < 9; i++) pet.push({ x: R(0, W), y: R(-H, 0), vy: R(16, 34), s: R(4, 7), t: 0, g: R(0, 6), r: R(-.8, .8), c: ["#efb6ca", "#d9c0ea", "#f6cfd8"][i % 3] });
    },
    modo(m){ modo = m; }
  };
})();
