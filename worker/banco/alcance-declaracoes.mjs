// Inventário do alcance (Chamados, etapa 1A; ARQ 13.3 e AT-12): toda operação
// do catálogo diz aqui, pelo próprio código, se toca pedido e como achar o
// pedido. Não há padrão nem regra por prefixo: operação nova sem declaração,
// ou declaração de operação que não existe mais, derruba o teste
// tests/banco/alcance_inventario.test.mjs.
//
// Tipos:
//  PEDIDO        abre ou muda um pedido, processo ou anexo dele; localizar diz
//                que objeto é e em que campo da entrada vem o id;
//  CONJUNTO      lista, total ou relatório de vários pedidos; relatorio:true é
//                da chefia, as listas passam a mostrar só a própria fila;
//  CONFIGURACAO  configura o serviço, sem abrir pedido: da chefia do setor;
//  MESTRE        exclusiva do mestre, mas alcança pedido;
//  FILAS         operação das filas da 1B, com o alcance em modulos/ate/filas.mjs;
//  CARGO         operação da própria 1A, com a autoridade em modulos/ate.mjs;
//  TITULAR       do próprio solicitante, com a conferência dele no portal;
//  SISTEMA       adaptador ou rotina, sem pessoa;
//  DISPENSA      não toca pedido; o porquê vai junto.
// servicos: os serviços de ate_servicos de que a operação depende. Mais de um
// (MIX_INC e MIX_EXC, ou DIP e COL) quer dizer que o alcance é medido em cada um.
const mapa=new Map();
const declarar=(codigos,d)=>{for(const c of codigos){if(mapa.has(c))throw new Error('alcance declarado duas vezes: '+c);mapa.set(c,Object.freeze({...d}));}};
const SOLICITACAO={objeto:'SOLICITACAO',campo:'id'};
const PROCESSO={objeto:'PROCESSO',campo:'id'};
const pedido=(servicos,codigos,localizar=SOLICITACAO,extra={})=>declarar(codigos,{tipo:'PEDIDO',servicos,localizar,...extra});
const lista=(servicos,codigos,extra={})=>declarar(codigos,{tipo:'CONJUNTO',servicos,...extra});
const relatorio=(servicos,codigos)=>declarar(codigos,{tipo:'CONJUNTO',servicos,relatorio:true});
const configuracao=(servicos,codigos)=>declarar(codigos,{tipo:'CONFIGURACAO',servicos});
const titular=(codigos,porque)=>declarar(codigos,{tipo:'TITULAR',porque});
const sistema=(codigos,porque)=>declarar(codigos,{tipo:'SISTEMA',porque});
const dispensa=(porque,codigos)=>declarar(codigos,{tipo:'DISPENSA',porque});

