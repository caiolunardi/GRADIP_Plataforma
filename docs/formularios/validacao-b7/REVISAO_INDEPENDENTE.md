# Revisão independente — B7: Colação e Diplomas

Revise `caiolunardi/GRADIP_Plataforma`, branch `feat/b7-colacao-diplomas-20261203`, contra `main` fixado em `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. Fixe o SHA do head antes de começar e confira ao terminar. Não faça merge, deploy ou operação em Google/D1 remoto. Use dados fictícios e ambiente local. Entregue parecer em branch própria, com achados reproduzíveis e sem segredos ou dados pessoais reais.

Leia `Contexto/README.md`, a seção da rodada 165 em `Contexto/ATUAL.md`, `Contexto/DECISOES.md`, `docs/formularios/COLACAO_DIPLOMAS.md` e o `RELATORIO.md` desta pasta. Consulte o cronograma e as regras acadêmicas/contratos do banco. Decisões do responsável, incluindo login alternativo e entrega do formulário junto do gerenciador, permanecem válidas.

Trabalhe com raciocínio aprofundado e prioridade para efeitos reais: identificação errada, documento na pasta de outra pessoa, cadastro indevido, crédito interpretado como cumprido sem evidência, aviso dirigido ao contato errado, perda de protocolo, duplicação de documento e alteração sem permissão. Não crie código de ataque ou receitas de exploração; relate efeito, evidência e correção.

Verifique especialmente:

1. Exceção de entrada sem cadastro: Workspace USP verificado e somente Colação/acompanhamento próprio; conta de setor, outra pessoa e demais menus continuam protegidos. Gmail já cadastrado continua funcionando.
2. Fila de identificação: confirmar/criar/rejeitar com versão e motivo; semestre desconhecido NULL, sem atribuição de perfil ou pasta pelo número declarado. Contato USP e alternativo conservam funções distintas.
3. DP-19: fato confirmado antes do encaminhamento, causa revalidada, falha do processo sem perda de protocolo/identificação, recuperação e duplicidade. Reação automática não pode ser chamada pela sessão nem por causa de outro pedido.
4. Reuso e correção: versões imutáveis, documento antigo preservado, prazo, titularidade e marca permanente de conferência; conflito concorrente sem edição parcial.
5. Drive e leitura: protocolo provisório, confirmação durante upload, escolha de pasta importada, movimentação em curso e destino atualizado; bilhete único, sessão/perfil/menu/documento revalidados, hash/tamanho/formato e ausência de leitura arbitrária.
6. Parser/motor: compare com as fontes legadas de referência e seus hashes; versão, extração insuficiente, NULL/zero, semestres/trancamentos, currículo ambíguo, NUSP/curso/habilitação, combinação Psicólogo/Bacharelado e Licenciatura manual. Não altere regra acadêmica só para tornar o teste verde.
7. Prova acadêmica: servidor recalcula com regras do banco, confirmação humana explícita e estabilidade de pessoa/documento/regras entre análise, confirmação e conclusão. História da decisão manual fica distinguível da análise automática.
8. Quatro etapas, cancelamento e retorno: nenhum salto, documento pendente não recebido, expedição concluída com revisão explícita antes de reabrir, tarefas posteriores não executadas indevidamente.
9. PDF/avisos: modelos, concordância, cerimônia por período e signatário; sucesso real da tarefa, hash, repetição/retomada e regeneração com motivo; destinatário corrente ao preparar o aviso, sem promover contato declarado a destinatário. Considere a limitação documentada de tarefas já montadas.
10. Ensaios: marca persistente em pedido/processo, sem conversão em ato real depois da liberação; nenhum documento oficial, aviso ou lista real gerado de ensaio.
11. Migração/preservação: só 0061–0063 novas; anteriores intactas, catálogo/checksum/FK, modelo local atualizado, operador sem repetir Pessoas/permissões/calendário, propostas 24/25 arquivadas e dicionário gerado.
12. Interface real: idempotência após resposta perdida, retomada após fechar a página, navegação/saída com dados privados, perfil de consulta, lote por aluno e falha parcial. Separe o que conseguiu reproduzir do que apenas inferiu.

Execute os comandos do relatório. Os 71 testes específicos se sobrepõem à suíte do banco: não some as contagens. O Chromium usa PDF.js real, Google simulado; não confunda isso com homologação dos recursos Google. Caso ache um problema, acrescente um teste local que demonstre o efeito antes de propor a correção. Não enfraqueça uma asserção para acomodar o defeito.

Para cada achado: prioridade (bloqueante antes de alunos/e-mail real, importante ou melhoria), impacto, condição, evidência com arquivo/linha/SHA, provado ou inferido, correção proposta e como verificar. Registre também divergências em relação às alegações do relatório, cobertura ausente e limites operacionais. Conclua se o PR está apto à integração local; publicação é uma etapa posterior do operador.
