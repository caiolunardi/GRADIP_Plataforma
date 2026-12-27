// Serviços do Apps Script simulados para carregar o adaptador REAL
// (adaptador/apps-script/Nucleo.js e Codigo.js) num contexto isolado do
// node:vm (mandato 10). A fachada é a de Codigo.js, sem troca: os testes
// conferem os argumentos que ela passa a Drive, DocumentApp e GmailApp.
// Limites do simulador: o Drive guarda só id, pai, lixeira, propriedades de
// app e bytes; o documento é um texto só (corpo), com getText, replaceText e
// findText por expressão regular do JavaScript, e a troca segue as regras
// de escape do Java (\$ e \\). Nada disso prova o comportamento do Google.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const FONTE_NUCLEO = readFileSync(join(RAIZ, 'adaptador', 'apps-script', 'Nucleo.js'), 'utf8');
export const FONTE_CODIGO = readFileSync(join(RAIZ, 'adaptador', 'apps-script', 'Codigo.js'), 'utf8');
export const comSinal = (bytes) => Array.from(new Int8Array(Buffer.from(bytes)));
const semSinal = (bytes) => Buffer.from(Uint8Array.from(bytes, (b) => b & 0xff));

export function servicosGoogle({ props: inicial = {} } = {}) {
  const props = new Map(Object.entries({ AMBIENTE: 'homologacao', ...inicial }));
  const arquivos = new Map();
  const rascunhos = [];
  const listagens = [];
  const falhas = { abrir: 0, substituirNa: 0, marcar: 0, rascunho: 0, criarAntes: 0, criarDepois: 0 };
  const conta = { copias: 0, aberturas: 0, substituicoes: 0, salvos: 0, enviados: 0, criados: 0 };
  let n = 0;
  let uuids = 0;
  const novoId = () => `arquivo-ficticio-${String(++n).padStart(6, '0')}`;
  const pasta = (id) => arquivos.set(id, { id, pasta: true, pai: null, lixeira: false, appProperties: {} });
  ['pasta-ficticia', 'pasta-recebidos-ficticia'].forEach(pasta);
  arquivos.set('modelo-ficticio', { id: 'modelo-ficticio', pai: null, lixeira: false, appProperties: {}, corpo: 'Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.' });

  const Drive = {
    Files: {
      list: (opcoes) => {
        const { q, pageSize = 100, pageToken, fields } = opcoes;
        listagens.push({ ...opcoes });
        const pai = /'([^']+)' in parents/.exec(q)?.[1];
        const k = /key='([^']+)' and value='([^']+)'/.exec(q);
        const soPastas = q.includes("mimeType = 'application/vnd.google-apps.folder'");
        const trecho = /name contains '([^']*)'/.exec(q)?.[1];
        const files = [...arquivos.values()].filter((a) => a.pai === pai && !a.lixeira && (!k || a.appProperties?.[k[1]] === k[2]) && (!soPastas || a.pasta) && (trecho === undefined || String(a.nome ?? '').includes(trecho))).map((a) => ({ id: a.id, name: a.nome }));
        // Drive v3 pode limitar a resposta mesmo com mais correspondências.
        // O token só aparece se solicitado na máscara fields.
        const inicio = Number(pageToken ?? 0);
        const fim = inicio + pageSize;
        return { files: files.slice(inicio, fim), ...(fim < files.length && (!fields || fields.includes('nextPageToken')) ? { nextPageToken: String(fim) } : {}) };
      },
      // criarAntes: falha sem criar; criarDepois: cria e a resposta se perde.
      create: (meta, blob) => { if (falhas.criarAntes > 0) { falhas.criarAntes--; throw new Error('Service unavailable: ficticio'); } conta.criados++; const id = novoId(); arquivos.set(id, { id, pasta: meta.mimeType === 'application/vnd.google-apps.folder', pai: meta.parents[0], nome: meta.name, lixeira: false, appProperties: { ...(meta.appProperties ?? {}) }, bytes: blob ? blob.bytes : null }); if (falhas.criarDepois > 0) { falhas.criarDepois--; throw new Error('Timeout ficticio depois de criar'); } return { id }; },
      copy: (meta, origem) => { conta.copias++; const id = novoId(); arquivos.set(id, { id, pai: meta.parents[0], nome: meta.name, lixeira: false, appProperties: { ...(meta.appProperties ?? {}) }, corpo: arquivos.get(origem).corpo }); return { id }; },
      get: (id) => { const a = arquivos.get(id); if (!a) throw new Error('File not found: ' + id); return { id, trashed: a.lixeira, parents: [a.pai], appProperties: { ...a.appProperties } }; },
      update: (meta, id) => { if (falhas.marcar > 0) { falhas.marcar--; throw new Error('Rate Limit Exceeded (ficticio)'); } const a = arquivos.get(id); a.appProperties = { ...a.appProperties, ...(meta.appProperties ?? {}) }; return { id }; },
    },
  };
  const DocumentApp = {
    openById: (id) => {
      conta.aberturas++;
      if (falhas.abrir > 0) { falhas.abrir--; throw new Error('Service invoked too many times: quota ficticia'); }
      const a = arquivos.get(id);
      return {
        getBody: () => ({
          replaceText: (padrao, troca) => {
            conta.substituicoes++;
            if (falhas.substituirNa && conta.substituicoes === falhas.substituirNa) throw new Error('Service unavailable: quota ficticia');
            const literal = troca.replace(/\\(.)/g, '$1');
            a.corpo = a.corpo.replace(new RegExp(padrao, 'g'), () => literal);
          },
          findText: (padrao) => (new RegExp(padrao).test(a.corpo) ? {} : null),
          getText: () => a.corpo,
        }),
        saveAndClose: () => { conta.salvos++; },
      };
    },
  };
  const GmailApp = {
    createDraft: (para, assunto, texto, opcoes) => {
      if (falhas.rascunho > 0) { falhas.rascunho--; throw new Error('Service invoked too many times: quota ficticia'); }
      const r = { para, assunto, texto, opcoes: JSON.parse(JSON.stringify(opcoes ?? {})) };
      rascunhos.push(r);
      return { send: () => { conta.enviados++; return { getId: () => `mensagem-ficticia-${rascunhos.length}` }; } };
    },
  };
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'SHA_256' },
    computeDigest: (_, bytes) => comSinal(createHash('sha256').update(semSinal(bytes)).digest()),
    base64Encode: b=>semSinal(b).toString('base64'),
    base64Decode: (s) => comSinal(Buffer.from(s, 'base64')),
    newBlob: (bytes, tipo, nome) => ({ bytes: semSinal(bytes), nome }),
    getUuid: () => `0000aaaa-0000-4000-8000-${String(++uuids).padStart(12, '0')}`,
  };
  // Mandato 13 (envio direto): a trava conta as tentativas e pode estar
  // ocupada; o ContentService devolve o texto e o tipo; o UrlFetchApp e o
  // ScriptApp registram cada chamada (rota e cabeçalhos, sem o token) e
  // respondem o que o teste mandar, de forma síncrona como no Apps Script.
  // Sem resposta definida, a chamada lança: prova que a recusa não chegou lá.
  const novaTrava = () => ({ tentativas: 0, ocupada: false, presa: false, esperas: [], liberacoes: 0 });
  const trava = novaTrava(), usuario = novaTrava();
  const lock = t => ({
    tryLock(ms) { t.tentativas++; t.esperas.push(ms); if (t.ocupada || t.presa) return false; t.presa = true; return true; },
    releaseLock() { assertPresa(t); t.presa = false; t.liberacoes++; },
  });
  function assertPresa(t) { if (!t.presa) throw new Error('Liberação sem aquisição'); }
  const LockService = { getScriptLock: () => lock(trava), getUserLock: () => lock(usuario) };
  const ContentService = { MimeType: { JSON: 'application/json' }, createTextOutput: (texto) => ({ texto, tipo: null, setMimeType(t) { this.tipo = t; return this; } }) };
  const web = { chamadas: [], tokens: 0, responder: null };
  const UrlFetchApp = { fetch: (url, opcoes) => {
    const rota = String(url).split('/api/adaptador/')[1];
    web.chamadas.push({ url: String(url).split('/api/adaptador/')[0], rota, cliente: opcoes.headers['X-Gradip-Cliente'], comToken: /^Bearer token-ficticio-/.test(opcoes.headers.Authorization), corpo: JSON.parse(opcoes.payload) });
    if (!web.responder) throw new Error('UrlFetchApp chamado sem resposta definida no teste');
    const r = web.responder(rota, JSON.parse(opcoes.payload));
    return { getContentText: () => JSON.stringify(r), getResponseCode: () => 200 };
  } };
  const ScriptApp = { getIdentityToken: () => { web.tokens++; return `token-ficticio-${web.tokens}`; } };
  const DriveApp = {getFolderById:id=>{if(!arquivos.get(id)?.pasta)throw new Error('File not found');return {getId:()=>id};},getFileById:id=>{const a=arquivos.get(id);if(!a)throw new Error('File not found');return {getBlob:()=>({getBytes:()=>comSinal(a.bytes)}),getAs:()=>({getBytes:()=>comSinal(a.bytes??Buffer.from('%PDF-1.4\n'+(a.corpo??'')))}),moveTo:p=>{a.pai=p.getId();}};}};
  const PropertiesService = { getScriptProperties: () => ({ getProperties: () => Object.fromEntries(props), deleteProperty: k => props.delete(k), getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)) }) };
  return { servicos: { Drive, DocumentApp, GmailApp, Utilities, DriveApp, PropertiesService, LockService, ContentService, UrlFetchApp, ScriptApp }, arquivos, rascunhos, falhas, conta, props, trava, usuario, web, listagens };
}

// O núcleo e a fachada reais no mesmo contexto, como no projeto Apps Script.
// R e P são o receberEnvio_ e o doPost do mandato 13 (ausentes em código
// anterior); logs guarda o que o adaptador escreveria no console.
export function carregarAdaptador(simulado) {
  const logs = [];
  const ctx = vm.createContext({ ...simulado.servicos, console: { log: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')) } });
  vm.runInContext(`${FONTE_NUCLEO}\n${FONTE_CODIGO}\nthis.N = Nucleo; this.F = fachada_; this.R = typeof receberEnvio_ === 'function' ? receberEnvio_ : undefined; this.P = typeof doPost === 'function' ? doPost : undefined; this.FUNCOES = Object.keys(this).filter((k) => typeof this[k] === 'function');`, ctx);
  return { ciclo: ctx.cicloDoAdaptador, ensaio: ctx.ensaioConclusaoPerdida, N: ctx.N, g: ctx.F(), R: ctx.R, P: ctx.P, funcoes: [...ctx.FUNCOES], logs };
}
export const simples = (o) => JSON.parse(JSON.stringify(o));
