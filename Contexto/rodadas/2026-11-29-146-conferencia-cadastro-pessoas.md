# Rodada 146 — Conferência de Pessoas e alinhamento documental

## Autorização e esforço

O responsável está no ROG Ally e deixou a publicação para o PC autenticado. Concordou em começar pela conferência do cadastro real importado e pediu a auditoria do Claude depois da conferência funcional. Este é o primeiro bloco da sequência proposta; acompanhamento de pedidos e resumo da equipe permanecem como próximos incrementos.

Interface N2-C2; alcance de leituras/contagens N3-C2. Reutilizar a lista, as fichas, permissões e auditoria existentes. Sem nova operação, perfil, migration ou infraestrutura de verificação. P3/B5 e o ensaio exclusivo do mestre em TRT permanecem preservados.

## Entrega

Botão **Conferir cadastros** em Pessoas. A visão é carregada sob demanda e apresenta contatos USP ausentes/sem escolha, ingresso ausente, cargo/setor incompletos, pasta principal a escolher e contas funcionais aguardando confirmação. E-mail alternativo e pasta Drive ausentes são informações opcionais, fora do total de pendências. Uma pessoa é contada uma vez por grupo e uma vez no total consolidado.

Os grupos combinam com busca e vínculo, sobre o mesmo escopo permitido da lista. Conta não mestre não recebe contagem/etiqueta de confirmação nem consegue forçar o filtro dessa categoria pela API. Pessoas arquivadas/incorporadas e vínculos encerrados não geram os alertas descritos. Paginação de 50, busca durante a digitação, foco e descarte de respostas antigas são preservados.

Abrir a ficha usa a operação atual. Ao voltar, o grupo/busca/página são mantidos e os totais atualizados; se a última página ficar vazia após corrigir seus últimos itens, retorna à página disponível. Escolhas de pastas e contatos preservados continuam explícitas; nenhum campo é preenchido automaticamente. Leitor consulta, sem salvar ou confirmar contas. A consulta conserva a auditoria do núcleo, sem expor termo, nomes, e-mails ou credenciais na trilha.

README e guias de Pessoas/Conta/TRT agora registram a importação concluída e distinguem publicação relatada de candidato local. O procedimento de manutenção é o operador de Pessoas reais, sem voltar à semente fictícia, ao publicador antigo ou ao deploy estático genérico. Registros históricos permanecem identificados e não viram pendência operacional atual.

## Validação

- Banco completo: **210/210**, incluindo três cenários novos de conferência (múltiplos critérios, resolução preservando candidatas, setor/privacidade, parâmetros/paginação e revogação entre preparo e leitura).
- Frontend e operador: **117/117** (111 frontend e seis operador).
- Jornada Chromium/workerd/D1 local: **PASS**, com consulta, filtros, vazio, foco, gravação pela ficha, retorno com contagem atualizada e leitor sem edição. Regressão de login, categorias do aluno, People/ACL e TRT aprovada.
- Quatro recortes novos de conferência em 320/1280 px e claro/escuro sem violações axe ou overflow da página. Os 36 recortes herdados continuam aprovados; 40 no percurso completo.
- Quatro builds, incluindo reservas públicas. Capturas locais desktop/mobile revisadas. Sem login real Google, consulta ou escrita remota.

[Resumo e logs](../../docs/pessoas/validacao-conferencia/RESUMO.json). São autochecagens do executor, sem parecer independente ou fecho de critérios P3/B5. Os números da conferência exibidos nas capturas pertencem à fixture, não a uma leitura do cadastro real.

## Publicação

Branch própria sobre o PR #46, sem merge. A revisão inclui o login/e-mail alternativo da rodada 144, as seções da 145 e a conferência de Pessoas. Usar **uma única atualização** com `ImportarPessoas.ps1 -AtualizarPortais` da nova revisão fixada. Não repetir a importação nem aplicar migrations. Nenhuma operação remota em Cloudflare/D1/Google pelo executor.

Depois do deploy, o responsável confere login e visual dos dois portais e o uso da conferência. A auditoria do Claude fica para o encaminhamento posterior solicitado. [Contrato de uso e acesso](../../docs/pessoas/CONFERENCIA.md).
