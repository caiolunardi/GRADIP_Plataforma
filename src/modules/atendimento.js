// Atendimento online (24/12/2026): a página do painel antigo
// (sistemas/painel-solicitacoes/src/PainelAtendimento.html), com o balcão e o
// e-mail ao lado. Só apresentação: não envia nem consulta nada.
import {qrWhatsApp} from './atendimento-qr.js';

export const ATENDIMENTO={
 whatsapp:'551130914177',telefone:'(11) 3091-4177',email:'gradip@usp.br',
 // Dias (0 = domingo) e horário do WhatsApp, na hora de São Paulo. Feriados e
 // recessos não entram na conta; por isso o texto do horário fala deles.
 dias:[1,2,3,4,5],inicio:9*60,fim:17*60,
 mensagem:'Olá! Sou aluno(a) de graduação do IPUSP.\nNome completo:\nNº USP:\nAssunto:',
};
const DIA={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
export function noHorario(agora=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(agora).map(x=>[x.type,x.value]));
 const minutos=Number(p.hour)*60+Number(p.minute);
 return ATENDIMENTO.dias.includes(DIA[p.weekday])&&minutos>=ATENDIMENTO.inicio&&minutos<ATENDIMENTO.fim;
}
export const linkWhatsApp=()=>'https://wa.me/'+ATENDIMENTO.whatsapp+'?text='+encodeURIComponent(ATENDIMENTO.mensagem);

export function renderAtendimento(agora=new Date()){
 const dentro=noHorario(agora);
 return `<div class="atendimento-pagina">
<section class="panel atendimento-whatsapp" aria-labelledby="atendimento-whatsapp"><div class="atendimento-conversa"><h2 id="atendimento-whatsapp">WhatsApp</h2><p>Para evitar filas e deslocamentos, o Serviço de Graduação também atende pelo WhatsApp institucional, no número <strong>${ATENDIMENTO.telefone}</strong>.</p><p><strong>Horário:</strong> de segunda a sexta-feira, das 9h às 17h, exceto feriados e recessos da USP.</p><p class="atendimento-horario atendimento-horario--${dentro?'dentro':'fora'}" data-atendimento-horario>${dentro?'Agora é horário de atendimento.':'Agora está fora do horário. Você pode mandar a mensagem mesmo assim: a equipe responde quando o atendimento voltar.'}</p><p class="atendimento-botao"><a class="btn btn-primary" href="${linkWhatsApp()}" target="_blank" rel="noopener noreferrer">Abrir conversa no WhatsApp<span class="visually-hidden"> (abre em outra aba)</span></a></p><p class="atendimento-nota">A conversa abre com um modelo para você completar com seu nome, número USP e assunto.</p></div><figure class="atendimento-qr">${qrWhatsApp}<figcaption>Está no computador? Aponte a câmera do celular para o código e a conversa abre no WhatsApp.</figcaption></figure></section>
<div class="atendimento-colunas">
<section class="panel" aria-labelledby="atendimento-balcao"><h2 id="atendimento-balcao">Balcão</h2><p><strong>Horário:</strong> de segunda a sexta-feira, das 14h às 18h, exceto feriados e recessos da USP.</p><p>Av. Prof. Mello Moraes, 1721, Bloco G, 1º andar, sala 14, Cidade Universitária, São Paulo.</p></section>
<section class="panel" aria-labelledby="atendimento-email"><h2 id="atendimento-email">E-mail</h2><p>Escreva para <a href="mailto:${ATENDIMENTO.email}">${ATENDIMENTO.email}</a> para pedir:</p><ul><li>cancelamento de matrícula;</li><li>encerramento de habilitação;</li><li>documentos que não estão disponíveis no Júpiter.</li></ul><p>Informe seu nome completo, número USP e o que você precisa.</p></section>
<section class="panel" aria-labelledby="atendimento-como"><h2 id="atendimento-como">Como funciona o WhatsApp</h2><ul><li>As mensagens entram em uma fila e são respondidas por ordem de chegada, por um servidor da equipe.</li><li>Mande tudo na primeira mensagem: nome completo, número USP e o assunto, de forma resumida.</li><li>Depois de enviar, aguarde o retorno. Mandar a mesma mensagem de novo não adianta o atendimento.</li></ul></section>
<section class="panel" aria-labelledby="atendimento-importante"><h2 id="atendimento-importante">Importante</h2><ul><li>Trancamento, exclusão de disciplinas, colação de grau e os outros pedidos com formulário são feitos em <a href="#/aluno/pedidos">Pedidos</a>. O WhatsApp é para dúvidas e orientações.</li><li>O atendimento é só por mensagem, não por chamada.</li><li>Nunca envie sua senha. Envie documentos ou fotos apenas quando um servidor pedir.</li></ul></section>
</div></div>`;
}
