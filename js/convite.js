// ---------- configuração ----------
const { SCRIPT_URL, WHATSAPP } = window.CONVITE;
const FESTA = new Date("2027-02-13T13:00:00-03:00").getTime();

// ---------- abertura -> convite ----------
const intro = document.getElementById("intro"), paginas = document.getElementById("paginas");
let aberto = false, acabou = false, cena = null, pediu = false;
function fim(){
  if (acabou) return; acabou = true; aberto = true;
  intro.hidden = true; paginas.classList.add("aberto", "livre"); Borboletas.jardim();
}
function abrir(){
  if (aberto) return;
  if (!cena){ pediu = true; return; } // tocou antes de carregar: abre assim que der
  aberto = true; intro.classList.add("abrindo");
  cena.abrir(); setTimeout(fim, 9000); // segurança: o convite abre de qualquer jeito
}
intro.addEventListener("click", abrir);
paginas.scrollTop = 0;
const momentos = {
  luz(){ const c = cena.centro(); Sininhos(); Borboletas.faiscas(c.x, c.y, c.r, 34, 150 * c.esc); },
  revoada(){ const c = cena.centro(); Borboletas.revoada(c.x, c.y, c.esc); Borboletas.faiscas(c.x, c.y, c.r * .5, 70, 420 * c.esc); },
  mostra(){ paginas.classList.add("aberto"); },
  fim
};
const pronta = c => { cena = c; intro.classList.add("pronta"); Borboletas.envelope(); if (pediu) abrir(); };
const semGL = new URLSearchParams(location.search).has("css");
(semGL ? Promise.reject() : Abertura(document.getElementById("gl"), momentos)).then(pronta).catch(() => {
  if (acabou) return;
  document.getElementById("gl").hidden = true; pronta(AberturaCSS(intro, momentos)); // plano B, com a mesma animação
});

// ---------- página de confirmação ----------
const vista = document.getElementById("confirmar");
function mostraVista(){ document.body.classList.add("form"); vista.hidden = false; requestAnimationFrame(() => vista.classList.add("on")); setTimeout(() => { if (vista.classList.contains("on")) Borboletas.modo("parado"); }, 450); }
function escondeVista(){ document.body.classList.remove("form"); vista.classList.remove("on"); Borboletas.modo("voando"); setTimeout(() => { if (!vista.classList.contains("on")) vista.hidden = true; }, 450); }
document.querySelectorAll('a[href="#confirmar"]').forEach(a => a.addEventListener("click", e => {
  e.preventDefault(); mostraVista();
  try { if (location.hash !== "#confirmar") history.pushState({ c: 1 }, "", "#confirmar"); } catch(_){}
}));
document.getElementById("volta").addEventListener("click", () => {
  if (history.state && history.state.c) history.back();
  else { escondeVista(); try { history.replaceState(null, "", location.pathname); } catch(_){} }
});
window.addEventListener("popstate", () => { if (location.hash === "#confirmar") mostraVista(); else escondeVista(); });
document.querySelector(".setas").addEventListener("click", e => { e.preventDefault(); document.getElementById("presenca").scrollIntoView(); });

// ---------- contagem ----------
const pad = n => String(n).padStart(2, "0");
function tick(){
  let r = Math.max(0, FESTA - Date.now());
  const d = Math.floor(r / 864e5); r -= d * 864e5;
  const h = Math.floor(r / 36e5); r -= h * 36e5;
  const m = Math.floor(r / 6e4); r -= m * 6e4;
  const s = Math.floor(r / 1e3);
  [["d",d],["h",h],["m",m],["s",s]].forEach(([id,val]) => document.getElementById(id).textContent = pad(val));
}
tick(); setInterval(tick, 1000);