// ---- Formulários ----
pedido(['TRT'],['TRT.PEDIDO.ABRIR','TRT.ALUNO.AVISAR','TRT.PEDIDO.INDEFERIR','TRT.PEDIDO.CONCLUIR','TRT.PEDIDO.REABRIR']);
lista(['TRT'],['TRT.PEDIDOS.LISTAR']);relatorio(['TRT'],['TRT.RELATORIO.GERAR']);
pedido(['TRP'],['TRP.PEDIDO.ABRIR','TRP.NOTA.ACRESCENTAR','TRP.ALUNO.AVISAR','TRP.ITEM.DECIDIR','TRP.ITEM.REABRIR']);
lista(['TRP'],['TRP.PEDIDOS.LISTAR']);relatorio(['TRP'],['TRP.RELATORIO.GERAR']);
pedido(['EXC'],['EXC.PEDIDO.ABRIR','EXC.NOTA.ACRESCENTAR','EXC.ALUNO.AVISAR','EXC.ITEM.DECIDIR','EXC.ITEM.REABRIR']);
lista(['EXC'],['EXC.PEDIDOS.LISTAR']);relatorio(['EXC'],['EXC.RELATORIO.GERAR']);
pedido(['HAB'],['HAB.PEDIDO.ABRIR','HAB.NOTA.ACRESCENTAR','HAB.ALUNO.AVISAR','HAB.PEDIDO.INDEFERIR','HAB.PEDIDO.CONCLUIR','HAB.PEDIDO.REABRIR']);
lista(['HAB'],['HAB.PEDIDOS.LISTAR']);relatorio(['HAB'],['HAB.RELATORIO.GERAR']);
// Intercambistas: inclusão e exclusão são serviços separados (ARQ 13.3). No pedido
// aberto vale o da modalidade dele; na lista, que junta os dois, cada um.
pedido(['MIX_INC','MIX_EXC'],['MIX.PEDIDO.ABRIR','MIX.DECISOES.SALVAR'],SOLICITACAO,{servicoPelaModalidade:true});
lista(['MIX_INC','MIX_EXC'],['MIX.PEDIDOS.LISTAR']);
// 2ª via do BUSP: a Graduação e a etapa financeira são serviços e lados
// diferentes. O painel da Graduação confere o menu gerenciador-busp no código
// (a tabela 13.3 o cita junto do Financeiro).
pedido(['BUSP'],['BUSP.PEDIDO.ABRIR','BUSP.PEDIDO.EMITIR','BUSP.PEDIDO.CANCELAR','BUSP.PEDIDO.AVISAR','BUSP.DOCUMENTO.ABRIR']);
lista(['BUSP'],['BUSP.PEDIDOS.LISTAR','BUSP.PAINEL.RESUMO']);
configuracao(['BUSP'],['BUSP.CONFIGURACAO.CONSULTAR','BUSP.CONFIGURACAO.SALVAR']);
pedido(['BUSP.FINANCEIRO'],['BUSP.FINANCEIRO.ABRIR','BUSP.FINANCEIRO.CONFIRMAR','BUSP.FINANCEIRO.DOCUMENTO_ABRIR']);
lista(['BUSP.FINANCEIRO'],['BUSP.FINANCEIRO.LISTAR']);
// ---- Colação e diplomas ----
// A versão é aberta pelo número do pedido e o da versão: o pedido é o objeto.
pedido(['COL'],['COL.DOCUMENTO.ABRIR','COL.VERSAO.ABRIR']);
// A ficha oferece os processos da mesma pessoa para vincular (AUD-10).
pedido(['COL'],['COL.PEDIDO.ABRIR'],SOLICITACAO,{oferece:['DIP']});
lista(['COL'],['COL.PEDIDOS.LISTAR']);
configuracao(['COL'],['COL.CONFIGURACAO.CONSULTAR','COL.CONFIGURACAO.SALVAR']);
pedido(['DIP'],['DIP.PROCESSO.ABRIR','DIP.PROCESSO.SALVAR','DIP.ETAPA.SALVAR','DIP.HABILITACAO.SALVAR','DIP.PROCESSO.CANCELAR','DIP.NOTA.ACRESCENTAR','DIP.HISTORICO.ANALISAR','DIP.HISTORICO.CONFIRMAR','DIP.DOCUMENTO.ABRIR','DIP.DOCUMENTO.RETOMAR','DIP.DOCUMENTO.ENVIAR','DIP.DOCUMENTO.DESVINCULAR','DIP.DOCUMENTO.GERAR','DIP.ALUNO.AVISAR'],PROCESSO);
// O processo criado na mão nasce sem dono; na 1B fica com quem criou (N-04).
pedido(['DIP'],['DIP.PROCESSO.ADICIONAR'],PROCESSO,{cria:'DIP'});
// Junta um processo a um pedido de colação: exige o alcance dos dois (AUD-10).
pedido(['DIP','COL'],['DIP.PEDIDO.VINCULAR'],PROCESSO,{outroPedido:{servico:'COL',objeto:'SOLICITACAO',campo:'solicitacao_id'}});
// Parte do pedido de colação e cria o processo.
pedido(['COL','DIP'],['DIP.ENCAMINHAMENTO.EXECUTAR'],SOLICITACAO,{cria:'DIP'});
// A lista e o resumo contam também os pedidos de colação (colacoesSql).
lista(['DIP','COL'],['DIP.PROCESSOS.LISTAR','DIP.RESUMO.CONSULTAR']);
relatorio(['DIP'],['DIP.RELATORIO.GERAR']);
configuracao(['DIP'],['DIP.CONFIGURACAO.CONSULTAR','DIP.CONFIGURACAO.SALVAR','DIP.SIGNATARIO.SALVAR']);
// ---- Identificação de quem pediu ----
pedido(['SOL.IDENTIFICACAO'],['SOL.IDENTIFICACAO.ANEXO_ABRIR']);
pedido(['SOL.IDENTIFICACAO'],['SOL.IDENTIFICACAO.DECIDIR'],{objeto:'SOLICITACAO',campo:'solicitacao_id'});
lista(['SOL.IDENTIFICACAO'],['SOL.IDENTIFICACAO.FILA_CONSULTAR']);
// ---- Mestre ----
declarar(['INT.TAREFA.REPROCESSAR'],{tipo:'MESTRE',servicos:[],porque:'Refaz um envio que pode ser de um pedido (sol_notificacoes, dip_comunicacoes). Exclusiva do mestre; na 1B a equipe usa ATE.NOTIFICACAO.REENVIAR.'});
// ---- Próprio solicitante ----
titular(['TRT.PEDIDO.ENVIAR','HAB.PEDIDO.ENVIAR','EXC.PEDIDO.ENVIAR','TRP.PEDIDO.ENVIAR','COL.PEDIDO.ENVIAR','BUSP.PEDIDO.ENVIAR','MIX.PEDIDO.ENVIAR'],'Cria o pedido da própria conta.');
titular(['TRT.FORMULARIO.CONSULTAR','HAB.FORMULARIO.CONSULTAR','EXC.FORMULARIO.CONSULTAR','TRP.FORMULARIO.CONSULTAR','COL.FORMULARIO.ABRIR','BUSP.FORMULARIO.CONSULTAR','MIX.FORMULARIO.CONSULTAR'],'Mostra o formulário e os pedidos da própria conta.');
titular(['COL.PEDIDO.CORRIGIR','BUSP.ALUNO.CANCELAR','SOL.RECIBO.REENVIAR'],'Muda ou reenvia o recibo só do próprio pedido; a operação confere o titular.');
titular(['DOC.ARQUIVO.RECEBER','DOC.BILHETE.EMITIR','DOC.ANEXO.TROCAR','DOC.ANEXO.LIBERAR','DOC.DOCUMENTO.ABRIR','DOC.DOCUMENTOS.CONSULTAR'],'Arquivos da própria conta; a operação confere o titular. A equipe abre anexo pelas operações de cada serviço.');
// ---- Adaptador e rotinas ----
sistema(['DOC.LEITURA.USAR','DOC.LEITURA.AUSENTE'],'O adaptador usa o bilhete de leitura e confere de novo o menu da conta que o emitiu. A emissão já é observada na operação do serviço; o alcance no uso entra na 1B (AUD-09).');
sistema(['DOC.BILHETE.USAR','DOC.BILHETE.CONCLUIR','DOC.BILHETES.ENCERRAR'],'Envio de arquivo pelo adaptador, com bilhete já autorizado.');
sistema(['DIP.ENCAMINHAMENTO.AUTOMATICO'],'Reação à identificação confirmada; cria o processo sem pessoa.');
sistema(['INT.TAREFA.RESERVAR','INT.TAREFA.CONCLUIR','INT.RECONCILIACAO.EXECUTAR'],'Fila do adaptador (e-mails e Drive). O aviso à equipe passa a conferir o destinatário na 1B (AVI-R11).');
sistema(['ACE.SESSOES.EXPIRAR','AUD.SELO.GERAR','AUD.ANCORA.CRIAR','AUD.NAVEGACAO.EXPURGAR'],'Rotina agendada, sem pedido.');
// ---- Etapa 1A ----
declarar(['ATE.CARGOS.CONSULTAR','ATE.CARGOS.MEUS','ATE.CHEFIA.GRAVAR','ATE.CHEFIA.SUBSTITUIR','ATE.SERVICO.SETOR','ATE.AUTORIZACAO.GRAVAR','ATE.PARECERISTA.GRAVAR','ATE.CONFIG.CONSULTAR','ATE.DESTINO.GRAVAR','ATE.PRAZO.GRAVAR','ATE.PARAMETRO.GRAVAR','ATE.AFASTAMENTO.GRAVAR','ATE.OBSERVACAO.CONSULTAR'],{tipo:'CARGO',porque:'Configura cargos e distribuição, sem ler nem mudar pedido. A autoridade já é conferida de verdade no servidor.'});
// ---- Etapa 1B ----
// O alcance destas é conferido de verdade no servidor, declarado em cada uma.
declarar(['ATE.VIRADA.CONSULTAR','ATE.VIRADA.GRAVAR','ATE.ITEM.ATRIBUIR','ATE.ITEM.HISTORICO','ATE.ITEM.TRANSFERIR','ATE.ITEM.DEVOLVER','ATE.ITEM.DESFAZER','ATE.LOTE.MOVER','ATE.DESTINO.LISTAR','ATE.FILA.MINHA','ATE.PAINEL.CONSULTAR','ATE.FILA.CONSULTAR','ATE.NOVIDADE.CONSULTAR','ATE.ANTERIORES.CONSULTAR','ATE.ANTERIORES.PREVER','ATE.ANTERIORES.ATRIBUIR','ATE.ANTERIORES.RETIRAR','ATE.DIPLOMAS.ATRIBUIR','ATE.VER_COMO.CONSULTAR'],{tipo:'FILAS',porque:'Filas e responsáveis (etapa 1B): a própria operação declara os serviços e o pedido, e a guarda recusa quem não alcança.'});
sistema(['ATE.ROTINA.ACESSOS'],'Rotina agendada da etapa 1B: registra a volta a "Sem responsável" de quem perdeu o acesso. Não lê o conteúdo de nenhum pedido.');
// ---- Não tocam pedido ----
dispensa('Conta, sessão, perfil ou permissão do portal: não lê pedido.',['ACE.SESSAO.INICIAR','ACE.SESSAO.ENCERRAR','ACE.IDENTIDADE.VINCULAR','ACE.ATRIBUICAO.CONCEDER','ACE.ATRIBUICAO.REVOGAR','ACE.IDENTIDADE.BLOQUEAR','ACE.ADMISSAO.CONCEDER','ACE.ADMISSAO.REVOGAR','ACE.PERFIS.CONSULTAR','ACE.PERFIL.SALVAR','ACE.PORTAL.CONSULTAR','ACE.PORTAL.CONFIGURAR','ACE.AREAS.CONSULTAR','ACE.AREA.SALVAR','ACE.AREA.EXCLUIR','ACE.AREAS.ORDENAR']);
dispensa('Cadastro de pessoas: a ficha não lista pedidos (13.3, linha Comunidade IPUSP).',['PES.PESSOA.SALVAR','PES.EMAIL.SALVAR','PES.VINCULO.SALVAR','PES.VINCULO.ENCERRAR','PES.PESSOA.INCORPORAR','PES.PESSOA.BUSCAR','PES.PESSOA.ABRIR','PES.PORTAL.CONSULTAR','PES.GERENCIADOR.CONSULTAR','PES.PESSOAS.LISTAR','PES.PESSOAS.EXPORTAR','PES.FICHA.ABRIR','PES.FICHA.SALVAR']);
dispensa('Setores, serviços, janelas e habilitações do instituto.',['INS.CADASTROS.CONSULTAR','INS.SERVICO.SALVAR','INS.HABILITACAO.SALVAR','INS.SETOR.SALVAR','INS.SETORES.CONSULTAR','INS.SETORES.SALVAR','INS.SETORES.EXCLUIR']);
dispensa('Disciplinas e estrutura curricular.',['EC.IMPORTACAO.PREVIA','EC.IMPORTACAO.REVISAO','EC.IMPORTACAO.APLICAR','EC.ESTRUTURA.CONSULTAR','EC.ESTRUTURA.SALVAR','EC.DISCIPLINAS.MARCAR','EC.LISTA_UNIDADE.PREVIA','EC.LISTA_UNIDADE.INCLUIR','EC.CONFIGURACAO.SALVAR','EC.PREPARACAO.PREVIA','EC.DISCIPLINA.TROCAR_CODIGO','EC.DISCIPLINAS.CONSULTAR','EC.DISCIPLINA.SALVAR','EC.CATALOGO.CONSULTAR']);
dispensa('Regras curriculares e contagem de créditos.',['RC.CONJUNTOS.CONSULTAR','RC.CONJUNTO.SALVAR','RC.CONJUNTO.COPIAR','RC.CONJUNTO.ATIVAR','RC.CONJUNTO.INATIVAR','RC.CONTAGEM.CONSULTAR']);
dispensa('Grade horária: turmas e ciclos, com escopo próprio por docente e departamento.',['GH.DOCENTE.CONSULTAR','GH.DEPARTAMENTO.CONSULTAR','GH.GRADUACAO.CONSULTAR','GH.PARTICIPACAO.SALVAR','GH.FICHA.SALVAR','GH.CONFERENCIA.SALVAR','GH.MINISTRANTE.SALVAR','GH.ENTREGA.ENVIAR','GH.CICLO.CRIAR','GH.TURMA.INCLUIR','GH.CICLO.LIBERAR','GH.GRADE.PUBLICAR','GH.GRADE.RETIRAR','GH.TURMA.FECHAR','GH.TURMA.REABRIR','GH.GRADE.CARREGAR','GH.TURMA.SALVAR']);
dispensa('Cadastro do adaptador e conferência dos selos da auditoria.',['INT.CLIENTE.SALVAR','AUD.SELO.CONFERIR']);

