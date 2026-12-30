// Local: duas capacidades sinteticas temporarias, nunca credenciais OAuth.
import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {novoPlano,validar,gerar,PNG_BASE64,SHA} from './fixture_retomada_p3.mjs';
export function preparar(preparo){
 preparo=realpathSync(resolve(preparo));for(let p=preparo;;p=dirname(p)){if(existsSync(join(p,'.git')))throw Error('PREPARO_DENTRO_DE_GIT');if(p===dirname(p))break;}
 const ler=n=>JSON.parse(readFileSync(join(preparo,n),'utf8'));
 const adm=ler('envio-gmail-plano.json'),fecho=ler('conferencia-formatos-gmail.json');
 if(fecho.conferencia_formatos_gmail_p3!=='OK'||fecho.revisao!==SHA||fecho.banco!=='gradip-homologacao'||fecho.somente_leitura!==true)throw Error('FECHO_FORMATOS_NAO_CONFIRMADO');
 const arq=join(preparo,'retomada-plano.json'),p=existsSync(arq)?validar(ler('retomada-plano.json')):novoPlano(adm.pessoa);
 if(p.pessoa!==adm.pessoa)throw Error('PESSOA_DIVERGENTE');
 const antigos=['envio-gmail-positivo-plano.json','envio-gmail-recusas-plano.json','envio-gmail-prazo-plano.json'].map(ler),lote=ler('envio-gmail-formatos-plano.json');
 if(antigos.some(a=>a.pessoa!==adm.pessoa)||lote.pessoa!==adm.pessoa)throw Error('PLANOS_ANTERIORES_DIVERGENTES');
 const ids=new Set(antigos.flatMap(a=>[a.documento,a.bilhete,a.execucao]).concat(lote.casos.flatMap(c=>[c.documento,c.bilhete,c.execucao])));
 if(p.casos.some(c=>[c.documento,c.bilhete,c.evento].some(id=>ids.has(id))))throw Error('IDS_REUTILIZADOS');
 const hash=createHash('sha256').update(gerar(p)).digest('hex');
 if(p.sql_sha256&&p.sql_sha256!==hash)throw Error('SQL_DO_PLANO_DIVERGENTE');p.sql_sha256=hash;
 if(!existsSync(arq))writeFileSync(arq,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});
 let code=readFileSync(new URL('./EnsaioRetomadaP3.js',import.meta.url),'utf8');
 for(const [k,v]of Object.entries({__PLANO_JSON__:JSON.stringify(p),__PNG_BASE64_JSON__:JSON.stringify(PNG_BASE64)})){if(code.split(k).length!==2)throw Error('MODELO_DIVERGENTE');code=code.replace(k,()=>v);}
 writeFileSync(join(preparo,'EnsaioRetomadaP3-pronto.js'),code,{mode:0o600});
 let drive=readFileSync(new URL('./ConferirRetomadaP3.js',import.meta.url),'utf8');
 const docs=p.casos.map(c=>({codigo:c.codigo,documento:c.documento,nome:c.nome}));
 if(drive.split('__DOCS_JSON__').length!==2)throw Error('MODELO_DRIVE_DIVERGENTE');
 drive=drive.replace('__DOCS_JSON__',()=>JSON.stringify(docs));writeFileSync(join(preparo,'ConferirRetomadaP3-pronto.js'),drive,{mode:0o600});
 return {preparo_retomada_p3:'OK',casos:2,arquivos_novos_esperados:1,bilhetes:'SINTETICOS_PRIVADOS_SO_ENTRAM_COM_A_CARGA_E_VENCEM_EM_10_MINUTOS',operacoes_remotas:0};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(preparar(process.argv[2])));}catch{console.log(JSON.stringify({preparo_retomada_p3:'INTERROMPIDO',motivo:'PREPARO_OU_PLANO_DIVERGENTE',orientacao:'Preserve planos e codigo privado; nao abra o envio publico.'}));process.exitCode=2;}
}
