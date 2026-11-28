// Só leitura por padrão. A confirmação MANUAL exige os DOIS flags explícitos.
// Opera exclusivamente no D1 do piloto, após um login Google real do aluno.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {MARCA} from './worker.mjs';
import {IDS,conferirCadastro,hashCadastro,sqlConfirmacao} from './cadastro-google.mjs';
const a=process.argv.slice(2),valor=k=>a.includes(k)?a[a.indexOf(k)+1]:null;
const confirmar=a.includes('--confirmar-vinculo');
const dir=resolve(valor('--saida')??join(process.env.LOCALAPPDATA??'.','GRADIP','Congregacao-20261130','operacao-google-privada'));
try{
 if(confirmar&&!a.includes('--executar'))throw new Error('CONFIRMACAO_EXIGE_EXECUTAR');
 const arquivo=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
 const estado=arquivo(join(dir,'estado-privado.json')),c=conferirCadastro(arquivo(valor('--config-google')??join(dir,'config-google-privada.json')));
 const prova=arquivo(valor('--prova-p2')??join(process.env.LOCALAPPDATA??'.','GRADIP','P2-homologacao','prova.json'));
 if(estado.marca!==MARCA||estado.banco!=='gradip-demo-congregacao-20261130'||estado.conta!==prova.conta_esperada||estado.id===prova.id||!/^[-a-f0-9]{36}$/i.test(estado.id??'')||estado.cadastro_hash!==hashCadastro(c)||!Number.isInteger(estado.marco_google_seq))throw new Error('PROVA_PRIVADA_DIVERGENTE');
 const perfil=valor('--perfil')??estado.perfil??'default';
 if(!/^[a-zA-Z0-9_-]+$/.test(perfil))throw new Error('PERFIL_INVALIDO');
 const require=createRequire(join(resolve(valor('--ferramentas')??'.'),'package.json')),bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js');
 const cfg=join(dir,'conferencia-google.json');writeFileSync(cfg,JSON.stringify({name:'gradip-conferencia-google',account_id:estado.conta,compatibility_date:'2026-11-28',d1_databases:[{binding:'BANCO',database_name:estado.banco,database_id:estado.id}]}));
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:estado.conta,CLOUDFLARE_AUTH_PROFILE:perfil,CI:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_LOG_PATH:join(dir,'conferencia-google-privada.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k];
 const wr=args=>{const r=spawnSync(process.execPath,[bin,...args,'--config',cfg],{cwd:dir,env,input:'y\n',encoding:'utf8',timeout:120000});if(r.status!==0)throw new Error('WRANGLER_FALHOU_CONFERENCIA');const s=r.stdout.replace(/\x1b\[[0-9;]*m/g,'').trim();for(const i of [0,...Array.from(s.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(s.slice(i));}catch{}throw new Error('WRANGLER_JSON_INVALIDO');};
 if(!wr(['whoami','--json']).accounts?.some(x=>x.id===estado.conta))throw new Error('CONTA_DIVERGENTE');
 if(wr(['d1','list','--json']).filter(b=>b.name===estado.banco&&b.uuid===estado.id).length!==1)throw new Error('ALVO_DIVERGENTE');
 const ler=sql=>wr(['d1','execute','BANCO','--remote','--json','--command',sql]).flatMap(x=>x.results??[]);
 if(ler('SELECT marca FROM demo_congregacao WHERE id=1')[0]?.marca!==MARCA)throw new Error('MARCADOR_DIVERGENTE');
 if(ler('SELECT hash_config FROM demo_cadastros WHERE id=1')[0]?.hash_config!==hashCadastro(c))throw new Error('CADASTRO_DIVERGENTE');
 const q=s=>"'"+String(s).replaceAll("'","''")+"'";
 const contas=ler("SELECT i.id,i.vinculacao FROM ace_identidades AS i WHERE i.provedor='GOOGLE' AND i.email_login="+q(c.email)+" AND i.pessoa_id="+q(IDS.pessoa)+" AND i.bloqueada_em IS NULL AND EXISTS (SELECT 1 FROM aud_eventos AS e JOIN ace_sessoes AS s ON s.id=e.sessao_id WHERE e.ator_identidade_id=i.id AND e.operacao_codigo='ACE.SESSAO.INICIAR' AND e.resultado='SUCESSO' AND s.portal='ALUNO')");
 if(contas.length!==1)throw new Error('LOGIN_GOOGLE_REAL_DO_ALUNO_PENDENTE');
 if(confirmar){
  const carga=join(dir,'confirmacao-vinculo-privada.sql');writeFileSync(carga,sqlConfirmacao(c).join(';\n')+';\n',{mode:0o600});
  wr(['d1','execute','BANCO','--remote','--json','--file',carga]);
  if(ler('SELECT vinculacao FROM ace_identidades WHERE id='+q(contas[0].id))[0]?.vinculacao!=='MANUAL')throw new Error('VINCULO_NAO_CONFIRMADO');
  console.log(JSON.stringify({confirmacao_cadastro_piloto:'OK',somente_leitura:false,escopo:'UMA_CONTA_CONFIGURADA_NO_D1_DO_PILOTO',identidade:'CRIADA_PELO_LOGIN_GOOGLE',dados_pessoais:'OMITIDOS'}));
 }else{
  const id=q(contas[0].id),seq=estado.marco_google_seq;
  const evento=(codigo,extra='')=>"(SELECT count(*) FROM aud_eventos AS e LEFT JOIN ace_sessoes AS s ON s.id=e.sessao_id WHERE e.seq>"+seq+" AND e.ator_identidade_id="+id+" AND e.operacao_codigo="+q(codigo)+" AND e.resultado='SUCESSO' "+extra+")";
  const r=ler("SELECT "+evento('ACE.SESSAO.INICIAR',"AND s.portal='ALUNO'")+" AS logins_aluno,"+evento('ACE.SESSAO.INICIAR',"AND s.portal='EQUIPE'")+" AS logins_equipe,"+evento('TRT.PEDIDO.ENVIAR')+" AS envios,"+evento('TRT.PEDIDO.ABRIR')+" AS aberturas,"+evento('TRT.PEDIDO.CONCLUIR')+" AS conclusoes,(SELECT count(*) FROM sol_solicitacoes WHERE identidade_id="+id+" AND tipo_codigo='TRT' AND estado_codigo='CONCLUIDO') AS pedidos_concluidos,(SELECT count(*) FROM ace_sessoes WHERE identidade_id="+id+" AND encerrada_em IS NULL) AS sessoes_abertas")[0];
  const cad=ler("SELECT p.nome,p.numero_usp,a.ingresso_ano FROM pes_pessoas AS p JOIN pes_vinculos AS v ON v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE p.id="+q(IDS.pessoa))[0];
  const confere=cad?.nome===c.nome&&cad?.numero_usp===c.numero_usp&&cad?.ingresso_ano===c.ingresso_ano;
  const fk=ler('PRAGMA foreign_key_check').length;
  const ok=['logins_aluno','logins_equipe','envios','aberturas','conclusoes','pedidos_concluidos'].every(k=>r[k]>=1)&&confere&&fk===0&&r.sessoes_abertas===0&&contas[0].vinculacao==='MANUAL';
  const resumo={conferencia_piloto_google:ok?'OK':'PENDENTE',somente_leitura:true,provas_d1:r,cadastro_para_preenchimento_confere:confere,violacoes_fk:fk,dados_pessoais:'OMITIDOS',google_token_lido:false,prova_visual_preenchimento:'CONFERIR_COM_ENSAIO_NO_NAVEGADOR'};
  writeFileSync(join(dir,'CONFERENCIA_GOOGLE_SANITIZADA.json'),JSON.stringify(resumo,null,2));console.log(JSON.stringify(resumo));if(!ok)process.exitCode=2;
 }
}catch(e){console.log(JSON.stringify({conferencia_piloto_google:'INTERROMPIDA',somente_leitura:!confirmar,motivo:/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL'}));process.exitCode=2;}