// ---- Chamados (etapa 2) ----
titular(['CHA.FORMULARIO.CONSULTAR','CHA.PEDIDO.ENVIAR','CHA.PEDIDO.CONSULTAR','CHA.PEDIDO.RESPONDER','CHA.PEDIDO.COMPLEMENTAR','CHA.PEDIDO.COBRAR','CHA.PEDIDO.CANCELAR'],'Chamados de quem pede: a própria operação confere que o pedido é da pessoa.');
titular(['ATE.AVALIACAO.ENVIAR'],'Avaliação de quem pediu, sobre um pedido próprio já concluído.');
declarar(['CHA.CHAMADO.CONSULTAR','CHA.CHAMADO.REGISTRAR','CHA.CHAMADO.RESPONDER','CHA.CHAMADO.PREVISAO','CHA.CHAMADO.ANOTAR','CHA.CHAMADO.AGUARDAR_AREA','CHA.CHAMADO.RETOMAR','CHA.CHAMADO.ENCERRAR','CHA.CHAMADO.REABRIR','CHA.CHAMADO.MUDAR_ASSUNTO','CHA.CHAMADO.DESTINO','CHA.REGISTRO.CONSULTAR','CHA.ANEXO.ABRIR','ATE.NOTIFICACAO.REENVIAR','ATE.AVALIACAO.LISTAR','ATE.AVALIACAO.EXPORTAR','ATE.AVALIACAO.RESUMIR'],{tipo:'FILAS',porque:'Chamados (etapa 2): a própria operação declara o assunto e o pedido, e a guarda recusa quem não alcança.'});
declarar(['CHA.ENTRADA.CONSULTAR','CHA.ENTRADA.GRAVAR','CHA.CONFIG.CONSULTAR','CHA.ASSUNTO.GRAVAR','CHA.PRONTA.GRAVAR','ATE.AVISO.GRAVAR','INS.DIAS.CONSULTAR','INS.DIAS.GRAVAR'],{tipo:'CARGO',porque:'Configuração dos chamados e calendário: exige o cargo no setor ou o mestre, conferido no banco, e não abre pedido.'});
sistema(['CHA.ROTINA.LEMBRAR','ATE.ROTINA.AVISAR','ATE.ROTINA.RESUMIR'],'Rotinas dos chamados: lembrete, avisos e resumo diário, sem pessoa.');

