// Um comando H22/H25/H26: nucleo original, SQL original no D1 remoto, sem deploy.
import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync,realpathSync,readdirSync,unlinkSync,openSync,closeSync,statSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {conferir} from './conferir_preflight.mjs';
import {SHA,q,novoPlano,validar,carregar,limpeza,conferirPropriedade,consultaRetomada,checkpoint,armarPrazo,consultaFecho,avaliarCaso,consultaGlobal} from './vigencia_fixture_p3.mjs';
const ler=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(ler(p)),hash=s=>createHash('sha256').update(s).digest('hex');
const salvar=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n',{mode:0o600});
const falhar=m=>{const e=Error(m);e.motivo=m;throw e;};
const fontes=json(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url)));
// Apenas parametros produzidos pelo nucleo original: nao substitui ?N dentro de literais.
export function literalizar(sql,params){
 let out='',quoted=false;
 for(let i=0;i<sql.length;i++){
  const c=sql[i];if(c==="'"){out+=c;if(quoted&&sql[i+1]==="'"){out+=sql[++i];continue;}quoted=!quoted;continue;}
  if(c==='?'&&!quoted){const m=sql.slice(i).match(/^\?(\d+)/);if(!m)falhar('PARAMETRO_SQL_INVALIDO');const n=Number(m[1])-1,v=params[n];if(n<0||n>=params.length||!(v===null||typeof v==='string'||typeof v==='number'&&Number.isFinite(v)))falhar('PARAMETRO_SQL_INVALIDO');out+=v===null?'NULL':typeof v==='string'?q(v):String(v);i+=m[0].length-1;}else out+=c;
 }if(quoted)falhar('LITERAL_SQL_INVALIDO');return out;
}
const estadoLimpo=g=>g.perfis_fixture_ativos===0&&g.sessoes_fixture_abertas===0&&g.identidades_fixture_ativas===0&&g.limpeza_auditada===1;
// Classificacao local limitada a tipos/contagens; nunca devolve mensagem ou dados do log.
export function resumirImportacao(texto){
 let x;try{x=JSON.parse(String(texto).trim());}catch{return {formato:String(texto).trim()?'NAO_JSON':'VAZIO',parser_consulta_aceitaria:false};}
 const arr=Array.isArray(x),items=arr?x:[x],primeiro=items[0],results=primeiro?.results;
 return {formato:arr?'ARRAY':x&&typeof x==='object'?'OBJETO':'PRIMITIVO',envelopes:items.length,sucessos:items.filter(v=>v?.success===true).length,results_array:Array.isArray(results),resumo_importacao:Array.isArray(results)&&results.some(r=>r&&Object.hasOwn(r,'Total queries executed')),parser_consulta_aceitaria:arr&&x.length===1&&x[0]?.success===true&&Array.isArray(results)};
}
function diagnosticarLogs(preparo){
 const pastas=readdirSync(preparo).filter(n=>/^vigencia-[A-Za-z0-9]{6}$/.test(n)&&statSync(join(preparo,n)).isDirectory()).sort((a,b)=>statSync(join(preparo,b)).mtimeMs-statSync(join(preparo,a)).mtimeMs);
 const saida=[];for(const pasta of pastas){for(const n of readdirSync(join(preparo,pasta)).sort()){
  const m=/^\d+-(carga|limpeza)\.stdout\.txt$/.exec(n);if(!m)continue;const path=join(preparo,pasta,n),bytes=statSync(path).size;
  saida.push({etapa:m[1],bytes,...(bytes>2097152?{formato:'LOG_GRANDE_NAO_LIDO',parser_consulta_aceitaria:false}:resumirImportacao(ler(path)))});
 }if(saida.length)break;}return saida;
}
export function retomadaSegura(r,own,casos,g,rastreio){return r?.vigencia_p3==='DIVERGENTE'&&r.revisao===SHA&&r.banco==='gradip-homologacao'&&Array.isArray(r.etapas)&&r.etapas.length===0&&own.carga===1&&['pessoas','identidades','sessoes','atribuicoes'].every(k=>own[k]===4)&&rastreio?.eventos_de_prova===0&&['pessoas_proprias','identidades_proprias','sessoes_proprias','atribuicoes_proprias'].every(k=>rastreio[k]===4)&&estadoLimpo(g)&&['H22','H25','H26'].every(k=>{const c=casos[k];return c&&c.negativa_correta===0&&c.negativa_previa===0&&c.negativa_no_batch===0&&c.alvos_criados===0&&c.alteracoes_negocio===0&&c.marcas_pendentes===0&&c.checkpoint_antes_da_recusa===0&&c.revogacao_entre_checkpoint_e_recusa===0&&c.decisao_apos_prazo===0&&c.perfil_retirado===1&&c.sessao_encerrada===1&&c.identidade_sintetica_bloqueada===1;});}
const esperaReal=ms=>new Promise(r=>setTimeout(r,ms));
export async function executar({preparo,provaP2,ferramentas,chamar=spawnSync,esperar=esperaReal,informar=()=>{}}){
 preparo=realpathSync(resolve(preparo));provaP2=realpathSync(resolve(provaP2));
 for(let x=preparo;;x=resolve(x,'..')){if(existsSync(join(x,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(x===resolve(x,'..'))break;}
 let trava;try{trava=openSync(join(preparo,'vigencia-p3.lock'),'wx',0o600);}catch{falhar('ENSAIO_EM_EXECUCAO_OU_TRAVA_ANTIGA_PRESERVE_PREPARO');}
 try{
 const codigo=join(preparo,'codigo'),provaTexto=ler(join(provaP2,'prova.json')),prova=JSON.parse(provaTexto),configTexto=ler(join(preparo,'wrangler.homologacao.jsonc')),preparoTexto=ler(join(preparo,'preparo.json'));
 const planoFile=join(preparo,'vigencia-plano.json'),resultadoFile=join(preparo,'vigencia-resultado.json');const existia=existsSync(planoFile);let p=existia?validar(json(planoFile)):novoPlano();if(!existia)writeFileSync(planoFile,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});let planoTexto=ler(planoFile);
 const f=(ferramentas?[ferramentas]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas')]).find(x=>existsSync(join(x,'node_modules/wrangler/bin/wrangler.js'))&&existsSync(join(x,'node_modules/wrangler/package.json'))&&json(join(x,'node_modules/wrangler/package.json')).version==='4.162.0');if(!f)falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
 const saidas=mkdtempSync(join(preparo,'vigencia-')),pastaM=join(saidas,'migrations');mkdirSync(pastaM);
 const verificar=()=>{for(const [n,h]of Object.entries(fontes)){const b=Buffer.from(ler(join(codigo,n)).replace(/\r\n/g,'\n'));if(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')!==h)falhar('FONTE_AUDITADA_DIVERGENTE');}if(readdirSync(join(codigo,'migrations')).filter(n=>n.endsWith('.sql')).sort().join()!==Object.keys(fontes).filter(n=>n.startsWith('migrations/')).map(n=>n.slice(11)).sort().join())falhar('MIGRATIONS_DIVERGENTES');if(ler(join(provaP2,'prova.json'))!==provaTexto||ler(join(preparo,'wrangler.homologacao.jsonc'))!==configTexto||ler(join(preparo,'preparo.json'))!==preparoTexto||ler(planoFile)!==planoTexto)falhar('ALVO_OU_PLANO_MUDOU');};
 verificar();for(const n of Object.keys(fontes).filter(n=>n.startsWith('migrations/')))writeFileSync(join(pastaM,n.slice(11)),ler(join(codigo,n)).replace(/\r\n/g,'\n'));
 const cfg=join(saidas,'wrangler.json');salvar(cfg,{account_id:prova.conta_esperada,name:'gradip-ensaio-sem-publicacao',compatibility_date:'2026-11-13',workers_dev:false,env:{homologacao:{name:'gradip-banco-homologacao',account_id:prova.conta_esperada,workers_dev:false,d1_databases:[{binding:'BANCO',database_name:'gradip-homologacao',database_id:prova.id,migrations_dir:pastaM}]}}});
 const cfgTexto=ler(cfg),env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saidas,'wrangler.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','GOOGLE_CLIENTES','IMPRESSAO_CHAVE','ADAPTADOR_AUDIENCIAS','DOMINIOS_PERMITIDOS','ORIGENS'])delete env[k];
 let serial=0,fase='PREFLIGHT';const alvo=['BANCO','--env','homologacao','--config',cfg];
 const wr=(args,etapa)=>{fase=etapa.toUpperCase();verificar();if(ler(cfg)!==cfgTexto)falhar('ALVO_TEMPORARIO_MUDOU');const r=chamar(process.execPath,[join(f,'node_modules/wrangler/bin/wrangler.js'),...args],{cwd:saidas,env,encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});const n=String(++serial).padStart(2,'0')+'-'+etapa;writeFileSync(join(saidas,n+'.stdout.txt'),r.stdout??'',{mode:0o600});writeFileSync(join(saidas,n+'.stderr.txt'),r.stderr??'',{mode:0o600});if(r.status!==0)falhar('WRANGLER_FALHOU_'+etapa.toUpperCase());return r.stdout;};
 const mod=await import(pathToFileURL(join(codigo,'docs/banco/ferramentas/migracoes.mjs')).href);
 const consulta=(s,etapa)=>{if(!/^SELECT\b/.test(s)&&s!=='PRAGMA foreign_key_check')falhar('CONSULTA_NAO_PERMITIDA');const r=mod.lerEnvelope(wr(['d1','execute',...alvo,'--remote','--json','--command',s],etapa));if(!r.ok)falhar('ENVELOPE_REMOTO_INVALIDO');return r.linhas;};
 const uma=(s,etapa)=>{const r=consulta(s,etapa);if(r.length!==1)falhar('LEITURA_REMOTA_INVALIDA');return r[0];};
 const guard=async()=>{verificar();let g;try{g=await conferir({preparo,provaP2,ferramentas:f,chamar});}catch{falhar('PREFLIGHT_INTERROMPIDO_CONSULTE_LOG_PRIVADO');}if(g.codigo!==0||g.saida.preflight_p3!=='JA_APLICADA')falhar('ALVO_NAO_CONFIRMADO');const r=uma(mod.CONSULTA_RETRATO,'catalogo'),fk=consulta(mod.CONSULTA_FK,'fk'),cs=mod.conferirRetrato(JSON.parse(r.retrato),fk,pastaM);if(cs.length!==5||cs.some(c=>!c.ok))falhar('CATALOGO_OU_FK_DIVERGENTE');};
 // Import nao e consulta SELECT: status do processo + leituras independentes de efeitos.
 let falhaImportacao=null;
 const aplicar=(s,etapa)=>{const file=join(saidas,etapa+'.sql');try{writeFileSync(file,s,{mode:0o600});salvar(join(saidas,etapa+'-manifesto.json'),{sha256:hash(s),bytes:Buffer.byteLength(s)});const r=wr(['d1','execute',...alvo,'--remote','--yes','--json','--file',file],etapa);salvar(join(saidas,etapa+'-retorno-formato.json'),resumirImportacao(r));}catch(e){falhaImportacao=e.motivo??'IMPORTACAO_NAO_CONFIRMADA';throw e;}finally{if(existsSync(file))unlinkSync(file);}};
 const global=()=>uma(consultaGlobal(p),'global');
 const fecho=()=>Object.fromEntries(['H22','H25','H26'].map(k=>[k,uma(consultaFecho(p,k),'fecho-'+k.toLowerCase())]));
 informar('Conferindo conta institucional, fontes e D1 de homologacao...');await guard();
 let propriedade=uma(conferirPropriedade(p),'fixture-anterior'),retomada=null;
 if(propriedade.carga>0){
  if(existsSync(resultadoFile)){const r=json(resultadoFile),casos=fecho(),g=global();if(r.vigencia_p3==='OK'&&r.revisao===SHA&&['H22','H25','H26'].every(k=>avaliarCaso(k,casos[k]))&&estadoLimpo(g)&&r.preservacao?.atribuicoes_externas===g.atribuicoes_externas&&r.preservacao?.atribuicoes_externas_ativas===g.atribuicoes_externas_ativas)return {...r,reexecucao:'CONFERIDA_SEM_REPETIR'};}
  const anterior=existsSync(resultadoFile)?json(resultadoFile):null,casos=fecho(),g=global(),rastreio=uma(consultaRetomada(p),'rastreio-anterior');
  if(retomadaSegura(anterior,propriedade,casos,g,rastreio)){
   const diagnostico=diagnosticarLogs(preparo),arquivo=join(saidas,'tentativa-anterior-preservada.json');salvar(arquivo,{plano:p,resultado:anterior,provas_d1_reconferidas:casos,limpeza_reconferida:g,diagnostico_local:diagnostico});
   const anteriorHash=hash(planoTexto);p=novoPlano();p.retomada_de_sha256=anteriorHash;const tmp=join(saidas,'novo-plano.json');salvar(tmp,p);renameSync(tmp,planoFile);planoTexto=ler(planoFile);
   if(existsSync(resultadoFile))renameSync(resultadoFile,join(saidas,'resultado-anterior.json'));
   retomada={anterior:'PRESERVADA_LIMPA_SEM_PROVAS_OU_NEGOCIO',diagnostico_local:diagnostico};informar('Tentativa anterior limpa e sem provas: preservada; preparando nova rodada automaticamente...');propriedade=uma(conferirPropriedade(p),'novos-ids');
  }else{if(!estadoLimpo(g)){informar('Conferindo apenas retirada da fixture incompleta...');aplicar(limpeza(p),'limpeza-retomada');}falhar('TENTATIVA_ANTERIOR_PRESERVADA_NAO_REPETIDA');}
 }
 if(Object.values(propriedade).some(v=>v!==0))falhar('IDS_PREEXISTENTES_SEM_CARGA_NAO_TOCAR');
 const inicial=global();salvar(join(saidas,'estado-anterior.json'),inicial);
 informar('Salvando backup e marcador privados antes da carga sintetica...');
 const tt=JSON.parse(wr(['d1','time-travel','info',...alvo,'--json'],'bookmark'));if(!/^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i.test(tt.bookmark??''))falhar('BOOKMARK_INVALIDO');salvar(join(saidas,'bookmark.json'),tt);
 const backup=join(saidas,'backup-antes.sql');wr(['d1','export',...alvo,'--remote','--skip-confirmation','--output',backup],'export');const b=ler(backup);if(!/CREATE TABLE\b/i.test(b)||!b.includes('sis_migracoes_registro'))falhar('BACKUP_INVALIDO');salvar(join(saidas,'backup-manifesto.json'),{bytes:Buffer.byteLength(b),sha256:hash(b)});
 await guard();const novo=global();if(novo.atribuicoes_externas!==inicial.atribuicoes_externas||novo.atribuicoes_externas_ativas!==inicial.atribuicoes_externas_ativas)falhar('ESTADO_EXTERNO_MUDOU');
 let tocou=false,erro=null,erroLimpeza=null,diagnosticoErro=null;const etapas=[];
 try{
  tocou=true;informar('Criando quatro identidades sinteticas sem login utilizavel, com auditoria...');aplicar(carregar(p),'carga');const own=uma(conferirPropriedade(p),'carga-conferida');if(own.carga!==1||own.pessoas!==4||own.identidades!==4||own.sessoes!==4||own.atribuicoes!==4)falhar('CARGA_NAO_CONFIRMADA');
  const {criarServico}=await import(pathToFileURL(join(codigo,'worker/banco/servico.mjs')).href),{identidadeDaSessao}=await import(pathToFileURL(join(codigo,'worker/banco/identidade.mjs')).href);
  let escritaPreviaPermitida=false;
  const db={prepare(sql){let vals=[];const st={bind(...v){vals=v;return st;},async all(){return {success:true,results:consulta(literalizar(sql,vals),'leitura-nucleo'),meta:{changes:0}};},_sql:()=>literalizar(sql,vals)};return st;},async batch(sts){if(!escritaPreviaPermitida||sts.length!==1)falhar('BATCH_PREVIO_NAO_PERMITIDO');const s=sts[0]._sql();if(!s.includes("'ACE.ACESSO.NEGAR'")||!s.includes(q(p.H22.execucao)))falhar('RECUSA_PREVIA_NAO_PERMITIDA');aplicar(s+';','h22-recusa-previa');return sts.map(()=>({success:true,results:[],meta:{changes:1}}));}};
  const servico=criarServico({env:{AMBIENTE:'homologacao',MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol',IMPRESSAO_CHAVE:randomBytes(32).toString('hex')},db});
  const pedido=k=>({identidade:identidadeDaSessao({conta:p[k].identidade,sessao:p[k].sessao,portal:'EQUIPE'}),execucao_id:p[k].execucao,dados:{id:p[k].alvo,nome:'Alvo ficticio que deve continuar ausente'}});
  const executarPlano=(plano,etapa)=>{if(!plano?.uw?.instrucoes||!['PES.PESSOA.SALVAR','ACE.ATRIBUICAO.REVOGAR'].includes(plano.uw.operacao))falhar('UNIDADE_ORIGINAL_INVALIDA');const ordinais=plano.uw.instrucoes.map(([s,v])=>{let nomes=[];const sql=s.replace(/\$([a-z_][a-z0-9_]*)/g,(_,n)=>{if(!nomes.includes(n))nomes.push(n);return '?'+(nomes.indexOf(n)+1);});return literalizar(sql,nomes.map(n=>v[n]));});aplicar(ordinais.join(';\n')+';\n',etapa);};
  informar('H22: conferindo a recusa da atribuicao ja vencida...');escritaPreviaPermitida=true;let h22;try{h22=await servico.preparar('PES.PESSOA.SALVAR',pedido('H22'));}finally{escritaPreviaPermitida=false;}if(h22.registrada===false&&falhaImportacao)falhar(falhaImportacao);if(h22.resposta!=='NEGADO'||h22.motivo!=='ATRIBUICAO_FORA_DA_VIGENCIA'||h22.antesDoBatch!==true||h22.registrada!==true)falhar('H22_DIVERGENTE');const prova22=uma(consultaFecho(p,'H22'),'h22-prova');if(prova22.negativa_correta!==1||prova22.negativa_previa!==1||prova22.alvos_criados!==0||prova22.alteracoes_negocio!==0)falhar('H22_EFEITO_NAO_CONFIRMADO');etapas.push({caso:'H22',preparacao:'RECUSADA_FORA_DA_VIGENCIA'});
  informar('H25: preparando operacao, revogando e reapresentando o plano original...');
  const h25=await servico.preparar('PES.PESSOA.SALVAR',pedido('H25'));if(!h25.plano)falhar('H25_PREPARACAO_NAO_APROVADA');aplicar(checkpoint(p,'H25',{hora_worker:h25.plano.horaDoWorker}),'h25-checkpoint');
  const rev=await servico.preparar('ACE.ATRIBUICAO.REVOGAR',{identidade:identidadeDaSessao({conta:p.admin.identidade,sessao:p.admin.sessao,portal:'EQUIPE'}),execucao_id:p.revogar,dados:{id:p.H25.atribuicao,versao:1,motivo:'Corrida sintetica H25 apos checagem original'}});if(!rev.plano)falhar('REVOGACAO_NAO_PREPARADA');executarPlano(rev.plano,'h25-revogar');
  const revogada=uma(`SELECT (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.revogar)} AND operacao_codigo='ACE.ATRIBUICAO.REVOGAR' AND resultado='SUCESSO' AND entidade_id=${q(p.H25.atribuicao)}) evento, (SELECT count(*) FROM ace_atribuicoes WHERE id=${q(p.H25.atribuicao)} AND revogada_em IS NOT NULL) atribuicao, (SELECT count(*) FROM ace_sessoes WHERE id=${q(p.H25.sessao)} AND encerrada_em IS NOT NULL AND motivo_encerramento='REVOGACAO') sessao`,'h25-revogacao-confirmada');if(revogada.evento!==1||revogada.atribuicao!==1||revogada.sessao!==1)falhar('REVOGACAO_NAO_CONFIRMADA');
  executarPlano(h25.plano,'h25-unidade-original');const prova25=uma(consultaFecho(p,'H25'),'h25-prova');if(prova25.negativa_correta!==1||prova25.negativa_no_batch!==1||prova25.alvos_criados!==0||prova25.alteracoes_negocio!==0||prova25.revogacao_entre_checkpoint_e_recusa!==1)falhar('H25_EFEITO_NAO_CONFIRMADO');etapas.push({caso:'H25',preparacao:'APROVADA_ANTES_DA_REVOGACAO',batch:'ORIGINAL_NO_D1'});
  informar('H26: armando prazo real de um minuto e preparando a operacao...');aplicar(armarPrazo(p),'h26-prazo');const h26=await servico.preparar('PES.PESSOA.SALVAR',pedido('H26'));if(!h26.plano)falhar('H26_PREPARACAO_NAO_APROVADA');aplicar(checkpoint(p,'H26',{hora_worker:h26.plano.horaDoWorker}),'h26-checkpoint');
  let espera=uma(`SELECT CAST(round((julianday(fim_em)-julianday('now'))*86400000) AS INTEGER) restante_ms FROM ace_atribuicoes WHERE id=${q(p.H26.atribuicao)}`,'h26-espera').restante_ms;if(!Number.isSafeInteger(espera)||espera<=0||espera>61000)falhar('H26_JANELA_PREVIA_NAO_CONFIRMADA');
  informar('H26: aguardando o prazo real; mantenha este PowerShell aberto...');let rodadas=0;while(espera>=0){if(++rodadas>5)falhar('ESPERA_D1_DIVERGENTE');await esperar(Math.min(30000,espera+1500));informar('H26: conferindo o relogio do D1...');espera=uma(`SELECT CAST(round((julianday(fim_em)-julianday('now'))*86400000) AS INTEGER) restante_ms FROM ace_atribuicoes WHERE id=${q(p.H26.atribuicao)}`,'h26-relogio').restante_ms;if(!Number.isSafeInteger(espera))falhar('RELOGIO_D1_INVALIDO');}
  executarPlano(h26.plano,'h26-unidade-original');const prova26=uma(consultaFecho(p,'H26'),'h26-prova');if(prova26.negativa_correta!==1||prova26.negativa_no_batch!==1||prova26.alvos_criados!==0||prova26.alteracoes_negocio!==0||prova26.decisao_apos_prazo!==1)falhar('H26_EFEITO_NAO_CONFIRMADO');etapas.push({caso:'H26',preparacao:'APROVADA_ANTES_DO_FIM',espera:'PRAZO_REAL_CONFERIDO_NO_D1',batch:'ORIGINAL_NO_D1'});
 }catch(e){erro=e.motivo??'NUCLEO_OU_ESTADO_NAO_CONFIRMADO';diagnosticoErro={fase,erro_tipo:['Error','TypeError','SyntaxError','RangeError'].includes(e.name)?e.name:'OUTRO',erro_codigo:['ERR_MODULE_NOT_FOUND','ERR_REQUIRE_ESM','ERR_UNKNOWN_FILE_EXTENSION','ENOENT','EACCES'].includes(e.code)?e.code:null};}
 finally{if(tocou){try{const own=uma(conferirPropriedade(p),'antes-limpeza');if(own.carga===1){informar('Retirando os perfis e encerrando somente a fixture sintetica...');aplicar(limpeza(p),'limpeza');}else if(Object.values(own).some(n=>n!==0))erroLimpeza='CARGA_NAO_CONFIRMADA';}catch(e){erroLimpeza=e.motivo??'LIMPEZA_NAO_CONFIRMADA';}}}
 await guard();const casos=fecho(),g=global(),preservados=g.atribuicoes_externas===inicial.atribuicoes_externas&&g.atribuicoes_externas_ativas===inicial.atribuicoes_externas_ativas;
 const ok=!erro&&['H22','H25','H26'].every(k=>avaliarCaso(k,casos[k]))&&estadoLimpo(g)&&preservados;
 const r={vigencia_p3:ok?'OK':'DIVERGENTE',revisao:SHA,banco:'gradip-homologacao',H22:avaliarCaso('H22',casos.H22)?'OK':'DIVERGENTE',H25:avaliarCaso('H25',casos.H25)?'OK':'DIVERGENTE',H26:avaliarCaso('H26',casos.H26)?'OK':'DIVERGENTE',alcance:'NUCLEO_ORIGINAL_NODE_SQL_ORIGINAL_D1_REMOTO; SEM_NOVO_HTTP_OAUTH_BROWSER',fixture:'QUATRO_IDENTIDADES_SINTETICAS_SEM_CREDENCIAL_UTILIZAVEL',etapas,provas_d1:casos,limpeza:{perfis_ativos:g.perfis_fixture_ativos,sessoes_abertas:g.sessoes_fixture_abertas,identidades_ativas:g.identidades_fixture_ativas,auditada:g.limpeza_auditada,confirmada_pelo_d1:estadoLimpo(g),...(erroLimpeza?{aviso_cli:erroLimpeza}:{})},perfis_externos_preservados:preservados,preservacao:{atribuicoes_externas:g.atribuicoes_externas,atribuicoes_externas_ativas:g.atribuicoes_externas_ativas},backup_e_marcador:'SALVOS_PRIVADAMENTE',catalogo:'5/5',migrations:14,violacoes_fk:0,novo_login_google:false,credenciais_reais_lidas:false,operacoes_google:0,...(erro?{motivo:erro,diagnostico:diagnosticoErro}:{}),...(retomada?{retomada_automatica:retomada}:{})};salvar(join(saidas,'resultado.json'),r);salvar(resultadoFile,r);return r;
 }finally{closeSync(trava);unlinkSync(join(preparo,'vigencia-p3.lock'));}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const [preparo,provaP2]=process.argv.slice(2);if(!preparo||!provaP2||process.argv.length!==4)falhar('ARGUMENTOS_INVALIDOS');const r=await executar({preparo,provaP2,informar:s=>console.log(s)});console.log(JSON.stringify(r));if(r.vigencia_p3!=='OK')process.exitCode=2;}catch(e){console.log(JSON.stringify({vigencia_p3:'INTERROMPIDO',motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',orientacao:'Preserve o preparo e envie somente este JSON; nao abra paineis nem gere outro plano.'}));process.exitCode=2;}}
