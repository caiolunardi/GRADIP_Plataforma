// Concordância e composição dos campos do modelo: mesmas regras do
// calcularCamposDocumento_ do gerenciador legado, sem inferir M/F.
import {dataISO} from './datas.mjs';
const juntar=a=>a.length<2?(a[0]??''):a.slice(0,-1).join(', ')+' e '+a.at(-1);
export function camposDocumento(p,habs,data,signatario=null){
 if(!['M','F'].includes(p.genero_gramatical))throw new Error('GENERO_NAO_INFORMADO');
 if(!dataISO(data))throw new Error('DATA_COLACAO_NAO_CONFIGURADA');
 const fem=p.genero_gramatical==='F',graus={
  '0100':fem?'Bacharela em Psicologia':'Bacharel em Psicologia',
  '0000':fem?'Psicóloga':'Psicólogo',
  '0200':fem?'Licenciada em Psicologia':'Licenciado em Psicologia',
 };
 const concluidas=habs.filter(h=>h.situacao_declarada==='CONCLUIDA'&&h.ativa!==0).sort((a,b)=>['0100','0000','0200'].indexOf(a.codigo_jupiter)-['0100','0000','0200'].indexOf(b.codigo_jupiter));
 if(!concluidas.length)throw new Error('HABILITACAO_OBRIGATORIA');
 if(concluidas.some(h=>!graus[h.codigo_jupiter]||!Number.isInteger(h.ano_conclusao)||h.ano_conclusao<1950||h.ano_conclusao>2200))throw new Error('ANO_CONCLUSAO_INVALIDO');
 const anos=new Set(concluidas.map(h=>h.ano_conclusao));
 const campos={NOME:p.nome,RG:p.rg_numero,GRAUS:anos.size===1?juntar(concluidas.map(h=>graus[h.codigo_jupiter]))+' no ano letivo de '+concluidas[0].ano_conclusao:juntar(concluidas.map(h=>graus[h.codigo_jupiter]+' no ano de '+h.ano_conclusao)),CONCORDANCIA:concluidas.length>1?'os graus':'o grau',DATA_POR_EXTENSO:new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(data+'T12:00:00Z'))};
 if(signatario){
  if(!signatario.nome||!['M','F'].includes(signatario.genero_gramatical))throw new Error('SIGNATARIO_INCOMPLETO');
  const f=signatario.genero_gramatical==='F';Object.assign(campos,{SECRETARIO_NOME:signatario.nome,SECRETARIO_PREZADO:f?'Prezada':'Prezado',SECRETARIO_CARGO:f?'Secretária Geral':'Secretário Geral',SECRETARIO_TRATAMENTO:f?'Exmª. Srª.':'Exmº. Sr.',SECRETARIO_PROF_DR:f?'Prof.ª Dr.ª':'Prof. Dr.'});
 }
 return campos;
}
