// Catálogo mínimo de disciplinas (B3): rótulos e validação comuns ao
// navegador, ao Worker e ao operador que importa a planilha DISCIPLINAS.
export const UNIVERSOS={IP:'Do IP',IP_PARA_OUTRAS:'Do IP para outras unidades',OUTRA_PARA_IP:'De outra unidade para o IP',EXTERNA:'Externa'};
export const SITUACOES={ATIVA:'Ativa',FORA_DA_ESTRUTURA_ATUAL:'Fora da estrutura atual',EXCLUIDA:'Excluída',SUBSTITUIDA:'Substituída'};
// A ficha não marca Substituída: isso é troca de código como disciplina
// nova, que entra com a estrutura completa (B10).
export const SITUACOES_DA_FICHA=['ATIVA','FORA_DA_ESTRUTURA_ATUAL','EXCLUIDA'];
export const CODIGO=/^[A-Z0-9]{3,12}$/;
export const ID_DISCIPLINA=/^disc_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const LIMITE_ANTERIORES=20;
export const LIMITE_CONSULTA=10;
export const normalizarCodigo=v=>String(v??'').normalize('NFKC').replace(/\s+/g,'').toUpperCase();
// "0420130, 0420131" ou "0420130;0420131" -> lista normalizada, sem repetição.
export function codigosDoTexto(v){const l=String(v??'').split(/[,;\n]+/).map(normalizarCodigo).filter(Boolean);return [...new Set(l)];}
// EC-R05: 15 h por crédito-aula e 30 h por crédito-trabalho.
export const cargaHoraria=(aula,trabalho)=>aula===null||trabalho===null?null:aula*15+trabalho*30;
export const totalCreditos=(aula,trabalho)=>aula===null||trabalho===null?null:aula+trabalho;
// Faixa de crédito novo nesta ficha. A faixa única com a Estrutura está pendente.
const creditoNaFaixa=v=>v===null||(Number.isInteger(v)&&v>=0&&v<=99);
// Valor já gravado fora de 0–99 não bloqueia o resto da ficha. Valor novo fora da faixa continua recusado.
export function creditoAceitoNaFicha(v,gravado){
 if(creditoNaFaixa(v))return true;
 return Number.isInteger(v)&&v>=0&&gravado!==undefined&&gravado!==null&&v===gravado;
}
// CH igual à conta dos créditos gravados acompanha a troca de crédito.
// CH diferente foi gravada de propósito e permanece até edição desse campo.
export function cargaNaGravacaoDoCatalogo(gravada,atuais,novos){
 const derivada=cargaHoraria(atuais?.aula??null,atuais?.trabalho??null);
 const propria=gravada!==derivada;
 const mudou=(novos?.aula??null)!==(atuais?.aula??null)||(novos?.trabalho??null)!==(atuais?.trabalho??null);
 if(propria||!mudou)return {ch:gravada??null,recalcular:false};
 return {ch:cargaHoraria(novos?.aula??null,novos?.trabalho??null),recalcular:true};
}
const CONTROLE=/[\u0000-\u001f\u007f]/;
const CAMPOS_FICHA=new Set(['id','versao','codigo','nome','universo','departamento','creditos_aula','creditos_trabalho','situacao','link_jupiter','codigos_anteriores']);
// Valida a ficha (cadastro manual ou alteração). Devolve {motivo,campo} ou null.
export function validarFicha(d,opcoes={}){
 if(!d||typeof d!=='object'||Array.isArray(d))return {motivo:'CAMPO_INVALIDO'};
 const extra=Object.keys(d).find(k=>!CAMPOS_FICHA.has(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(typeof d.id!=='string'||!ID_DISCIPLINA.test(d.id))return {motivo:'CAMPO_INVALIDO',campo:'id'};
 if(!Number.isInteger(d.versao)||d.versao<0)return {motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(typeof d.codigo!=='string'||!CODIGO.test(d.codigo))return {motivo:'CODIGO_INVALIDO',campo:'codigo'};
 if(typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.length>300||CONTROLE.test(d.nome))return {motivo:'CAMPO_INVALIDO',campo:'nome'};
 if(!Object.hasOwn(UNIVERSOS,d.universo))return {motivo:'CAMPO_INVALIDO',campo:'universo'};
 if(d.departamento!==null&&(typeof d.departamento!=='string'||d.departamento.trim().length<2||d.departamento.length>60||CONTROLE.test(d.departamento)))return {motivo:'CAMPO_INVALIDO',campo:'departamento'};
 const gravados=opcoes.gravados??{};
 if(!creditoAceitoNaFicha(d.creditos_aula,gravados.creditos_aula))return {motivo:'CREDITOS_INVALIDOS',campo:'creditos_aula'};
 if(!creditoAceitoNaFicha(d.creditos_trabalho,gravados.creditos_trabalho))return {motivo:'CREDITOS_INVALIDOS',campo:'creditos_trabalho'};
 if(!SITUACOES_DA_FICHA.includes(d.situacao))return {motivo:'CAMPO_INVALIDO',campo:'situacao'};
 if(d.link_jupiter!==null&&(typeof d.link_jupiter!=='string'||!/^https:\/\/[^\s<>"]+$/.test(d.link_jupiter)||d.link_jupiter.length>500))return {motivo:'CAMPO_INVALIDO',campo:'link_jupiter'};
 const a=d.codigos_anteriores;
 if(!Array.isArray(a)||a.length>LIMITE_ANTERIORES||a.some(c=>typeof c!=='string'||!CODIGO.test(c))||new Set(a).size!==a.length)return {motivo:'CODIGO_INVALIDO',campo:'codigos_anteriores'};
 if(a.includes(d.codigo))return {motivo:'CODIGO_ANTERIOR_IGUAL_AO_ATUAL',campo:'codigos_anteriores'};
 return null;
}
