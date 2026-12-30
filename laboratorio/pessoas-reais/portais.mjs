// O que define os dois portais reais na Cloudflare, usado pelo comando de
// publicação (scripts/publicar.mjs) e pelo operador de cargas (operacao.mjs).
import {join} from 'node:path';
import {RAIZ} from '../trt-demo/construir.mjs';
import {MARCA_REAL} from './importacao.mjs';
import {CRON_FREQUENTE,CRON_DIARIO} from '../../worker/banco/rotinas.mjs';

export const BANCO='gradip-demo-congregacao-20261130';
export const WORKERS={ALUNO:'gradip-plataforma-beta',EQUIPE:'gradip-servidores-beta'};
export const URLS={ALUNO:'https://gradip-plataforma-beta.gradip-usp.workers.dev',EQUIPE:'https://gradip-servidores-beta.gradip-usp.workers.dev'};
// SEG-001: rotinas do banco só no Worker da equipe (os dois portais usam o mesmo banco).
export const CRONS={ALUNO:[],EQUIPE:[CRON_FREQUENTE,CRON_DIARIO]};
// Valores iguais em qualquer publicação. O que muda por instalação (login
// Google, conta do piloto, envio de e-mails) vem de fora, em 'vars'.
// Rodada 225 (decisão de 24/12/2026): os oito formulários do aluno saem do
// ensaio. Quem abre e fecha cada um é a equipe, em Formulários e períodos.
export const LIBERADOS=['TRT','HAB','EXC','TRP','COL','BUSP','MIX'];
export const VARS_FIXAS={...Object.fromEntries(LIBERADOS.map(m=>[m+'_LIBERADO','1'])),PAINEL_EQUIPE_URL:URLS.EQUIPE,PORTAL_ALUNO_URL:URLS.ALUNO,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',DOMINIOS_PERMITIDOS:'usp.br'};

export const configBase=({conta,id,vars})=>({account_id:conta,main:join(RAIZ,'laboratorio/trt-demo/worker.mjs'),compatibility_date:'2026-11-28',workers_dev:true,preview_urls:false,d1_databases:[{binding:'BANCO',database_name:BANCO,database_id:id}],assets:{binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:true},vars:{...vars,...VARS_FIXAS},triggers:{crons:[]}});

// Marca que o comando de publicação põe em cada versão: o commit do main.
export const marcaDoCommit=commit=>'gradip-'+commit.slice(0,12);
export const publicadoPeloComando=versao=>/^gradip-[0-9a-f]{12}$/.test(versao?.annotations?.['workers/tag']??'');

export const CONTEXTO_FORMULARIOS=['trancamento','habilitacoes','exclusao','trancamento_parcial','colacao','busp','intercambio'];
export async function conferirNoAr(p,buscar=fetch){
 const falhar=m=>{throw new Error(m);},limite=()=>AbortSignal.timeout(30000);
 const r=await buscar(URLS[p]+'/__demo/contexto',{signal:limite()}),c=await r.json();
 if(!r.ok||c.cadastro!=='PESSOAS_REAIS'||c.portal!==p)falhar('CONTEXTO_REAL_NAO_CONFIRMADO');
 if(CONTEXTO_FORMULARIOS.some(k=>c[k]!=='LIBERADO'))falhar('FORMULARIOS_AINDA_EM_ENSAIO');
 const sem=await buscar(URLS[p]+'/api/operacoes/PES.PESSOAS.LISTAR',{method:'POST',headers:{origin:URLS[p],'content-type':'application/json','x-gradip-requisicao':'1'},body:'{}',signal:limite()});
 if(![401,404].includes(sem.status))falhar('LEITURA_SEM_LOGIN_NAO_RECUSADA');
}
