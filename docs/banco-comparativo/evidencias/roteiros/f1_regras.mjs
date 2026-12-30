// Confronto do mandato 03, caso CC-F1 (fidelidade ao legado): as mesmas
// regras do Trancamento Total para as três propostas. Fonte do legado:
// caiolunardi/Sistemas_IPUSP_GoogleScript @ a08959c (só leitura).
// F = sistemas/trancamento-total/formulario/src/Codigo.gs (v1.3)
// G = sistemas/trancamento-total/gerenciador/src/Codigo.gs (v1.1 no
//     repositório; a 1.0 em uso fica fora do Git, segundo o README dele)
// D = docs/sistemas/trancamento-total/DADOS_E_SEGURANCA_GERENCIADOR.md
import { readFileSync } from 'node:fs';
const dados = JSON.parse(readFileSync(new URL('./f1_regras.json', import.meta.url), 'utf8'));
// As regras ficam em f1_regras.json, lido também pelo roteiro em Python.
export const LEGADO = dados.legado;
export const REGRAS = dados.regras;
// FIEL: a proposta impõe a regra e a sondagem confirma. PREVISTO: a regra
// está registrada para uma camada ou operação ainda não implementada, e a
// sondagem mostra que o DDL ou o serviço atual não a impõe.
// DIFERENCA_DELIBERADA: comportamento diferente, com motivo registrado.
// DIVERGENTE: comportamento diferente, sem decisão ligada à regra do
// legado. LACUNA: não modelada.
export function linha(proposta, sha, regra, { onde, sondagem, observado, classe, fonte }) {
  const [enunciado, citacao] = REGRAS[regra];
  return { proposta, sha, caso: 'CC-F1', regra, legado: `${citacao} @ ${LEGADO.slice(0, 7)}`, enunciado, onde, sondagem, observado, classe, fonte };
}