export const ALCANCE=mapa;
// Os tipos medidos pela observação: os que alcançam pedido por uma conta da equipe.
export const OBSERVADOS=new Set(['PEDIDO','CONJUNTO','CONFIGURACAO','MESTRE']);

// Registros de ace_operacoes sem operação no catálogo do código. Não têm rota:
// chamar uma delas responde OPERACAO_DESCONHECIDA. As marcadas com tocaPedido
// precisam de declaração de verdade no dia em que ganharem código.
export const SO_NO_BANCO=Object.freeze({
 'ACE.ACESSO.NEGAR':{uso:'EVENTO',porque:'Nome do evento gravado pela guarda quando recusa.'},
 'AUD.NAVEGACAO.REGISTRAR':{uso:'FORA_DO_CATALOGO',porque:'Executada por registrarNavegacao (aud.mjs), sem dado de pedido.'},
 'AUD.MANUTENCAO.REGISTRAR':{uso:'PROCEDIMENTO',porque:'Registro de manutenção direta no banco.'},
 'AUD.EXPURGO.EXECUTAR':{uso:'DESATIVADA',porque:'Nasceu inativa; depende de decisão sobre o prazo de guarda.'},
 'PES.IMPORTACAO.INICIAR':{uso:'PROCEDIMENTO',porque:'Evento da importação feita pelo operador.'},
 'PES.IMPORTACAO.CONCLUIR':{uso:'PROCEDIMENTO',porque:'Evento da importação feita pelo operador.'},
 'ACE.ATRIBUICOES.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'AUD.EVENTOS.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.',tocaPedido:true},
 'DOC.TIPO.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'INS.CURSO.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'INS.JANELA.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1; as janelas são gravadas por INS.SERVICO.SALVAR.'},
 'INS.PERIODO.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'INS.SERVICOS.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1; o catálogo público atende os alunos.'},
 'INS.TIPO_UNIDADE.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'INS.UNIDADE.SALVAR':{uso:'SEM_CODIGO',porque:'Prevista no P1; hoje é INS.SETORES.SALVAR.'},
 'INT.DIVERGENCIA.RESOLVER':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'INT.TAREFA.CANCELAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.',tocaPedido:true},
 'INT.TAREFAS.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.',tocaPedido:true},
 'PES.EMAIL.REMOVER':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'PES.PROPRIO.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.'},
 'SOL.PENDENCIAS.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1.',tocaPedido:true},
 'SOL.PROPRIAS.CONSULTAR':{uso:'SEM_CODIGO',porque:'Prevista no P1; o aluno vê os pedidos pelas consultas de cada formulário.',tocaPedido:true},
 'TRT.HISTORICO.BUSCAR':{uso:'SEM_CODIGO',porque:'Busca do gerenciador antigo; a lista do trancamento já busca.',tocaPedido:true},
 'TRT.NOTA.ACRESCENTAR':{uso:'SEM_CODIGO',porque:'O trancamento total não tem nota no portal.',tocaPedido:true},
});
