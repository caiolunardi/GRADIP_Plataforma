// Catálogo das operações que o código do Worker implementa e das reações
// declaradas pelos módulos (ARQUITETURA.md, seção 4, R5; INTEGRIDADE_E_CONCORRENCIA.md,
// seção 3.1). O catálogo global do banco é ace_operacoes (ADR-B009): toda
// operação do código precisa existir lá, no mesmo módulo, com a mesma
// natureza e a mesma exigência, e a guarda confere em cada batch que ela
// está ativa. A habilitação do módulo no ambiente vem da configuração do
// Worker (MODULOS_HABILITADOS), nunca de migration.
import { todas } from './d1.mjs';
import * as sis from './modulos/sis.mjs';
import * as ins from './modulos/ins.mjs';
import * as pes from './modulos/pes.mjs';
import * as ace from './modulos/ace.mjs';
import * as int from './modulos/int.mjs';
import * as aud from './modulos/aud.mjs';
import * as doc from './modulos/doc.mjs';
import * as sol from './modulos/sol.mjs';
import * as trt from './modulos/trt.mjs';
import * as hab from './modulos/hab.mjs';
import * as ec from './modulos/ec.mjs';
import * as exc from './modulos/exc.mjs';
import * as trp from './modulos/trp.mjs';
import * as rc from './modulos/rc.mjs';
import * as col from './modulos/col.mjs';
import * as dip from './modulos/dip.mjs';
import * as busp from './modulos/busp.mjs';
import * as mix from './modulos/mix.mjs';
import * as gh from './modulos/gh.mjs';
import * as ate from './modulos/ate.mjs';
import * as ateFilas from './modulos/ate/filas.mjs';
import * as atePainel from './modulos/ate/painel.mjs';
import * as ateAnteriores from './modulos/ate/anteriores.mjs';
import * as ateAvaliacoes from './modulos/ate/avaliacoes.mjs';
import * as ateAvisosSetor from './modulos/ate/avisos-setor.mjs';
import * as ateAvisosRotina from './modulos/ate/avisos-rotina.mjs';
import * as cha from './modulos/cha.mjs';

export const MODULOS_DO_NUCLEO = [sis, ins, pes, ace, int, aud, doc, sol];
export const MODULOS_DE_DOMINIO = [trt, hab, ec, exc, trp, rc, col, dip, busp, mix, gh, ate, ateFilas, atePainel, ateAnteriores, ...[ateAvaliacoes, ateAvisosSetor, ateAvisosRotina].map((m) => ({ MODULO: ate.MODULO, operacoes: m.operacoes })), cha];

export function montarCatalogo(extras = []) {
  const m = new Map();
  for (const mod of [...MODULOS_DO_NUCLEO, ...MODULOS_DE_DOMINIO, ...extras]) for (const op of mod.operacoes ?? []) {
    if (m.has(op.codigo)) throw new Error(`operação repetida no catálogo do código: ${op.codigo}`);
    if (!op.codigo.startsWith(mod.MODULO.toUpperCase() + '.')) throw new Error(`${op.codigo} declarada fora do módulo ${mod.MODULO}`);
    m.set(op.codigo, { ...op, modulo: mod.MODULO });
  }
  return m;
}
export function modulosHabilitados(env) {
  return new Set(String(env?.MODULOS_HABILITADOS ?? '').split(',').map((s) => s.trim()).filter(Boolean));
}
// Reações a um fato, na ordem dos módulos. O módulo que publica o fato não
// nomeia quem reage: cada módulo declara as suas em `reacoes`.
export function reacoesDe(fato, extras = [], modo = 'NO_BATCH') {
  return [...MODULOS_DO_NUCLEO, ...MODULOS_DE_DOMINIO, ...extras].flatMap((mod) => (mod.reacoes ?? []).filter((r) => r.fato === fato && (r.modo ?? 'NO_BATCH') === modo).map((r) => ({ ...r, modulo: mod.MODULO })));
}
// Confere o catálogo do código contra ace_operacoes.
export async function conferirCatalogo(db, catalogo) {
  const { linhas } = await todas(db, 'SELECT codigo, modulo_codigo, natureza, exige, ativa FROM ace_operacoes');
  const banco = new Map(linhas.map((l) => [l.codigo, l]));
  const problemas = [];
  for (const [codigo, op] of catalogo) {
    const b = banco.get(codigo);
    if (!b) { problemas.push(`${codigo}: não existe em ace_operacoes`); continue; }
    if (b.modulo_codigo !== op.modulo) problemas.push(`${codigo}: módulo ${b.modulo_codigo} no banco, ${op.modulo} no código`);
    if (b.natureza !== op.natureza) problemas.push(`${codigo}: natureza ${b.natureza} no banco, ${op.natureza} no código`);
    if (b.exige !== op.exige) problemas.push(`${codigo}: exige ${b.exige} no banco, ${op.exige} no código`);
    if (b.ativa !== 1) problemas.push(`${codigo}: inativa em ace_operacoes`);
  }
  return problemas;
}
