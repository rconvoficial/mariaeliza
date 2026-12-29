// Envelope em WebGL: o selo e o relevo acendem, as quatro abas se abrem e sai luz de dentro.
(function(){
  const EW = 768, EH = 1366, SX = 382, SY = 703, DIST = 2100;
  const c01 = t => Math.min(1, Math.max(0, t));
  const suave = (a, b, t) => { t = c01((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const abre = (a, b, t) => { t = c01((t - a) / (b - a)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // cada aba: dobradiça, sentido e as duas retas que a limitam (pontos do desenho)
  const T1 = [[0,155],[305,640]], T2 = [[768,165],[470,650]], B1 = [[0,1215],[290,745]], B2 = [[768,1225],[477,745]];
  const reta = ([a, b], dentro, folga) => { // devolve n.xyz tal que n.xy·p + n.z = distância até a borda (positivo = dentro)
    let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; let c = -(nx * a[0] + ny * a[1]);
    if (nx * dentro[0] + ny * dentro[1] + c < 0){ nx = -nx; ny = -ny; c = -c; } return [nx, ny, c + (folga || 0)];
  };
  const ABAS = [
    { eixo: 2, e1: reta(T1, [0,700], 4), e2: reta(B1, [0,700], 4), box: [0,120,430,1260], t0: 1.95, t1: 3.35 },
    { eixo: 3, e1: reta(T2, [768,700], 4), e2: reta(B2, [768,700], 4), box: [340,120,768,1260], t0: 2.05, t1: 3.45 },
    { eixo: 1, e1: reta(B1, [384,1300]), e2: reta(B2, [384,1300]), box: [0,560,768,1366], t0: 1.75, t1: 3.2 },
    { eixo: 0, e1: reta(T1, [384,60]), e2: reta(T2, [384,60]), box: [0,0,768,800], t0: 1.45, t1: 2.95 }
  ];

  const VS = `attribute vec2 a; uniform vec4 box; uniform float eixo, ang, dist, pul; uniform vec2 esc; varying vec2 p; varying float dobra;
  void main(){
    p = mix(box.xy, box.zw, a); vec2 q = p;
    if (eixo > 3.5) q = vec2(${SX}., ${SY}.) + (p - vec2(${SX}., ${SY}.)) * pul;
    float d = eixo < .5 || eixo > 3.5 ? q.y : eixo < 1.5 ? ${EH}. - q.y : eixo < 2.5 ? q.x : ${EW}. - q.x;
    float th = ang * (.86 + .14 * d / 700.); dobra = th;
    float r = d * cos(th), z = d * sin(th); vec2 w = q;
    if (eixo < .5 || eixo > 3.5) w.y = r; else if (eixo < 1.5) w.y = ${EH}. - r; else if (eixo < 2.5) w.x = r; else w.x = ${EW}. - r;
    w -= vec2(${EW / 2}., ${EH / 2}.);
    gl_Position = vec4(w.x * esc.x, -w.y * esc.y, 0., 1. - z / dist);
  }`;
  const FS = `precision highp float; varying vec2 p; varying float dobra; uniform sampler2D tex, rel; uniform vec3 e1, e2; uniform float eixo, t, raio, acende, fresta, sheen;
  void main(){
    vec2 s = vec2(${SX}., ${SY}.); float r = distance(p, s); vec3 ouro = vec3(1., .83, .50);
    if (eixo > 3.5){ // selo
      vec4 c = texture2D(tex, (p - s + 128.) / 256.);
      float lum = dot(c.rgb, vec3(.35, .5, .15));
      float b = (p.x - s.x) * .8 + (p.y - s.y) * .6;
      float faixa = exp(-pow((b - sheen) / 26., 2.));
      vec3 k = c.rgb * (1.16 + .12 * sin(t * 2.2));
      k += ouro * faixa * (.18 + lum * 1.1);
      k += ouro * acende * (.12 + pow(lum, 1.4) * 1.5);
      float sombra = .42 * smoothstep(.02, .3, dobra) * (1. - smoothstep(88., 122., distance(p, s + vec2(3., 8.))));
      vec3 cor = mix(vec3(.32, .13, .16), k, c.a); float al = max(c.a, sombra * (1. - c.a));
      al *= smoothstep(1.62, 1.50, dobra);
      gl_FragColor = vec4(min(cor, 1.) * al, al); return;
    }
    float borda = min(dot(e1.xy, p) + e1.z, dot(e2.xy, p) + e2.z);
    float al = smoothstep(-.7, .9, borda); if (al <= 0.) discard;
    vec2 uv = p / vec2(${EW}., ${EH}.);
    vec3 c = texture2D(tex, uv).rgb; float m = texture2D(rel, uv).r;
    float onda = smoothstep(raio, raio - 230., r);                       // já aceso
    float frente = exp(-pow((r - raio + 60.) / 85., 2.)) * acende;       // frente da onda de luz
    float pisca = .75 + .25 * sin(t * 5. + p.x * .05 + p.y * .037);
    float repouso = exp(-pow((mod(p.x * .5 + p.y * .8 - t * 260., 2600.) - 200.) / 110., 2.)); // brilho passeando antes do toque
    float g = m * (onda * acende * .52 * pisca + frente * .85 + repouso * .42);
    c += ouro * g + vec3(1., .93, .78) * m * frente * .35;
    c += ouro * frente * .13;                                             // o papel também recebe a luz
    c += ouro * acende * .5 * exp(-max(r - 92., 0.) / 60.);               // halo em volta do selo
    c += ouro * (.07 + .04 * sin(t * 2.2)) * exp(-max(r - 92., 0.) / 45.);
    c += vec3(1., .88, .62) * fresta * (exp(-max(borda, 0.) / 7.) * 1.1 + exp(-max(borda, 0.) / 46.) * .38);
    c *= mix(1., .72, smoothstep(.15, 1.5, dobra));
    al *= smoothstep(1.62, 1.50, dobra);
    gl_FragColor = vec4(min(c, 1.) * al, al);
  }`;
  const VR = `attribute vec2 a; varying vec2 u; void main(){ u = a * 2. - 1.; gl_Position = vec4(u, 0., 1.); }`;
  // feixes de luz + clarão no centro
  const FR = `precision highp float; varying vec2 u; uniform vec2 tela, centro; uniform float t, forca, clarao, un;
  float f(float a, float k, float v, float o){ return pow(.5 + .5 * sin(a * k + t * v + o), 5.); }
  void main(){
    vec2 d = (u * tela * .5 - centro) / un; float r = length(d), a = atan(d.y, d.x);
    float raios = f(a, 9., .30, 0.) * .5 + f(a, 14., -.24, 1.7) * .5 + f(a, 23., .4, 4.1) * .4 + f(a, 5., -.13, 2.2) * .25;
    float al = forca * raios * exp(-r / 760.) * smoothstep(20., 170., r) * .95;
    al += forca * .42 * exp(-r * r / 36000.) + clarao * exp(-r * r / 150000.);
    al = clamp(al, 0., .96);
    vec3 c = mix(vec3(1., .86, .62), vec3(1., .97, .90), clamp(al * 1.15, 0., 1.)); c = mix(c, vec3(1., .85, .88), .22 * smoothstep(200., 700., r));
    gl_FragColor = vec4(c * al, al);
  }`;

  const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });

  // Devolve { abrir(), centro() }. cb.vivo: pronto; cb.luz / cb.revoada / cb.mostra / cb.fim: momentos da abertura
  window.Abertura = async function(cv, cb){
    const [env, rel, selo] = await Promise.all(["img/envelope.webp", "img/relevo.webp", "img/selo.webp"].map(img));
    const gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) throw new Error("sem webgl");
    const prog = (v, f) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
      gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link");
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++){ const q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q); }
      return { p, u };
    };
    const A = prog(VS, FS), F = prog(VR, FR);
    const textura = i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
    const tEnv = textura(env), tRel = textura(rel), tSelo = textura(selo);
    const N = 24, g = []; // malha (a aba curva de leve ao abrir)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const a = i / N, b = j / N, c = (i + 1) / N, d = (j + 1) / N; g.push(a,b,c,b,a,d,a,d,c,b,c,d); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let folga = 1, soma = 0, qtd = 0, antes = 0, esc = 1, w = 0, h = 0, D = 1, T0 = null, ab = null, parou = false; const feito = {};
    const tam = () => {
      D = Math.min(2, devicePixelRatio || 1) * folga; w = cv.clientWidth; h = cv.clientHeight; cv.width = w * D; cv.height = h * D;
      esc = w <= h ? Math.max(w / EW, h / EH) : h * .92 / EH; // celular: cobre a tela; computador: envelope inteiro
      cv.parentNode.style.setProperty("--envh", EH * esc + "px"); cv.parentNode.style.setProperty("--envw", EW * esc + "px");
    };
    addEventListener("resize", tam); tam();
    cv.addEventListener("webglcontextlost", () => { parou = true; cb.fim(); });
    const vez = (n, quando, t) => { if (!feito[n] && t >= quando){ feito[n] = 1; cb[n] && cb[n](); } };

    function quadro(agora){
      if (parou) return; if (T0 === null) T0 = agora;
      // computador lento: desenha em resolução menor para a animação não engasgar
      if (antes){ soma += agora - antes; if (++qtd === 12){ if (soma / qtd > 34 && folga > .4){ folga *= .7; tam(); } soma = qtd = 0; } } antes = agora;
      const t = (agora - T0) / 1000, o = ab === null ? -1 : (agora - ab) / 1000;
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const luz = suave(.9, 2.1, o) * (1 - suave(3.1, 4.7, o)), clarao = .95 * suave(1.35, 2, o) * (1 - suave(2.3, 3.9, o));
      const raios = (centro, f, c) => { gl.useProgram(F.p); gl.uniform2f(F.u.tela, w, h); gl.uniform2f(F.u.centro, ...centro); gl.uniform1f(F.u.t, t); gl.uniform1f(F.u.forca, f); gl.uniform1f(F.u.clarao, c); gl.uniform1f(F.u.un, esc); gl.drawArrays(gl.TRIANGLES, 0, 6); };
      const c0 = [(SX - EW / 2) * esc, -(SY - EH / 2) * esc];
      // quad inteiro só para os feixes
      if (o >= 0){ raiosQuad(() => raios(c0, luz * .9, clarao)); }
      gl.useProgram(A.p); const u = A.u;
      gl.uniform2f(u.esc, 2 * esc / w, 2 * esc / h); gl.uniform1f(u.dist, DIST); gl.uniform1f(u.t, t);
      const acende = suave(0, .5, o), raio = 90 + 950 * suave(.15, 1.75, o);
      gl.uniform1f(u.raio, o < 0 ? 0 : raio); gl.uniform1f(u.acende, acende); gl.uniform1f(u.fresta, suave(.8, 1.6, o));
      gl.uniform1i(u.tex, 0); gl.uniform1i(u.rel, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tRel); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(u.pul, 1);
      gl.bindTexture(gl.TEXTURE_2D, tEnv);
      const n = N * N * 6;
      for (const b of ABAS){
        const ang = abre(b.t0, b.t1, o) * 1.75; if (ang > 1.7) continue;
        gl.uniform1f(u.eixo, b.eixo); gl.uniform1f(u.ang, ang); gl.uniform4f(u.box, ...b.box); gl.uniform3f(u.e1, ...b.e1); gl.uniform3f(u.e2, ...b.e2);
        gl.drawArrays(gl.TRIANGLES, 0, n);
      }
      const angT = abre(ABAS[3].t0, ABAS[3].t1, o) * 1.75;
      if (angT < 1.7){
        gl.bindTexture(gl.TEXTURE_2D, tSelo); gl.uniform1f(u.eixo, 4); gl.uniform1f(u.ang, angT); gl.uniform4f(u.box, SX - 128, SY - 128, SX + 128, SY + 128);
        gl.uniform1f(u.pul, 1 + .012 * Math.sin(t * 2.2) + .07 * suave(0, .35, o) - .03 * suave(.35, .8, o));
        gl.uniform1f(u.sheen, o >= 0 && o < 1 ? -160 + 380 * o : ((t * 150) % 620) - 170);
        gl.drawArrays(gl.TRIANGLES, 0, n);
      }
      if (o >= 0) raiosQuad(() => raios(c0, luz * .75, clarao * .25)); // luz também por cima das abas
      vez("luz", .15, o); vez("revoada", .85, o); vez("mostra", 1.3, o); vez("fim", 4.75, o);
      if (o >= 4.75){ parou = true; return; }
      requestAnimationFrame(quadro);
    }
    // triângulos da tela toda, no mesmo atributo
    const cheio = gl.createBuffer(), malha = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ARRAY_BUFFER, cheio); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, malha);
    function raiosQuad(f){ gl.bindBuffer(gl.ARRAY_BUFFER, cheio); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); f(); gl.bindBuffer(gl.ARRAY_BUFFER, malha); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
    requestAnimationFrame(quadro);
    return {
      abrir(){ if (ab === null) ab = performance.now(); },
      centro(){ return { x: w / 2 + (SX - EW / 2) * esc, y: h / 2 + (SY - EH / 2) * esc, r: 95 * esc, esc: Math.max(.8, Math.min(1.5, EH * esc / 844)) }; }
    };
  };
})();
