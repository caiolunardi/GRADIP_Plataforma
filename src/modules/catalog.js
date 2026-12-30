import {ehTipoDePedido} from './aluno-pedidos.js';
// Dados de demonstração derivados dos rótulos e fluxos visuais do legado GRADIP.
// NÃO são formulários operacionais. Nenhuma gravação, envio ou consulta real.
const campo=(label,type="text",extra={})=>({label,type,...extra});
const texto=label=>campo(label,"textarea",{placeholder:"Escreva uma observação fictícia..."});
const select=(label,options)=>campo(label,"select",{options});
const ciencia=label=>campo(label,"checkbox",{hint:"Demonstração sem valor de declaração."});
const arquivo=label=>campo(label,"file",{hint:"O arquivo não será enviado nem armazenado."});

export const pessoasDemo=[
 {id:"P-001",nome:"Ana Exemplo",usp:"00000001",email:"ana.exemplo@exemplo.invalid",vinculo:"Aluna",situacao:"Ativa",ingresso:"2023"},
 {id:"P-002",nome:"Bruno Teste",usp:"00000002",email:"bruno.teste@exemplo.invalid",vinculo:"Docente",situacao:"Ativo",ingresso:"—"},
 {id:"P-003",nome:"Carla Demonstração",usp:"00000003",email:"carla.demo@exemplo.invalid",vinculo:"Servidora",situacao:"Ativa",ingresso:"—"},
 {id:"P-004",nome:"Daniel Fictício",usp:"00000004",email:"daniel@exemplo.invalid",vinculo:"Egresso",situacao:"Inativo",ingresso:"2020"},
 {id:"P-005",nome:"Elisa Modelo",usp:"00000005",email:"elisa@exemplo.invalid",vinculo:"Aluna",situacao:"Ativa",ingresso:"2024"},
];
export const processosDemo=[
 {protocolo:"DEMO-001",pessoa:"Ana Exemplo",tipo:"Abertura de Habilitação",situacao:"Pendente",data:"11/11/2026"},
 {protocolo:"DEMO-002",pessoa:"Daniel Fictício",tipo:"Colação de Grau",situacao:"Concluído",data:"10/11/2026"},
 {protocolo:"DEMO-003",pessoa:"Elisa Modelo",tipo:"Exclusão de Disciplinas",situacao:"Em análise",data:"09/11/2026"},
 {protocolo:"DEMO-004",pessoa:"Ana Exemplo",tipo:"Trancamento Parcial",situacao:"Pendente",data:"08/11/2026"}
];
export const disciplinasDemo=[
 {codigo:"PSA0001",nome:"Introdução à Psicologia (fictícia)",periodo:"1º",creditos:"4",natureza:"Obrigatória"},
 {codigo:"PSC0002",nome:"Processos Cognitivos (fictícia)",periodo:"3º",creditos:"4",natureza:"Obrigatória"},
 {codigo:"PSE0003",nome:"Psicologia e Educação (fictícia)",periodo:"5º",creditos:"4",natureza:"Optativa"},
 {codigo:"PST0004",nome:"Prática e Estágio (fictícia)",periodo:"7º",creditos:"6",natureza:"Obrigatória"}
];
const identificacao=[
 campo("Nome completo *"),
 campo("Número USP *"),
 campo("E-mail USP","email"),
 campo("Ano de ingresso *","number")
];
const disciplinas=[
 campo("Código da disciplina *"),
 campo("Turma *"),
 campo("Nome da disciplina")
];
export const secoesMenu=[
 {title:"Início",ids:["inicio","pedidos"]},
 {title:"Formulários dos alunos",ids:["abertura-form","exclusao-form","trancamento-parcial","trancamento-total","colacao-form"]},
 {title:"Gestão e atendimento",ids:["pessoas","gerenciador-habilitacoes","gerenciador-trancamento","gerenciador-exclusao","gerenciador-trancamento-parcial","gerenciador-busp","gerenciador-intercambio","diplomas","gerenciador-chamados","painel-servidores"]},
 {title:"Planejamento acadêmico",ids:["regras-curriculares","estrutura","grade"]}
];
export const modulos=[
 {id:"inicio",title:"Painel GRADIP",short:"Início",icon:"layout-dashboard",type:"home",subtitle:"Uma única plataforma, com navegação e identidade visual compartilhadas.",source:"Painel dos Servidores / Painel de Solicitações"},
 {id:'pedidos',title:'Pedidos',short:'Pedidos',icon:'clipboard-list',type:'pedidos',subtitle:'Acompanhe o que você já pediu e abra um pedido novo.',source:'sistemas/painel-solicitacoes/src/Painel.html e acompanhamento dos pedidos da própria conta'},
 {id:"abertura-form",title:"Pedido de Abertura de Habilitação",short:"Abertura de Habilitação",icon:"book-open",type:"form",subtitle:"Abertura de Bacharelado e/ou Licenciatura em Psicologia.",source:"sistemas/abertura-habilitacoes/formulario/src/HabilitacaoFormApp.html",sections:[
  {title:"1. Sobre a solicitação",text:"Apresentação do procedimento e das condições para o pedido."},
  {title:"2. Declaração de Ciência",fields:[ciencia("Declaro estar ciente das orientações do pedido *")]},
  {title:"3. Identificação",fields:identificacao},
  {title:"4. Pedido de Abertura de Habilitação",fields:[
   select("Habilitação desejada *",["Bacharelado em Psicologia","Licenciatura em Psicologia"]),
   texto("Observações (opcional)")
  ]},
  {title:"5. Considerações Finais",fields:[ciencia("Sei que já tenho um pedido pendente e quero enviar um novo mesmo assim.")]}
 ]},
 {id:"exclusao-form",title:"Exclusão de Disciplinas",short:"Exclusão de Disciplinas",icon:"list-x",type:"form",subtitle:"Formulário de solicitação de exclusão.",source:"sistemas/exclusao-disciplinas/formulario/src/ExclusaoApp.html",sections:[
  {title:"1. Sobre a solicitação",text:"Orientações sobre a solicitação e o período de atendimento."},
  {title:"2. Identificação",fields:identificacao},
  {title:"3. Curso",fields:[select("Curso / Habilitação",["Formação de Psicólogo(a)","Bacharelado","Licenciatura"])]},
  {title:"4. Declaração de ciência",fields:[ciencia("Ciente das condições *")]},
  {title:"5. Disciplinas para exclusão",fields:disciplinas,repeatable:true},
  {title:"6. Observações",fields:[texto("Observações (opcional)")]}
 ]},
 {id:"trancamento-parcial",title:"Pedido de Trancamento Parcial de Matrícula",short:"Trancamento Parcial",icon:"calendar-minus",type:"form",subtitle:"Solicitação de trancamento de disciplinas.",source:"sistemas/trancamento-parcial/formulario/src/TrancamentoParcialApp.html",sections:[
  {title:"1. Sobre a solicitação",text:"Orientações sobre trancamento parcial."},
  {title:"2. Declaração de ciência",fields:[ciencia("Ciente das condições *")]},
  {title:"3. Identificação",fields:identificacao},
  {title:"4. Situação atual da matrícula",fields:[campo("Número de créditos-aula em que está matriculado(a) *","number")]},
  {title:"5. Trancamento",fields:disciplinas,repeatable:true},
  {title:"6. Justificativa",fields:[texto("Justificativa (opcional)")]}
 ]},
 {id:"trancamento-total",title:"Pedido de Trancamento Total de Matrícula",short:"Trancamento Total",icon:"calendar-x",type:"form",subtitle:"Solicite o trancamento de todas as disciplinas do semestre vigente e acompanhe seu pedido.",source:"sistemas/trancamento-total/formulario/src/TrancamentoFormApp.html",sections:[
  {title:"1. Sobre a solicitação",text:"Condições para solicitar o trancamento total."},
  {title:"2. Identificação",fields:identificacao},
  {title:"3. Justificativa",fields:[texto("Justificativa (opcional)")]},
  {title:"4. Confirmação",fields:[ciencia("Confirmo que li as informações sobre o pedido."),ciencia("Sei que já tenho um pedido pendente e quero enviar um novo mesmo assim.")]}
 ]},
 {id:"colacao-form",title:"Pedido de Colação de Grau",short:"Pedido de Colação",icon:"graduation-cap",type:"form",subtitle:"Pedido de colação de grau para quem concluiu o curso.",source:"sistemas/pedido-colacao-grau/src/ColacaoApp.html",sections:[
  {title:"Dados do Aluno",fields:identificacao},
  {title:"Documentos",fields:[campo("Nº RG/CIN *"),arquivo("CIN / RG *"),arquivo("Certidão de Nascimento *")]},
  {title:"Curso Concluído",fields:[select("Habilitação concluída",["Formação de Psicólogo(a)","Bacharelado em Psicologia","Licenciatura em Psicologia"])]},
  {title:"Dados Complementares",fields:[campo("Telefone celular *","tel"),select("No próximo semestre você permanecerá matriculado no IPUSP?",["Sim","Não"])]}
 ]},
 {id:'atendimento-online',title:'Atendimento online',short:'Atendimento online',icon:'message-circle-more',type:'atendimento',subtitle:'Como falar com o Serviço de Graduação: WhatsApp, balcão e e-mail.',source:'sistemas/painel-solicitacoes/src/PainelAtendimento.html'},
 {id:'busp-form',title:'2ª via do BUSP',short:'2ª via do BUSP',icon:'ticket',type:'service-preview',subtitle:'Segunda via do Bilhete Único USP por roubo, furto, perda ou extravio. Cartão com defeito é no balcão.',source:'sistemas/painel-solicitacoes/src/Codigo.gs — formulário externo',previewSteps:[['Identificação do estudante','Dados do cadastro necessários para identificar a solicitação.'],['Motivo da segunda via','Defeito, roubo/furto ou perda/extravio, conforme o serviço do portal antigo.'],['Orientações e documentos','Os campos específicos e as orientações serão integrados antes da abertura deste formulário.']]},
 {id:'intercambio-form',title:'Inclusão e exclusão de disciplinas / Course Add & Drop',short:'Course Add & Drop',icon:'globe',type:'form',subtitle:'Para estudantes intercambistas. For exchange students.',source:'docs/sistemas/matricula-intercambistas no repositório legado, commit 9ecced4'},
 {id:'contagem-creditos',title:'Contagem de créditos',short:'Contagem de créditos',icon:'calculator',type:'contagem',subtitle:'Planejamento dos créditos e horas necessários à conclusão do curso.',source:'sistemas/painel-solicitacoes/src/PainelContagemUI.html',previewSteps:[['Habilitações abertas','Seleção das habilitações que o estudante está cursando.'],['Estrutura curricular','Identificação do currículo que será utilizado na contagem.'],['Créditos e horas cumpridos','Os campos e o cálculo serão integrados em uma etapa própria. Esta prévia não calcula resultados.']]},
 {id:"pessoas",title:"Comunidade IPUSP — Gerenciador de Pessoas",short:"Comunidade IPUSP",icon:"users",type:"people",subtitle:"Pesquisa, vínculos e fichas em uma única interface.",source:"sistemas/busca-alunos/src/BuscaAlunosApp.html"},
 {id:"gerenciador-habilitacoes",title:"Gerenciador de Habilitações",short:"Habilitações",icon:"clipboard-check",type:"manager",subtitle:"Pendentes, concluídos, histórico e atendimento.",source:"sistemas/abertura-habilitacoes/gerenciador/src/GerenciadorApp.html"},
 {id:"gerenciador-trancamento",title:"Gerenciador de Trancamento Total",short:"Trancamento total",icon:"file-check-2",type:"manager",subtitle:"Acompanhamento e tratamento das solicitações.",source:"sistemas/trancamento-total/gerenciador/src/TrancamentoApp.html"},
 {id:"gerenciador-trancamento-parcial",title:"Gerenciador de Trancamento Parcial",short:"Trancamento parcial",icon:"calendar-minus",type:"manager",subtitle:"Decisão por disciplina, aviso ao aluno e relatórios.",source:"Formulário de trancamento parcial do portal (B5)"},
 {id:'gerenciador-busp',title:'Gerenciador da 2ª via do BUSP',short:'2ª via do BUSP',icon:'ticket',type:'busp',subtitle:'Análise, emissão e aviso de retirada da segunda via do Bilhete Único.',source:'docs/sistemas/segunda-via-busp do legado, commit c06c569'},
 {id:'gerenciador-chamados',title:'Outros assuntos',short:'Outros assuntos',icon:'message-circle-more',type:'manager',subtitle:'Pedidos que não têm formulário próprio: conversa com quem pediu, registro do balcão e avaliações do atendimento.',source:'Arquitetura dos chamados, etapa 2'},
 {id:'painel-financeiro',title:'Painel BUSP',short:'Painel BUSP',icon:'file-text',type:'busp',subtitle:'Recibo e recolhimento dos pedidos de perda ou extravio.',source:'docs/sistemas/segunda-via-busp/painel-financeiro do legado'},
 {id:"gerenciador-exclusao",title:"Gerenciador de Exclusão de Disciplinas",short:"Exclusão de disciplinas",icon:"list-x",type:"manager",subtitle:"Decisão por disciplina, aviso ao aluno e relatórios.",source:"Formulário de exclusão de disciplinas do portal (B4)"},
 {id:'gerenciador-intercambio',title:'Gerenciador de Matrícula dos Intercambistas',short:'Matrícula de intercambistas',icon:'globe',type:'manager',subtitle:'Inclusão e exclusão de disciplinas de intercambistas, com decisão por disciplina.',source:'Gerenciador de Matrícula dos Intercambistas do legado, documentado em 29/11/2026'},
 {id:"diplomas",title:"Colação e Diplomas",short:"Colação e diplomas",icon:"award",type:"diplomas",subtitle:"Colações, formandos, histórico e emissão documental.",source:"sistemas/emissao-diplomas/src/DiplomasApp.html"},
 {id:"painel-servidores",title:"Painel dos Servidores",short:"Servidores",icon:"briefcase-business",type:"servers",subtitle:"Acesso aos gerenciadores e às configurações.",source:"sistemas/painel-servidores/src/Painel.html"},
 {id:"central-notificacoes",title:"Central de notificações",short:"Notificações",icon:"bell",type:"notifications",subtitle:"Tudo o que aguarda a equipe, do pedido mais antigo para o mais novo. O pedido abre aqui mesmo.",source:"Portal GRADIP · central de notificações (07/12/2026)"},
 {id:'formularios',title:'Formulários e períodos',short:'Formulários e períodos',icon:'calendar-days',type:'forms-config',subtitle:'Regime de recebimento e calendário dos formulários do novo portal.',source:'sistemas/painel-servidores/src/ConfigFormulariosUI.html'},
 {id:'setores',title:'Setores',short:'Setores',icon:'building-2',type:'setores',subtitle:'Setores e departamentos do IPUSP: nome, sigla, localização, telefone e e-mail, usados nos vínculos das pessoas e nas regras de acesso.',source:'Pedido do administrador em 06/12/2026'},
 {id:'regras-curriculares',title:'Regras curriculares',short:'Regras curriculares',icon:'clipboard-check',type:'regras',subtitle:'Exigências de cada habilitação e currículo para a formatura, usadas na contagem de créditos dos alunos.',source:'Planilha REGRAS_CURRICULARES (carga pelo operador) e edição pela equipe'},
 {id:"estrutura",title:"Estrutura Curricular",short:"Estrutura curricular",icon:"network",type:"curriculum",subtitle:"Disciplinas, currículos, preparação e auditoria.",source:"sistemas/estrutura-curricular/src/Painel.html"},
 {id:"grade-horaria",title:"Grade horária",short:"Grade horária",icon:"calendar-days",type:"grade-hub",subtitle:"Ciclo completo da grade: docentes, departamentos, Serviço de Graduação e a grade final dos alunos.",source:"Reorganização do menu dos servidores (10/12/2026)"},
 {id:"grade",title:"Grade horária · Alunos",short:"Grade horária · Alunos",icon:"calendar-days",type:"timetable",subtitle:"A grade como os alunos a veem. A publicação fica em Serviço de Graduação.",source:"sistemas/grade-horaria-visual/src/GradeGrid.html"},
 {id:"grade-aluno",title:"Grade horária",short:"Grade horária",icon:"calendar-days",type:"timetable",subtitle:"Consulta semanal das disciplinas, aberta a todos, sem login.",source:"sistemas/grade-horaria-visual/src/GradeGrid.html"},
 {id:"auditoria",title:"Central de Auditoria",short:"Auditoria",icon:"shield-check",type:"audit-preview",subtitle:"Ações dos formulários e gerenciadores, responsáveis e alterações — demonstração sem registros reais.",source:"Auditoria da Grade Horária e modelo compartilhado do legado"},
 {id:"fluxo-grade",title:"Grade horária · Departamento",short:"Departamento",icon:"building-2",type:"grade-workflow",subtitle:"Conferência das disciplinas teóricas do departamento e encaminhamento ao Serviço de Graduação.",source:"Protótipo conceitual — fluxo de elaboração da grade"},
 {id:"fluxo-grade-docente",title:"Grade horária · Docentes",short:"Docentes",icon:"book-user",type:"grade-workflow",subtitle:"Participação como ministrante e ficha das optativas teóricas: oferta, horário e vagas.",source:"Protótipo conceitual — fluxo de elaboração da grade"},
 {id:"fluxo-grade-consolidacao",title:"Grade horária · Serviço de Graduação",short:"Serviço de Graduação",icon:"layers-3",type:"grade-workflow",subtitle:"Preparação, liberação com prazo, correções e recebimento das grades dos departamentos.",source:"Protótipo conceitual — fluxo de elaboração da grade"}
];
// Chamados, etapa 1A: telas que só existem com a chave CHAMADOS_1A ligada no
// servidor e para quem tem cargo. Ficam fora do catálogo comum e da matriz de
// menus: o acesso vem do cargo, conferido no servidor a cada operação.
export const telasChamados1a=[
 {id:'cargos',title:'Cargos',short:'Cargos',icon:'book-user',type:'cargos',subtitle:'Quem está na chefia de cada setor, o setor de cada serviço, os pareceristas e o que a regra nova mudaria.',source:'CHAMADOS-IMP-1A01, etapa 1A'},
 {id:'servicos-destinos',title:'Serviços e destinos',short:'Serviços e destinos',icon:'network',type:'servicos-destinos',subtitle:'Para quem vai cada pedido novo do setor, os prazos, os afastamentos e a substituição da chefia.',source:'CHAMADOS-IMP-1A01, etapa 1A'},
];
export const ehTelaChamados1a=id=>telasChamados1a.some(t=>t.id===id);
export const byId=Object.fromEntries([...modulos,...telasChamados1a].map(m=>[m.id,m]));
export const formIds=modulos.filter(m=>m.type==="form").map(m=>m.id);


