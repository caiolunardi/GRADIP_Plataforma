// Calendário do Serviço de Graduação. A entrada é uma hora civil de Brasília;
// a persistência é UTC. Não depende do fuso configurado no computador.
export const FORMULARIOS = [
 {id:'trancamento-total',nome:'Trancamento total de matrícula',modulo:'trt',configuravel:true},
 {id:'trancamento-parcial',nome:'Trancamento parcial',modulo:'trp',configuravel:true},
 {id:'exclusao-form',nome:'Exclusão de disciplinas',modulo:'exc',configuravel:true},
 {id:'abertura-form',nome:'Abertura de habilitação',modulo:'hab',configuravel:true},
 {id:'colacao-form',nome:'Colação de grau',modulo:'col',configuravel:true},
 {id:'busp-form',nome:'2ª via do BUSP',modulo:'busp',configuravel:true},
 {id:'intercambio-inclusao',nome:'Matrícula dos Intercambistas - Inclusão',modulo:'mix',servico:'MIX_INC',configuravel:true},
 {id:'intercambio-exclusao',nome:'Matrícula dos Intercambistas - Exclusão',modulo:'mix',servico:'MIX_EXC',configuravel:true},
];
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function partes(ms){const p=Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return [p.year,p.month,p.day,p.hour,p.minute].map(Number);}
const utc=p=>Date.UTC(p[0],p[1]-1,p[2],p[3],p[4]);
export function instanteParaLocal(valor){if(!valor)return '';const p=partes(Date.parse(valor));return `${String(p[0]).padStart(4,'0')}-${String(p[1]).padStart(2,'0')}-${String(p[2]).padStart(2,'0')}T${String(p[3]).padStart(2,'0')}:${String(p[4]).padStart(2,'0')}`;}
export function horaBrasilia(valor){
 if(typeof valor!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor))throw new Error('DATA_HORA_INVALIDA');
 const p=valor.split(/[-T:]/).map(Number),base=utc(p),d=new Date(base);
 if(p[0]<1900||p[0]>2200||d.getUTCFullYear()!==p[0]||d.getUTCMonth()+1!==p[1]||d.getUTCDate()!==p[2]||p[3]>23||p[4]>59)throw new Error('DATA_HORA_INVALIDA');
 let ms=base;for(let n=0;n<4;n++){const delta=base-utc(partes(ms));if(!delta)break;ms+=delta;}
 if(utc(partes(ms))!==base)throw new Error('DATA_HORA_INVALIDA');
 if(utc(partes(ms-3600000))===base||utc(partes(ms+3600000))===base)throw new Error('HORARIO_AMBIGUO');
 return ms;
}
export function normalizarJanela(j){const abre=horaBrasilia(j.abertura),fim=horaBrasilia(j.encerramento);if(abre>=fim)throw new Error('PERIODO_INVALIDO');return {abre_em:new Date(abre).toISOString(),fecha_em:new Date(fim+59999).toISOString()};}
export const rotulosPeriodo={ABERTO:'Aberto',ENSAIO_RESTRITO:'Ensaio restrito',PROGRAMADO:'Abertura programada',ENCERRADO:'Encerrado',SEM_PERIODO:'Sem período programado',SEM_CONFIGURACAO:'Sem configuração de recebimento',DESATIVADO:'Desativado',EM_PREPARACAO:'Em preparação'};
// Período como o aluno lê (24/12/2026): dd/mm/aaaa; a hora só aparece quando a
// janela não abre à meia-noite ou não fecha no fim do dia.
function dataAluno(valor,diaInteiro){
 const [d,h]=instanteParaLocal(valor).split('T'),[a,m,dia]=d.split('-'),[hh,mm]=h.split(':');
 return `${dia}/${m}/${a}${h===diaInteiro?'':`, às ${Number(hh)}h${mm==='00'?'':mm}`}`;
}
export const aberturaAluno=v=>dataAluno(v,'00:00');
export const encerramentoAluno=v=>dataAluno(v,'23:59');
export const formularioAberto=estado=>['ABERTO','ENSAIO_RESTRITO'].includes(estado);
export function periodoAluno(f){
 if(f.estado==='ENSAIO_RESTRITO')return 'Envio de apresentação reservado à administração';
 if(f.estado==='ABERTO')return f.encerra_em?'Recebe até '+encerramentoAluno(f.encerra_em):'Recebe pedidos o ano todo';
 if(f.estado==='PROGRAMADO'&&f.proxima_abertura)return f.proximo_encerramento?`Disponível de ${aberturaAluno(f.proxima_abertura)} a ${encerramentoAluno(f.proximo_encerramento)}`:'Disponível a partir de '+aberturaAluno(f.proxima_abertura);
 if(f.estado==='ENCERRADO')return 'Período encerrado. O próximo ainda não foi divulgado';
 return 'Período ainda não divulgado';
}
// Intercambistas: uma linha por modalidade, em português e em inglês.
const dataIngles=v=>new Date(v).toLocaleDateString('en-GB',{timeZone:'America/Sao_Paulo',day:'numeric',month:'short',year:'numeric'});
export function periodoIntercambio(f){
 if(f.estado==='ENSAIO_RESTRITO')return ['reservada à administração','restricted'];
 if(f.estado==='ABERTO')return f.encerra_em?['aberta até '+encerramentoAluno(f.encerra_em),'open until '+dataIngles(f.encerra_em)]:['aberta o ano todo','open all year'];
 if(f.estado==='PROGRAMADO'&&f.proxima_abertura&&f.proximo_encerramento)return [`disponível de ${aberturaAluno(f.proxima_abertura)} a ${encerramentoAluno(f.proximo_encerramento)}`,`available ${dataIngles(f.proxima_abertura)} to ${dataIngles(f.proximo_encerramento)}`];
 return ['período ainda não divulgado','dates not announced yet'];
}
