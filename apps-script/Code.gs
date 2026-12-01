/**
 * Café Natalino SEINFRA — back-end em Google Apps Script
 *
 * Abas da planilha:
 *  - "Itens":       id | grupo | icone | item | descricao | vagas | livre
 *                   (livre = SIM: a pessoa escreve o que vai levar)
 *  - "Inscrições":  data_hora | id_item | item | nome | token | o_que_vai_levar
 *
 * Regras:
 *  - Todo registro passa por um bloqueio (LockService): dois envios ao mesmo
 *    tempo são processados um de cada vez, e o servidor recusa o nome se as
 *    vagas do item já estiverem preenchidas.
 *  - Só quem registrou o nome (mesmo aparelho/navegador, via token) pode
 *    removê-lo pela página. O organizador pode apagar qualquer linha direto na planilha.
 */

const ABA_ITENS = 'Itens';
const ABA_INSCRICOES = 'Inscrições';

/** Execute uma vez pelo editor para criar as abas (com itens de exemplo). */
function configurar() {
  const ss = SpreadsheetApp.getActive();
  let itens = ss.getSheetByName(ABA_ITENS);
  if (!itens) {
    itens = ss.insertSheet(ABA_ITENS);
    itens.appendRow(['id', 'grupo', 'icone', 'item', 'descricao', 'vagas', 'livre']);
    [
      ['cafe', 'Bebidas', '☕', 'Café', 'Garrafa térmica de 1 litro', 3],
      ['suco', 'Bebidas', '🧃', 'Suco', 'Caixa ou garrafa de 1 litro', 2],
      ['pao', 'Salgados', '🥖', 'Pão francês ou pão de queijo', 'Cerca de 10 unidades', 2],
      ['bolo', 'Doces', '🍰', 'Bolo', 'Bolo de rolo, de macaxeira ou outro', 3],
    ].forEach(r => itens.appendRow(r));
    itens.setFrozenRows(1);
    itens.getRange('A1:G1').setFontWeight('bold');
  }
  let insc = ss.getSheetByName(ABA_INSCRICOES);
  if (!insc) {
    insc = ss.insertSheet(ABA_INSCRICOES);
    insc.appendRow(['data_hora', 'id_item', 'item', 'nome', 'token', 'o_que_vai_levar']);
    insc.setFrozenRows(1);
    insc.getRange('A1:F1').setFontWeight('bold');
    insc.hideColumns(5); // token fica oculto
  }
}

function doGet() {
  return json_({ ok: true, itens: lista_() });
}

function doPost(e) {
  let dados;
  try { dados = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, erro: 'Requisição inválida.' }); }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false, erro: 'Muitas pessoas ao mesmo tempo. Tente de novo em instantes.' });
  try {
    if (dados.acao === 'adicionar') return json_(adicionar_(dados));
    if (dados.acao === 'remover') return json_(remover_(dados));
    return json_({ ok: false, erro: 'Ação desconhecida.' });
  } finally {
    lock.releaseLock();
  }
}

function adicionar_(d) {
  const nome = String(d.nome || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!nome) return { ok: false, erro: 'Escreva seu nome.' };
  const item = itens_().find(i => i.id === d.id);
  if (!item) return { ok: false, erro: 'Item não encontrado.' };
  const escolha = String(d.escolha || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (item.livre && !escolha) return { ok: false, erro: 'Escreva o que você vai levar.' };

  const atuais = inscricoes_().filter(r => r.id === item.id);
  if (atuais.length >= item.vagas) {
    return { ok: false, erro: `As vagas de "${item.item}" acabaram de ser preenchidas. Escolha outro item 🙂`, itens: lista_() };
  }
  if (atuais.some(r => r.nome.toLowerCase() === nome.toLowerCase())) {
    return { ok: false, erro: 'Esse nome já está neste item.', itens: lista_() };
  }
  const token = Utilities.getUuid();
  SpreadsheetApp.getActive().getSheetByName(ABA_INSCRICOES)
    .appendRow([new Date(), item.id, item.item, nome, token, item.livre ? escolha : '']);
  return { ok: true, token, h: hash_(token), itens: lista_() };
}

function remover_(d) {
  const aba = SpreadsheetApp.getActive().getSheetByName(ABA_INSCRICOES);
  const valores = aba.getDataRange().getValues();
  for (let r = valores.length - 1; r >= 1; r--) {
    if (valores[r][4] && valores[r][4] === d.token) {
      aba.deleteRow(r + 1);
      return { ok: true, itens: lista_() };
    }
  }
  return { ok: false, erro: 'Só quem colocou o nome pode removê-lo (fale com a organização).', itens: lista_() };
}

function itens_() {
  const v = SpreadsheetApp.getActive().getSheetByName(ABA_ITENS).getDataRange().getValues().slice(1);
  return v.filter(r => r[0]).map(r => ({
    id: String(r[0]).trim(), grupo: String(r[1]), icone: String(r[2]),
    item: String(r[3]), descricao: String(r[4]), vagas: Number(r[5]) || 1,
    livre: /^s(im)?$/i.test(String(r[6] || '').trim()),
  }));
}

function inscricoes_() {
  const v = SpreadsheetApp.getActive().getSheetByName(ABA_INSCRICOES).getDataRange().getValues().slice(1);
  return v.filter(r => r[1]).map(r => ({
    id: String(r[1]).trim(), nome: String(r[3]), token: String(r[4]), escolha: String(r[5] || ''),
  }));
}

/** Lista pública: nunca envia os tokens, só um "dono" opaco para o próprio aparelho reconhecer. */
function lista_() {
  const insc = inscricoes_();
  return itens_().map(i => ({
    ...i,
    nomes: insc.filter(r => r.id === i.id).map(r => ({ nome: r.nome, escolha: r.escolha, h: hash_(r.token) })),
  }));
}

function hash_(t) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t);
  return b.slice(0, 8).map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
