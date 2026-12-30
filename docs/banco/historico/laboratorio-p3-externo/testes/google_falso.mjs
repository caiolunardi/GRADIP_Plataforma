// Fachada Google fictícia para o Nucleo.js original (mesmo contrato da
// fachada de tests/banco/p3_adaptador.test.mjs), com recursos da config
// fictícia: pastas, arquivo a mover, temporário e modelo G-10 com marcadores.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

export function nucleoOriginal(produto) {
  const ctx = vm.createContext({});
  vm.runInContext(`${readFileSync(join(produto, 'adaptador', 'apps-script', 'Nucleo.js'), 'utf8')}\nthis.Nucleo = Nucleo;`, ctx);
  return ctx.Nucleo;
}
const sha = (b) => createHash('sha256').update(Buffer.from(b)).digest('hex');

export function googleFalso(config, { agora = () => new Date().toISOString(), conteudo = Buffer.from('%PDF-1.4 conteudo ficticio B4') } = {}) {
  const g0 = config.recursos_google;
  let n = 0;
  const objetos = new Map(); const enviados = []; const linhas = [];
  const props = new Map([['DESTINOS_PERMITIDOS', config.caixas_permitidas.join(',')]]);
  const temporario = new Map([[g0.temporario_ref, conteudo]]);
  const novo = (o) => { const id = `obj-ficticio-${String(++n).padStart(4, '0')}`; objetos.set(id, { id, lixeira: false, ...o }); return id; };
  for (const id of [g0.pasta_raiz_teste_id, g0.pasta_destino_teste_id]) objetos.set(id, { id, tipo: 'PASTA', pai: null, lixeira: false, props: {} });
  objetos.set(g0.arquivo_mover_id, { id: g0.arquivo_mover_id, tipo: 'ARQUIVO', pai: g0.pasta_raiz_teste_id, lixeira: false, props: {}, bytes: conteudo });
  const textoModelo = g0.modelo_g10_campos.map((k) => `{{${k}}}`).join(' ');
  objetos.set(g0.modelo_g10_id, { id: g0.modelo_g10_id, tipo: 'ARQUIVO', pai: null, lixeira: false, props: {}, texto: textoModelo });
  const conta = { criadas: 0, movidos: 0 };
  const g = {
    ambiente: 'homologacao', agora, sha256: (b) => sha(b), deBase64: (s) => Buffer.from(s, 'base64'),
    propriedades: { ler: (k) => props.get(k) ?? null, gravar: (k, v) => props.set(k, v) },
    temporario: { ler: (ref) => temporario.get(ref) ?? null },
    drive: {
      acharPorPropriedade: (pasta, chave, valor, tipo) => { for (const o of objetos.values()) if (o.pai === pasta && !o.lixeira && o.props?.[chave] === valor && (tipo !== 'PASTA' || o.tipo === 'PASTA')) return o.id; return null; },
      criarPasta: (pai, nome, p) => { conta.criadas++; return novo({ tipo: 'PASTA', pai, nome, props: p }); },
      criarArquivo: (pai, nome, bytes, p) => { conta.criadas++; return novo({ tipo: 'ARQUIVO', pai, nome, bytes: Buffer.from(bytes), props: p }); },
      bytes: (id) => objetos.get(id).bytes,
      estado: (id) => { const o = objetos.get(id); return o ? { pai: o.pai, lixeira: o.lixeira } : null; },
      mover: (id, destino) => { objetos.get(id).pai = destino; conta.movidos++; },
      propriedades: (id) => ({ ...(objetos.get(id)?.props ?? {}) }),
      marcar: (id, p) => { const o = objetos.get(id); o.props = { ...o.props, ...p }; },
    },
    docs: {
      copiar: (modelo, pasta, nome, p) => { conta.criadas++; return novo({ tipo: 'ARQUIVO', pai: pasta, nome, props: { ...p }, texto: objetos.get(modelo).texto }); },
      // Como o getText() real: marcadores {{x}} do corpo; troca só se nada faltar.
      preencher: (id, campos) => {
        const o = objetos.get(id);
        const marcadores = [...o.texto.matchAll(/\{\{([^{}]*)\}\}/g)].map((m) => m[1]);
        const invalidos = marcadores.filter((k) => !/^[A-Za-z0-9_]{1,60}$/.test(k));
        const ausentes = [...new Set(marcadores.filter((k) => !(k in campos)))];
        if (invalidos.length || ausentes.length) return { invalidos, ausentes, pendentes: [] };
        o.texto = o.texto.replace(/\{\{([A-Za-z0-9_]{1,60})\}\}/g, (_, k) => String(campos[k]));
        return { invalidos: [], ausentes: [], pendentes: [] };
      },
    },
    gmail: { enviar: (m) => { enviados.push(JSON.parse(JSON.stringify(m))); return `gmail-ficticio-${enviados.length}`; } },
    planilha: { linhas: () => linhas.map((l) => [...l]), acrescentar: (l) => { linhas.push(l); return linhas.length; } },
  };
  return { g, objetos, enviados, linhas, props, temporario, conta, novo, textoModelo, sha256: sha(conteudo), bytes: conteudo.length };
}