// Segmentação visual de demonstração, sem qualquer função de segurança.
export const perfisDemo={
 // Três entradas (24/12/2026): pedidos, informações acadêmicas e atendimento.
 aluno:{titulo:"Painel do Aluno",inicial:"pedidos",menus:[
  {title:'',ids:['pedidos']},
  {title:'Informações acadêmicas',ids:['grade-aluno','contagem-creditos']},
  {title:'',ids:['atendimento-online']}]},
 servidor:{titulo:"Painel dos Servidores",inicial:"central-notificacoes",menus:[
  {id:"atendimento",title:"Atendimento e solicitações",icon:"users",ids:["gerenciador-trancamento","gerenciador-trancamento-parcial","gerenciador-exclusao","gerenciador-intercambio","gerenciador-habilitacoes","diplomas","gerenciador-busp","gerenciador-chamados"]},
  {id:"financeiro",title:"Financeiro",icon:"briefcase-business",ids:["painel-financeiro"]},
  {id:"planejamento",title:"Planejamento acadêmico",icon:"calendar-days",ids:["estrutura","regras-curriculares","grade-horaria"]},
  {id:"configuracoes",title:"Configurações",icon:"sliders-horizontal",ids:["pessoas","formularios","setores","auditoria"]}],
  // Rotas do portal que não aparecem no menu lateral (10/12/2026): a página
  // de acesso, a central (aberta pela janelinha da conta) e os quatro
  // subsistemas da Grade horária, que acendem o item "Grade horária".
  internas:{"painel-servidores":null,"central-notificacoes":null,"fluxo-grade-docente":"grade-horaria","fluxo-grade":"grade-horaria","fluxo-grade-consolidacao":"grade-horaria","grade":"grade-horaria"}}
};
export const itemDoMenu=(perfil,id)=>perfisDemo[perfil]?.internas?.[id]??id;
export const perfilDoModulo=id=>Object.keys(perfisDemo).find(perfil=>perfisDemo[perfil].menus.some(g=>g.ids.includes(id))||Object.hasOwn(perfisDemo[perfil].internas??{},id)||(perfil==='aluno'&&ehTipoDePedido(id))||(perfil==='servidor'&&ehTelaChamados1a(id)))||null;
export const podeVisualizar=(perfil,id)=>perfilDoModulo(id)===perfil;
export const rotaModulo=id=>{const perfil=perfilDoModulo(id);return perfil?"#/"+perfil+"/"+id:"#/inicio";};
