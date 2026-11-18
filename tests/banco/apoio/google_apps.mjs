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
  const falhas = { abrir: 0, substituirNa: 0, marcar: 0, rascunho: 0, criarAntes: 0, criarDepois: 0 };
  const conta = { copias: 0, aberturas: 0, substituicoes: 0, salvos: 0, enviados: 0, criados: 0 };
  let n = 0;
  const novoId = () => `arquivo-ficticio-${String(++n).padStart(6, '0')}`;
  const pasta = (id) => arquivos.set(id, { id, pasta: true, pai: null, lixeira: false, appProperties: {} });
  ['pasta-ficticia', 'pasta-recebidos-ficticia'].forEach(pasta);
  arquivos.set('modelo-ficticio', { id: 'modelo-ficticio', pai: null, lixeira: false, appProperties: {}, corpo: 'Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.' });

  const Drive = {
    Files: {
      list: ({ q }) => {
        const pai = /'([^']+)' in parents/.exec(q)?.[1];
        const k = /key='([^']+)' and value='([^']+)'/.exec(q);
        const soPastas = q.includes("mimeType = 'application/vnd.google-apps.folder'");
        const files = [...arquivos.values()].filter((a) => a.pai === pai && !a.lixeira && (!k || a.appProperties?.[k[1]] === k[2]) && (!soPastas || a.pasta)).map((a) => ({ id: a.id }));
        return { files };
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
    base64Decode: (s) => comSinal(Buffer.from(s, 'base64')),
    newBlob: (bytes, tipo, nome) => ({ bytes: semSinal(bytes), nome }),
  };
  const DriveApp = { getFileById: (id) => ({ getBlob: () => ({ getBytes: () => comSinal(arquivos.get(id).bytes) }) }) };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)) }) };
  return { servicos: { Drive, DocumentApp, GmailApp, Utilities, DriveApp, PropertiesService }, arquivos, rascunhos, falhas, conta, props };
}

// O núcleo e a fachada reais no mesmo contexto, como no projeto Apps Script.
export function carregarAdaptador(simulado) {
  const ctx = vm.createContext({ ...simulado.servicos, console: { log() {} } });
  vm.runInContext(`${FONTE_NUCLEO}\n${FONTE_CODIGO}\nthis.N = Nucleo; this.F = fachada_;`, ctx);
  return { N: ctx.N, g: ctx.F() };
}
export const simples = (o) => JSON.parse(JSON.stringify(o));