// ---------- cartão personalizado ----------
const CARTAO_SRC = "img/cartao.jpg";
let cartaoBase = null;
function loadCartao(){
  if (!cartaoBase) cartaoBase = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = CARTAO_SRC; });
  return cartaoBase;
}
async function fontsReady(){
  if (!document.fonts || !document.fonts.load) return;
  try {
    await Promise.race([
      Promise.all(['200px "Great Vibes"', '30px "Tenor Sans"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch(_){}
}
function fitFont(x, text, font, size, maxW){
  let s = size; x.font = font.replace("{s}", s);
  while (x.measureText(text).width > maxW && s > 20){ s -= 4; x.font = font.replace("{s}", s); }
  return s;
}
function spaced(x, text, cx, y, track){
  const ws = [...text].map(c => x.measureText(c).width);
  let px = cx - (ws.reduce((a, b) => a + b, 0) + track * (ws.length - 1)) / 2;
  x.textAlign = "left";
  [...text].forEach((c, i) => { x.fillText(c, px, y); px += ws[i] + track; });
  x.textAlign = "center";
}
async function makeCartao(nome, acomps){
  const [img] = await Promise.all([loadCartao(), fontsReady()]);
  const c = document.createElement("canvas"); c.width = 1600; c.height = 800;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0, 1600, 800);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  const SANS = '{s}px "Tenor Sans", Optima, sans-serif', LETRA = '{s}px "Great Vibes", "Pinyon Script", cursive';
  x.fillStyle = "#6f5a62"; x.font = SANS.replace("{s}", 29);
  spaced(x, "PRESENÇA CONFIRMADA", 800, 150, 7);
  const partes = nome.replace(/\s+/g, " ").trim().split(" "), primeiro = partes[0], resto = partes.slice(1).join(" ");
  x.fillStyle = "#a0587a";
  fitFont(x, primeiro, LETRA, 185, 860); x.fillText(primeiro, 800, resto ? 310 : 345);
  if (resto){ fitFont(x, resto, SANS, 68, 860); x.fillText(resto, 800, 396); }
  x.fillStyle = "#6f5a62";
  if (acomps && acomps.length){ const l = "com " + acomps.join(" e "); fitFont(x, l, SANS, 35, 780); x.fillText(l, 800, 450); }
  fitFont(x, "Chá de bebê da Maria Eliza", LETRA, 58, 700); x.fillStyle = "#a0587a"; x.fillText("Chá de bebê da Maria Eliza", 800, 524);
  x.fillStyle = "#4b4145"; x.font = SANS.replace("{s}", 28); x.fillText("Te esperamos dia 13/02, às 13h!", 800, 570);
  return c;
}

// ---------- confirmação ----------
const f = document.getElementById("f"), erro = document.getElementById("erro");
const done = document.getElementById("pronto"), wa = document.getElementById("wa");
const salvar = document.getElementById("salvar"), cartaoImg = document.getElementById("cartaoImg");
const sheet = document.getElementById("folha"), sheetBody = document.getElementById("folhaC");
let cartaoFile = null, cartaoUrl = "", cartaoDados = null;

// qual navegador é este?
const UA = navigator.userAgent || "";
const isIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(UA);
const inApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|Twitter|TikTok|musical_ly|Bytedance|Snapchat|Pinterest|LinkedInApp|KAKAOTALK/i.test(UA)
  || (isAndroid && /; wv\)/.test(UA))
  || (isIOS && !/Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS/.test(UA));
const touch = (window.matchMedia && matchMedia("(pointer: coarse)").matches) || isIOS || isAndroid;

// endereço que reabre direto no cartão (para abrir em outro navegador)
function linkCartao(){
  const u = new URL(location.href);
  u.hash = ""; u.search = "?cartao=" + encodeURIComponent(JSON.stringify(cartaoDados));
  return u.toString();
}
function marcarEndereco(){
  try { history.replaceState(null, "", "?cartao=" + encodeURIComponent(JSON.stringify(cartaoDados))); } catch(_){}
}

function abrirSheet(html){ sheetBody.innerHTML = html; sheet.hidden = false; }
document.getElementById("folhaX").addEventListener("click", () => { sheet.hidden = true; });
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.hidden = true; });

function verTelaCheia(){
  abrirSheet('<p>Toque e segure na imagem e escolha <strong>Salvar imagem</strong> (ou <strong>Baixar imagem</strong>).</p>' +
             '<img alt="Cartão de presença confirmada" src="' + cartaoUrl + '">');
}

async function copiarLink(btn){
  const link = linkCartao();
  try { await navigator.clipboard.writeText(link); btn.textContent = "Link copiado!"; }
  catch(_){
    const i = document.getElementById("linkBox"); if (i){ i.hidden = false; i.value = link; i.select(); }
    btn.textContent = "Copie o link acima";
  }
}

salvar.addEventListener("click", e => {
  e.preventDefault();
  if (!cartaoUrl) return;

  // 1) navegador de dentro de app (Instagram, Facebook, TikTok...): esses apps bloqueiam downloads
  if (inApp){
    marcarEndereco();
    if (isAndroid){
      const u = new URL(linkCartao());
      location.href = "intent://" + u.host + u.pathname + u.search +
        "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(u.toString()) + ";end";
      setTimeout(verTelaCheia, 1500);
      return;
    }
    abrirSheet('<p><strong>Este app não deixa baixar imagens.</strong></p>' +
      '<ol><li>Toque nos <strong>três pontinhos ⋯</strong> (ou no ícone da bússola) no canto da tela.</li>' +
      '<li>Escolha <strong>Abrir no navegador</strong> ou <strong>Abrir no Safari</strong>.</li>' +
      '<li>O seu cartão vai abrir lá. Toque em <strong>Salvar cartão</strong>.</li></ol>' +
      '<div class="linha"><button class="btn" type="button" id="copiar">Copiar link do cartão</button>' +
      '<button class="btn claro" type="button" id="tela">Ver cartão em tela cheia</button></div>' +
      '<input id="linkBox" readonly hidden>');
    document.getElementById("copiar").onclick = ev => copiarLink(ev.currentTarget);
    document.getElementById("tela").onclick = verTelaCheia;
    return;
  }

  // 2) celular com compartilhamento de arquivos (iPhone iOS 15+, Android Chrome): "Salvar imagem"
  if (touch && cartaoFile && navigator.canShare && navigator.canShare({ files: [cartaoFile] })){
    navigator.share({ files: [cartaoFile], title: "Presença confirmada" })
      .catch(err => { if (!err || err.name !== "AbortError") verTelaCheia(); });
    return;
  }

  // 3) navegadores que baixam arquivos (computador e a maioria dos Android)
  if ("download" in HTMLAnchorElement.prototype){
    const a = document.createElement("a");
    a.href = cartaoUrl; a.download = "presenca-maria-eliza.jpg"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    if (isIOS) setTimeout(verTelaCheia, 600);
    return;
  }

  // 4) último recurso: imagem em tela cheia para tocar e segurar
  verTelaCheia();
});

async function mostrarCartao(nome, acomps){
  cartaoDados = { n: nome, a: acomps };
  try {
    const c = await makeCartao(nome, acomps);
    const dataUrl = c.toDataURL("image/jpeg", 0.9);
    cartaoImg.src = dataUrl; cartaoImg.hidden = false; salvar.hidden = false;
    cartaoUrl = dataUrl; cartaoFile = null;
    const blob = await new Promise(r => { try { c.toBlob(r, "image/jpeg", 0.9); } catch(_) { r(null); } });
    if (blob){
      cartaoUrl = URL.createObjectURL(blob);
      try { cartaoFile = new File([blob], "presenca-maria-eliza.jpg", { type: "image/jpeg" }); } catch(_) {}
    }
  } catch(_){ cartaoImg.hidden = true; salvar.hidden = true; }
  f.hidden = true; done.hidden = false;
}

let idConf = "";
const novoId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
f.addEventListener("submit", async e => {
  e.preventDefault();
  const val = n => f.elements[n].value.replace(/\s+/g, " ").trim();
  const nome = val("nome"), tel = val("tel"), acomps = [val("acomp1"), val("acomp2")].filter(Boolean), falta = [];
  if (!nome) falta.push("seu nome");
  if (tel.replace(/\D/g, "").length < 10) falta.push("um telefone com DDD");
  if (falta.length){ erro.textContent = "Preencha " + falta.join(" e ") + "."; erro.hidden = false; return; }
  erro.hidden = true;
  if (!idConf) idConf = novoId(); // ao corrigir os dados, a mesma linha da planilha é atualizada
  const btn = f.querySelector("button");
  btn.disabled = true; btn.textContent = "Enviando…";
  try {
    if (SCRIPT_URL){
      const r = await (await fetch(SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ acao: "confirmar", id: idConf, nome, telefone: tel, acompanhantes: acomps.join(", ") }) })).json();
      if (!r.ok) throw new Error(r.erro);
    }
  } catch(_){
    erro.textContent = "Não consegui enviar. Verifique a internet e tente de novo."; erro.hidden = false; return;
  } finally { btn.disabled = false; btn.textContent = "Confirmar presença"; }
  document.getElementById("teste").hidden = !!SCRIPT_URL;
  document.getElementById("msg").innerHTML = SCRIPT_URL ? "<strong>Presença confirmada!</strong> A família da Maria Eliza já recebeu sua confirmação." : "Este é o cartão que o convidado recebe.";
  if (WHATSAPP){
    wa.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Confirmo presença no chá de bebê da Maria Eliza (13/02, 13h)!\nNome: " + nome + "\nAcompanhantes: " + (acomps.join(", ") || "nenhum") + "\nTelefone: " + tel);
  }
  wa.hidden = !WHATSAPP;
  await mostrarCartao(nome, acomps);
  vista.scrollTop = 0;
});
document.getElementById("corrigir").addEventListener("click", () => {
  done.hidden = true; f.hidden = false;
  try { history.replaceState(history.state, "", location.pathname + "#confirmar"); } catch(_){}
});

// aberto pelo link do cartão (?cartao=...): pula a abertura e mostra o cartão direto
(function(){
  let dados = null;
  try { const q = new URLSearchParams(location.search).get("cartao"); if (q) dados = JSON.parse(q); } catch(_){}
  if (!dados || !dados.n) return;
  fim(); mostraVista();
  document.getElementById("corrigir").hidden = true;
  document.getElementById("msg").textContent = "Seu cartão de presença. Toque em Salvar cartão para guardar.";
  mostrarCartao(String(dados.n).slice(0, 80), (Array.isArray(dados.a) ? dados.a : []).slice(0, 2).map(v => String(v).slice(0, 80)));
})();
