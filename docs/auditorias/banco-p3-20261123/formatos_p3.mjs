// Plano, fixtures e consulta do lote H-46/E-4. Nao executa operacoes remotas.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const FIXTURES_JS=readFileSync(new URL('./fixtures_formatos_p3.js',import.meta.url),'utf8');
export const GUARDA_JS=readFileSync(new URL('./guarda_pagina_original_p3.js',import.meta.url),'utf8');
export const GUARDA=vm.runInNewContext(GUARDA_JS,{Uint8Array});
export const F=vm.runInNewContext(FIXTURES_JS,{Uint8Array,TextEncoder,atob,btoa});
export const MANIFESTO=Array.from(F.casos,c=>{const bytes=F.gerar(c);return {...c,tamanho_bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};});
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export function validarPlano(p){
 if(!p||typeof p.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(p.email)||!UUID.test(p.pessoa??'')||!UUID.test(p.admissao??'')||!Array.isArray(p.casos)||p.casos.length!==MANIFESTO.length)throw Error('PLANO_FORMATOS_INVALIDO');
 const ids=[p.pessoa,p.admissao];
 for(let i=0;i<MANIFESTO.length;i++){
  const a=p.casos[i],e=MANIFESTO[i];
  if(!a||a.caso!==e.caso||a.tamanho_bytes!==e.tamanho_bytes||a.sha256!==e.sha256)throw Error('FIXTURE_DO_PLANO_DIVERGENTE');
  for(const k of ['documento','bilhete','execucao']){if(!UUID.test(a[k]??''))throw Error('UUID_DO_PLANO_INVALIDO');ids.push(a[k]);}
 }
 if(new Set(ids).size!==ids.length)throw Error('IDS_DO_PLANO_REPETIDOS');return p;
}
const q=s=>"'"+s+"'";
export function consultasFecho(p){
 validarPlano(p);
 const rows=p.casos.map((a,i)=>{
  const c=MANIFESTO[i],d=q(a.documento),b=q(a.bilhete),doc=`FROM doc_documentos WHERE id=${d}`,bil=`FROM doc_bilhetes WHERE id=${b} AND documento_id=${d}`;
  const usa=`FROM aud_eventos WHERE entidade_tabela='doc_bilhetes' AND entidade_id=${b} AND operacao_codigo='DOC.BILHETE.USAR'`;
  const fim=`FROM aud_eventos WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND operacao_codigo='DOC.BILHETE.CONCLUIR'`;
  return `SELECT ${i} ordem,${q(c.caso)} caso,
   (SELECT count(*) ${doc}) documentos,
   (SELECT estado ${doc}) documento_estado,
   (SELECT count(*) ${doc} AND pessoa_id=${q(p.pessoa)} AND origem='ENVIO_TITULAR' AND tipo_codigo='RG' AND formato=${q(c.formato)} AND nome_arquivo=${q(F.nome(c,a.documento))} AND tamanho_bytes=${c.tamanho_bytes} AND sha256=${q(c.sha256)}) documento_confere,
   (SELECT count(*) ${doc} AND drive_arquivo_id IS NOT NULL AND transferido_em IS NOT NULL AND armazenamento_temporario_ref IS NULL) drive_registrado,
   (SELECT count(*) ${doc} AND drive_arquivo_id IS NULL AND transferido_em IS NULL) sem_drive_registrado,
   (SELECT count(*) FROM doc_documentos WHERE nome_arquivo=${q(F.nome(c,a.documento))}) documentos_mesmo_nome,
   (SELECT count(*) ${bil}) bilhetes,
   (SELECT tentativas ${bil}) tentativas,
   (SELECT count(*) ${bil} AND usado_em IS NULL AND concluido_em IS NULL AND transferencia_id IS NULL AND transferencia_ate IS NULL) transferencia_nunca_iniciada,
   (SELECT count(*) ${bil} AND usado_em IS NOT NULL AND concluido_em IS NOT NULL AND transferencia_id IS NOT NULL AND transferencia_ate IS NOT NULL AND emitido_em<=usado_em AND usado_em<=concluido_em AND concluido_em<expira_em AND concluido_em<transferencia_ate) transferencia_concluida,
   (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(a.execucao)} AND operacao_codigo='DOC.BILHETE.EMITIR' AND resultado='SUCESSO' AND canal='API' AND ator_pessoa_id=${q(p.pessoa)} AND entidade_tabela='doc_documentos' AND entidade_id=${d}) emissoes,
   (SELECT count(*) ${usa}) usos,
   (SELECT count(*) ${usa} AND resultado='SUCESSO' AND canal='ADAPTADOR') usos_sucesso,
   (SELECT count(*) ${fim}) conclusoes,
   (SELECT count(*) ${fim} AND resultado='SUCESSO' AND canal='ADAPTADOR' AND json_extract(detalhe_json,'$.sha256_confere')=1 AND json_extract(detalhe_json,'$.repeticao')=0) conclusoes_hash,
   (SELECT count(*) FROM ace_admissoes WHERE id=${q(p.admissao)} AND pessoa_id=${q(p.pessoa)} AND identidade_id IS NOT NULL AND consumida_em IS NOT NULL AND revogada_em IS NULL) admissoes_consumidas,
   (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)}) perfis_atribuidos,
   (SELECT count(*) FROM ace_sessoes WHERE identidade_id=(SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas`;
 });
 return rows; // Uma consulta por caso: D1 limita compostos a cinco termos.
}
export function avaliarFecho(rows){
 if(!Array.isArray(rows)||rows.length!==7)return 'DIVERGENTE';
 for(let i=0;i<rows.length;i++){
  const r=rows[i],c=MANIFESTO[i],excesso=c.caso==='EXCESSO_101M';
  if(r.ordem!==i||r.caso!==c.caso)return 'DIVERGENTE';
  const e={documentos:excesso?0:1,documento_confere:excesso?0:1,drive_registrado:c.aceito?1:0,sem_drive_registrado:excesso||c.aceito?0:1,documentos_mesmo_nome:excesso?0:1,bilhetes:excesso?0:1,tentativas:excesso?null:c.aceito?1:0,transferencia_nunca_iniciada:excesso||c.aceito?0:1,transferencia_concluida:c.aceito?1:0,emissoes:excesso?0:1,usos:c.aceito?1:0,usos_sucesso:c.aceito?1:0,conclusoes:c.aceito?1:0,conclusoes_hash:c.aceito?1:0,admissoes_consumidas:1,perfis_atribuidos:0,sessoes_ativas:0};
  if(Object.entries(e).some(([k,v])=>r[k]!==v))return 'DIVERGENTE';
  if(excesso?r.documento_estado!==null:c.aceito?r.documento_estado!=='NO_DRIVE':!['AGUARDANDO_TRANSFERENCIA','FALHA_TRANSFERENCIA'].includes(r.documento_estado))return 'DIVERGENTE';
 }
 return 'OK';
}
