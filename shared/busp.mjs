// Regras da 2ª via do BUSP compartilhadas pelo Worker e pela interface.
// Taxa, local, horário, prazo e dica da catraca vêm de busp_configuracao.
// O valor inicial da taxa é dado da migration, não uma constante da tela.
export const CASOS={
 DEFEITO:'Defeito no cartão',
 ROUBO_FURTO:'Roubo/Furto',
 PERDA_EXTRAVIO:'Perda/Extravio',
};
export const ESTADOS={
 PENDENTE_ANALISE:'Pendente de Análise',
 AGUARDANDO_FINANCEIRO:'Aguardando Serviço Técnico de Apoio Financeiro',
 PENDENTE_EMISSAO:'Pendente de Emissão',
 EMITIDO:'Emitido',
 CANCELADO:'Cancelado',
};
export const LISTAS_GRADUACAO=[
 ['PENDENTE_ANALISE','Pendente de análise'],
 ['AGUARDANDO_FINANCEIRO','Aguardando financeiro'],
 ['PENDENTE_EMISSAO','Pendente de emissão'],
 ['AGUARDANDO_AVISO','Aguardando aviso'],
 ['AVISADOS','Avisados'],
 ['CANCELADO','Cancelados'],
];
export const LIMITE_OBS=1000;
export const LIMITE_MOTIVO=1000;
const DIGITOS=/^\d{11}$/;
export function digitosCpf(valor){return String(valor??'').replace(/\D/g,'');}
export function cpfValido(valor){
 const d=digitosCpf(valor);
 if(!DIGITOS.test(d)||/^(\d)\1{10}$/.test(d))return false;
 const n=[...d].map(Number);
 const dv=len=>{let s=0;for(let i=0;i<len;i++)s+=n[i]*(len+1-i);const r=(s*10)%11;return r===10?0:r;};
 return dv(9)===n[9]&&dv(10)===n[10];
}
export function formatarCpf(valor){const d=digitosCpf(valor);return `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6,9)}-${d.slice(9)}`;}
export function protocoloCurto(id){return typeof id==='string'?id.replace(/-/g,'').slice(0,8).toLowerCase():'';}
export function saudacaoBrasilia(iso){
 const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).format(new Date(iso)));
 if(!Number.isInteger(h))return 'Olá';
 return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
}
export function primeiroNome(nome){const t=String(nome??'').trim();const i=t.indexOf(' ');return i>0?t.slice(0,i):t||'aluno';}
export function textoSeguro(valor,max){
 if(valor==null||valor==='')return '';
 if(typeof valor!=='string'||valor.length>max||/[\u0000-\u001f\u007f]/.test(valor))return null;
 if(/^[=+\-@]/.test(valor.trim()))return null;
 return valor.trim();
}
export function telefoneValido(valor){
 if(valor==null||valor==='')return '';
 if(typeof valor!=='string'||valor.length>20||!/^[0-9+().\-\s]{8,20}$/.test(valor))return null;
 return (valor.match(/\d/g)??[]).length>=8?valor.trim():null;
}
