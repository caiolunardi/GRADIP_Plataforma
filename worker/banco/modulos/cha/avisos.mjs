// Os e-mails a quem pediu (Chamados, etapa 2; arquitetura, 7.3 e 7.4).
// O e-mail só diz que há novidade e leva ao portal: nada do que a pessoa ou a
// equipe escreveu vai junto (AVI-R08, CHA-R16). Um aviso por fato (AVI-R07):
// a chave da tarefa é o fato, e a segunda gravação não cria outra mensagem.
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {avisoNoBanco,dataPorExtenso} from '../../avisos-portal.mjs';
import {mensagensDe,cancelarTarefas} from '../int.mjs';
import {emailUsp} from '../../pessoas-regras.mjs';
import {PREVISAO} from '../../ate-prazos.mjs';

const PEDIDO='/pedidos/{id}';
const base={portal:'ALUNO',titular:true,caminho:PEDIDO};
// RESPOSTA: o que o e-mail promete é ler no portal, e não o conteúdo.
export const AVISOS={
 RECIBO:{...base,assunto:'Recebemos o seu pedido {protocolo}',linhas:['O seu pedido foi recebido em {abertura}. Resposta até {data}.','Até lá, é só aguardar. Se faltou alguma informação ou arquivo, acrescente no próprio pedido, quantas vezes precisar.'],botao:'Abrir o meu pedido'},
 COM_A_EQUIPE:{...base,assunto:'O seu pedido {protocolo} já está com a equipe',linhas:['O seu pedido já está com uma pessoa do Serviço de Graduação. A data da resposta continua a mesma: até {data}.'],botao:'Abrir o meu pedido'},
 PERGUNTA:{...base,assunto:'Precisamos de você no pedido {protocolo}',linhas:['O Serviço de Graduação fez uma pergunta no seu pedido. O prazo fica parado até a sua resposta.'],botao:'Responder no portal'},
 RESPOSTA:{...base,assunto:'Há uma resposta no pedido {protocolo}',linhas:['O Serviço de Graduação respondeu ao seu pedido.'],botao:'Ler a resposta'},
 PREVISAO:{...base,assunto:'Nova data para o pedido {protocolo}',linhas:['O seu pedido vai precisar de mais tempo. A nova data é {data}. O motivo está no próprio pedido.'],botao:'Abrir o meu pedido'},
 TRANSFERIDO:{...base,assunto:'O seu pedido {protocolo} passou para outra pessoa da equipe',linhas:['Outra pessoa do Serviço de Graduação vai cuidar do seu pedido. A data da resposta continua a mesma: até {data}.'],botao:'Abrir o meu pedido'},
 CONCLUIDO:{...base,assunto:'O seu pedido {protocolo} foi concluído',linhas:['O Serviço de Graduação concluiu o seu pedido.','Se faltou algo, responda no próprio pedido até {reabrir} e ele volta a abrir.'],botao:'Ver o resultado'},
};
// Para onde vai (AVI-R06): o e-mail da conta que abriu no portal ou, no pedido
// registrado pela equipe, o e-mail USP do cadastro. Quem não tem cadastro não
// recebe aviso automático: a equipe fala com a pessoa por fora.
export const DESTINO=c=>`(CASE WHEN ${c}.identidade_id IS NOT NULL THEN (SELECT ia.email_login FROM ace_identidades AS ia WHERE ia.id=${c}.identidade_id) WHEN ${c}.solicitante_pessoa_id IS NOT NULL THEN ${emailUsp(c+'.solicitante_pessoa_id')} END)`;
const CICLO="FROM ate_ciclos AS k WHERE k.origem='CHA' AND k.origem_id=c.id AND k.numero=c.ciclo";
const DIA_BR=t=>`date(${t},'-3 hours')`;
export const TROCAS={protocolo:'c.protocolo',id:'c.id',abertura:dataPorExtenso(DIA_BR('c.recebido_em')),data:`(SELECT ${dataPorExtenso(`coalesce(${PREVISAO('k')},k.prazo_em)`)} ${CICLO})`,reabrir:`(SELECT ${dataPorExtenso('k.reabrir_ate')} ${CICLO})`};
// de: 'cha_chamados AS c WHERE ...'. chave: SQL que identifica o fato. Os
// parâmetros levam o nome do aviso; juntam-se aos da operação.
export function avisar(nome,{env,chave,de='cha_chamados AS c WHERE c.id=$entidade',condicao='1',disponivel=INSTANTE}){
 const parametro='aviso_'+nome.toLowerCase(),t=avisoNoBanco(parametro,AVISOS[nome],env,TROCAS);
 return {params:t.params,escritas:mensagensDe({modulo:'cha',finalidade:'CHA.'+nome,disponivel,
  de:`SELECT 'CHA.${nome}:'||${chave} AS chave,${DESTINO('c')} AS endereco,c.solicitante_pessoa_id AS pessoa_id,c.id AS chamado,c.ciclo AS ciclo,${t.colunas} FROM ${de} AND ${condicao}`,
  ligar:de=>`INSERT INTO cha_notificacoes(mensagem_id,chamado_id,finalidade,ciclo,criada_em) SELECT t.entidade_id,l.chamado,'${nome}',l.ciclo,${INSTANTE} FROM ${de} WHERE ${MARCA}`})};
}
// Os avisos ainda na fila que perderam o sentido: a pergunta e a conclusão
// valem mais do que "há uma resposta" (AVI-R07).
const NA_FILA=nomes=>`SELECT t.id FROM cha_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.chamado_id=$entidade AND n.finalidade IN (${nomes.map(n=>`'${n}'`).join(',')}) AND t.estado='PENDENTE'`;
export const cancelarAvisos=(...nomes)=>cancelarTarefas(NA_FILA(nomes),'AVISO_SUPERADO');
// Uma segunda resposta em menos de dez minutos não gera outro e-mail.
export const SEM_AVISO_RECENTE=nome=>`NOT EXISTS(SELECT 1 FROM cha_notificacoes AS nr JOIN int_mensagens AS mr ON mr.id=nr.mensagem_id WHERE nr.chamado_id=c.id AND nr.finalidade='${nome}' AND mr.estado NOT IN ('CANCELADA','FALHOU') AND nr.criada_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-10 minutes'))`;
