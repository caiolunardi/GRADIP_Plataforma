// H07/H08/H09: plano privado, destinos fixos, nenhuma credencial persistida.
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const API='https://gradip-banco-homologacao.gradip-usp.workers.dev/api/';
export const EQUIPE='https://gradip-servidores-beta.gradip-usp.workers.dev';
export const ALUNO='https://gradip-plataforma-beta.gradip-usp.workers.dev';
export function validarPlano(p){const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);if(!p||p.revisao!==SHA||![p.lote,p.pessoa,p.admissao].every(uuid)||new Set([p.lote,p.pessoa,p.admissao]).size!==3||typeof p.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(p.email)||p.email!==p.email.toLowerCase())throw Error('PLANO_INVALIDO');return p;}
export function alterarAssinatura(token){
 const partes=typeof token==='string'?token.split('.'):[];
 if(partes.length!==3||!partes.every(s=>/^[A-Za-z0-9_-]+$/.test(s)))throw Error('TOKEN_INVALIDO');
 const sig=atob(partes[2].replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-partes[2].length%4)%4));
 if(sig.length<64)throw Error('ASSINATURA_CURTA');
 const alterada=String.fromCharCode(sig.charCodeAt(0)^1)+sig.slice(1);
 return partes[0]+'.'+partes[1]+'.'+btoa(alterada).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export async function provarH08(buscar=fetch){
 const casos=[['origem','https://gradip-h08.invalid',true,'application/json','ORIGEM_NAO_PERMITIDA'],['cabecalho',EQUIPE,false,'application/json','CABECALHO_AUSENTE'],['conteudo',EQUIPE,true,'text/plain','TIPO_DE_CONTEUDO']];const provas=[];
 for(const [caso,origin,cab,tipo,esperado]of casos){try{
  const r=await buscar(API+'sessao',{method:'POST',credentials:'omit',redirect:'manual',headers:{origin,'content-type':tipo,...(cab?{'x-gradip-requisicao':'1'}:{})},body:'{}',signal:AbortSignal.timeout(30000)});
  const j=await r.json();const motivo=typeof j.erro==='string'&&/^[A-Z0-9_]{1,80}$/.test(j.erro)?j.erro:null;
  provas.push({caso,http:r.status,motivo,ok:r.status===403&&motivo===esperado});
 }catch{provas.push({caso,http:null,motivo:'FALHA_DE_TRANSPORTE_OU_JSON',ok:false});}}
 return {h08:provas.every(p=>p.ok)?'OK':'DIVERGENTE',credenciais:'OMITIDAS',provas};
}
const q=s=>"'"+s.replace(/'/g,"''")+"'";
export function consultaEstado(p){validarPlano(p);const i=`SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}`;return `SELECT
 (SELECT count(*) FROM ace_admissoes a JOIN ace_identidades i ON i.id=a.identidade_id WHERE a.id=${q(p.admissao)} AND a.email=${q(p.email)} AND a.pessoa_id=${q(p.pessoa)} AND a.revogada_em IS NULL AND a.consumida_em IS NOT NULL AND i.pessoa_id=a.pessoa_id AND i.email_login=a.email AND i.vinculacao='MANUAL' AND i.dominio_hospedado IS NULL AND i.bloqueada_em IS NULL) admissao_vinculada,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL) perfis_teste,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id IN (${i}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas,
 (SELECT count(*) FROM ace_identidades WHERE email_login=${q(p.email)}) contas_email,
 (SELECT versao FROM ace_identidades WHERE id IN (${i})) versao_identidade,
 (SELECT ultimo_acesso_em FROM ace_identidades WHERE id IN (${i})) ultimo_acesso_em,
 (SELECT versao FROM ace_admissoes WHERE id=${q(p.admissao)}) versao_admissao,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id IN (${i})) sessoes_teste_total,
 (SELECT count(*) FROM aud_eventos WHERE ator_identidade_id IN (${i})) eventos_teste,
 (SELECT count(*) FROM ace_identidades) identidades_total,
 (SELECT count(*) FROM ace_sessoes) sessoes_total,
 (SELECT count(*) FROM ace_entradas_recusadas) entradas_recusadas_total`;
}
export function baseValida(s){return s?.admissao_vinculada===1&&s.perfis_teste===0&&s.sessoes_ativas===0&&s.contas_email===1&&Number.isSafeInteger(s.versao_identidade)&&s.versao_identidade>=1&&Number.isSafeInteger(s.versao_admissao)&&s.versao_admissao>=1&&['sessoes_teste_total','eventos_teste','identidades_total','sessoes_total','entradas_recusadas_total'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&typeof s.ultimo_acesso_em==='string';}
export function semMudanca(a,b){return baseValida(a)&&baseValida(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);}
export function consultaFecho(p,marco){validarPlano(p);if(!Number.isSafeInteger(marco)||marco<0)throw Error('MARCO_INVALIDO');const i=`SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}`;return `SELECT
 (SELECT count(*) FROM aud_eventos WHERE seq>${marco} AND ator_identidade_id IN (${i}) AND operacao_codigo='ACE.SESSAO.INICIAR' AND resultado='SUCESSO') logins,
 (SELECT count(*) FROM aud_eventos WHERE seq>${marco} AND ator_identidade_id IN (${i}) AND operacao_codigo='ACE.SESSAO.ENCERRAR' AND resultado='SUCESSO') saidas,
 (SELECT count(*) FROM aud_eventos WHERE seq>${marco} AND ator_identidade_id IN (${i})) eventos_total,
 (SELECT count(*) FROM ace_sessoes s JOIN aud_eventos l ON l.entidade_id=s.id AND l.operacao_codigo='ACE.SESSAO.INICIAR' AND l.resultado='SUCESSO' AND l.seq>${marco} WHERE s.identidade_id IN (${i}) AND s.portal='EQUIPE' AND s.encerrada_em IS NOT NULL AND s.motivo_encerramento='SAIDA' AND EXISTS (SELECT 1 FROM aud_eventos e WHERE e.seq>l.seq AND e.sessao_id=s.id AND e.operacao_codigo='ACE.SESSAO.ENCERRAR' AND e.resultado='SUCESSO')) sessoes_equipe_encerradas`;
}
export function fechoValido(a,b,r){return baseValida(a)&&baseValida(b)&&r?.logins===1&&r.saidas===1&&r.eventos_total===2&&r.sessoes_equipe_encerradas===1&&b.sessoes_teste_total===a.sessoes_teste_total+1&&b.sessoes_total===a.sessoes_total+1&&b.eventos_teste===a.eventos_teste+2&&b.versao_identidade===a.versao_identidade+1&&b.versao_admissao===a.versao_admissao&&b.identidades_total===a.identidades_total&&b.entradas_recusadas_total===a.entradas_recusadas_total;}
