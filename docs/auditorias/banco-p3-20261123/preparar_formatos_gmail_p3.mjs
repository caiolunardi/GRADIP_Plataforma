// Preparo privado local. Nao chama Cloudflare/Google e nao emite bilhetes.
import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {MANIFESTO,FIXTURES_JS,GUARDA_JS,validarPlano,SHA,F} from './formatos_p3.mjs';
const ler=p=>JSON.parse(readFileSync(p,'utf8'));
export function preparar(preparo,urlDigitada){
 preparo=realpathSync(resolve(preparo));for(let p=preparo;;p=dirname(p)){if(existsSync(join(p,'.git')))throw Error('PREPARO_DENTRO_DE_GIT');if(p===dirname(p))break;}
 const adm=ler(join(preparo,'envio-gmail-plano.json')),positivo=ler(join(preparo,'envio-gmail-positivo-plano.json'));
 const fecho=ler(join(preparo,'conferencia-prazo-gmail.json'));
 if(fecho.conferencia_prazo_gmail_p3!=='OK'||fecho.banco!=='gradip-homologacao'||fecho.revisao!==SHA||fecho.somente_leitura!==true)throw Error('FECHO_H54_NAO_CONFIRMADO');
 const anteriores=['envio-gmail-positivo-plano.json','envio-gmail-recusas-plano.json','envio-gmail-prazo-plano.json'].map(n=>ler(join(preparo,n)));
 if(anteriores.some(p=>p.email!==adm.email||p.pessoa!==adm.pessoa))throw Error('ADMISSAO_OU_PLANOS_DIVERGENTES');
 const conf=JSON.parse(readFileSync(join(preparo,'wrangler.homologacao.jsonc'),'utf8').replace(/^\s*\/\/.*$/gm,''));
 if(conf.env?.homologacao?.name!=='gradip-banco-homologacao'||(conf.env.homologacao.vars?.AMBIENTE&&conf.env.homologacao.vars.AMBIENTE!=='homologacao'))throw Error('CONFIG_HOMOLOGACAO_DIVERGENTE');
 const path=join(preparo,'envio-gmail-formatos-plano.json');let plano;
 if(existsSync(path))plano=ler(path);
 else{plano={email:adm.email,pessoa:adm.pessoa,admissao:adm.admissao,casos:MANIFESTO.map(c=>({caso:c.caso,tamanho_bytes:c.tamanho_bytes,sha256:c.sha256,documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()}))};validarPlano(plano);writeFileSync(path,JSON.stringify(plano,null,2)+'\n',{flag:'wx',mode:0o600});}
 validarPlano(plano);if(plano.email!==adm.email||plano.pessoa!==adm.pessoa||plano.admissao!==adm.admissao)throw Error('PLANO_DIVERGE_DA_ADMISSAO');
 const idsAntigos=new Set(anteriores.flatMap(p=>[p.documento,p.bilhete,p.execucao]));
 if(plano.casos.some(c=>['documento','bilhete','execucao'].some(k=>idsAntigos.has(c[k]))))throw Error('IDS_REUTILIZADOS');
 const cliente=ler(join(preparo,'segredos-worker.json')).GOOGLE_CLIENTES;
 if(typeof cliente!=='string'||!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(cliente))throw Error('CLIENTE_PUBLICO_INVALIDO');
 let webapp=urlDigitada;
 if(!webapp){const anterior=readFileSync(join(preparo,'webapp-desligado-console-pronto.js'),'utf8');const m=anterior.match(/const WEBAPP=("[^"\r\n]+");/);if(m)webapp=JSON.parse(m[1]);}
 if(typeof webapp!=='string'||!/^https:\/\/script\.google\.com\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]{20,}\/exec$/.test(webapp))throw Error('WEBAPP_PRIVADO_INVALIDO');
 let browser=readFileSync(new URL('./formatos_gmail_console_p3.js',import.meta.url),'utf8');
 for(const [k,v] of Object.entries({__CLIENTE_JSON__:JSON.stringify(cliente),__WEBAPP_JSON__:JSON.stringify(webapp),__PLANO_JSON__:JSON.stringify(plano),__FIXTURES_JS__:FIXTURES_JS,__GUARDA_ORIGINAL_JS__:GUARDA_JS})){if(browser.split(k).length!==2)throw Error('MODELO_DIVERGENTE');browser=browser.replace(k,()=>v);}
 writeFileSync(join(preparo,'formatos-gmail-console-pronto.js'),browser,{mode:0o600});
 const docs=plano.casos.map((c,i)=>({...MANIFESTO[i],documento:c.documento,nome:F.nome(MANIFESTO[i],c.documento)}));
 docs.push({caso:'POSITIVO_ANTERIOR',formato:'PDF',aceito:true,documento:positivo.documento,nome:'GRADIP - Ensaio Gmail P3 - '+positivo.documento.slice(0,8)+'.pdf',tamanho_bytes:709,sha256:'068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118'});
 let drive=readFileSync(new URL('./ConferirFormatosGmailP3.js',import.meta.url),'utf8');
 if(drive.split('__DOCUMENTOS_JSON__').length!==2)throw Error('MODELO_DRIVE_DIVERGENTE');
 drive=drive.replace('__DOCUMENTOS_JSON__',()=>JSON.stringify(docs));writeFileSync(join(preparo,'ConferirFormatosGmailP3-pronto.js'),drive,{mode:0o600});
 return {preparo_formatos_p3:'OK',casos:7,arquivos_novos_esperados:5,plano:'PRESERVADO_FORA_DO_GIT',operacoes_remotas:0};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(preparar(process.argv[2],process.argv[3])));}catch{console.log(JSON.stringify({preparo_formatos_p3:'INTERROMPIDO',motivo:'PREPARO_PLANO_OU_CONFIGURACAO_DIVERGENTE',orientacao:'Preserve os planos. Nao reemita bilhetes nem altere o banco.'}));process.exitCode=2;}
}
