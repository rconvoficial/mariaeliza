/** Confirmações do chá de bebê da Maria Eliza: grava na planilha e alimenta o painel. */

// Escolha a senha do painel (só aqui no Apps Script; não coloque a senha no GitHub).
const SENHA = "";

const ABA = "Confirmações";
const COLUNAS = ["Data", "Nome", "Telefone", "Acompanhantes", "ID"];

function doGet() { return saida({ ok: true, msg: "Convite ligado!" }); }

function doPost(e) {
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (_) { return saida({ ok: false, erro: "dados" }); }
  const trava = LockService.getScriptLock();
  try {
    trava.waitLock(20000);
    if (p.acao === "confirmar") return saida(confirmar(p));
    if (!SENHA) return saida({ ok: false, erro: "sem-senha" });
    if (String(p.senha || "") !== SENHA) { Utilities.sleep(800); return saida({ ok: false, erro: "senha" }); }
    if (p.acao === "listar") return saida({ ok: true, lista: listar() });
    if (p.acao === "excluir") return saida({ ok: excluir(String(p.id)) });
    return saida({ ok: false, erro: "acao" });
  } catch (err) {
    return saida({ ok: false, erro: "falha" });
  } finally { trava.releaseLock(); }
}

function confirmar(p) {
  const nome = limpar(p.nome, 80), tel = limpar(p.telefone, 20), id = limpar(p.id, 60);
  if (!nome || !id || tel.replace(/\D/g, "").length < 10) return { ok: false, erro: "dados" };
  const a = aba(), n = linhaDoId(a, id), linha = n || a.getLastRow() + 1;
  const faixa = a.getRange(linha, 1, 1, COLUNAS.length);
  faixa.setNumberFormats([["dd/mm/yyyy hh:mm", "@", "@", "@", "@"]]); // texto puro: nada digitado vira fórmula
  faixa.setValues([[n ? a.getRange(n, 1).getValue() : new Date(), nome, tel, limpar(p.acompanhantes, 170), id]]);
  return { ok: true };
}

function listar() {
  const a = aba(), n = a.getLastRow() - 1;
  if (n < 1) return [];
  return a.getRange(2, 1, n, COLUNAS.length).getValues().filter(l => l[1]).map(l => ({
    data: l[0] instanceof Date ? l[0].toISOString() : String(l[0]),
    nome: String(l[1]), telefone: String(l[2]), acompanhantes: String(l[3]), id: String(l[4])
  }));
}

function excluir(id) {
  const a = aba(), n = linhaDoId(a, id);
  if (!n) return false;
  a.deleteRow(n);
  return true;
}

function linhaDoId(a, id) {
  const n = a.getLastRow() - 1;
  if (n < 1 || !id) return 0;
  const i = a.getRange(2, 5, n, 1).getValues().findIndex(l => String(l[0]) === id);
  return i < 0 ? 0 : i + 2;
}

function aba() {
  const s = SpreadsheetApp.getActiveSpreadsheet();
  let a = s.getSheetByName(ABA);
  if (!a) {
    a = s.insertSheet(ABA);
    a.appendRow(COLUNAS);
    a.getRange(1, 1, 1, COLUNAS.length).setFontWeight("bold");
    a.setFrozenRows(1);
  }
  return a;
}

function limpar(v, max) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max); }
function saida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
