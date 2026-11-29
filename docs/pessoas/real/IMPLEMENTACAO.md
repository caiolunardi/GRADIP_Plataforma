# Cadastro real e autorização por seção/menu — 29/11/2026

A autorização atual do responsável substitui a restrição anterior de manter apenas dados fictícios neste D1. Não altera a homologação P3, o saldo de critérios do B5 nem o escopo das prévias dos demais módulos.

A migration 0049 expande as 16 anteriores, preservadas byte a byte. Acrescenta matriz de acessos por pessoa/unidade, contato institucional de setor, pastas candidatas e controle de lote. O cadastro mantém uma pessoa por número USP e vários vínculos. Dados incompletos ficam editáveis sem inventar cargo ou departamento. Referências de Drive são apenas registradas, sem ler, mover, compartilhar ou criar arquivos.

O catálogo público de seções/menus é compartilhado pelo formulário administrativo e pela política SQL. Em `PORTAL_REAL=1`, cada operação por perfil recebe a guarda do menu no preparo e no batch. Atribuições técnicas de setor podem ser herdadas somente por vínculo funcional vigente e unidade ativa. Não habilitam nada sem a matriz. Operações não mapeadas continuam exclusivas do mestre, enquanto os módulos futuros não forem implementados.

Configuração de matriz e confirmação Google exigem o mestre ancorado na identidade validada. Versões evitam sobrescrita concorrente. Regras desconhecidas/níveis inválidos são recusados. Sessões de pessoas afetadas são revogadas; a conta mestre é protegida. O menu da própria conta mostra acessos efetivos, sem oferecer edição do cadastro.

A API usa os mesmos verificadores Google, cookies, origem/cabeçalho e auditoria do núcleo. As caixas institucionais são vinculadas à unidade no primeiro login, inicialmente AUTOMATICA; a administração confirma a conta explicitamente. Não há promoção de perfil no login.

A apresentação continua viável com o cadastro real do administrador: o formulário aceita exclusivamente o mestre e identifica o registro como ensaio. Não presume ano de ingresso, não cria vínculo ALUNO e não gera mensagem/tarefa de e-mail. Os campos acadêmicos reais dos demais alunos não são usados para uma apresentação pública.

O operador exige backup, marcador e plano privado, com retomada do mesmo hash. O fim do prazo do piloto antigo não desativa Pessoas no modo real. A carga concluída não volta a sobrescrever cadastros em uma segunda execução. O responsável executou a revisão `8d4623c` no Windows autenticado e informou o fecho OK da importação e da publicação dos dois portais. A evidência operacional sanitizada está em [resultado informado](OPERACAO_INFORMADA_20261129.json). Os testes de desenvolvimento continuam classificados como locais; esse relato não constitui revisão independente.

Ver [operação](../../../laboratorio/pessoas-reais/README.md) e [autochecagens](validacao/RESUMO.json). Não foi produzido parecer independente nem prova remota nova por estas verificações.
