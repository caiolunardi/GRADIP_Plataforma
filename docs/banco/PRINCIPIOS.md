# Princípios do banco de dados da GRADIP Plataforma

> **Estado: ADOTADOS pela decisão D-039 do repositório (16/11/2026); propostos na rodada 1 (12/11/2026).** Nada aqui está implementado. Depois da revisão independente do confronto das três propostas, o responsável aceitou a recomendação, e os princípios passaram a orientar a implementação e a valer como regra para toda mudança futura ([GOVERNANCA.md](GOVERNANCA.md)).

O objetivo do mandato é uma infraestrutura institucional permanentemente extensível, com **estabilidade do núcleo, extensibilidade dos domínios e evolução controlada do esquema**. Os princípios abaixo traduzem isso em regras verificáveis. Cada um diz de onde veio: do mandato, de uma prática já adotada no legado ou de um limite técnico conferido.

Nos outros documentos, um princípio é citado como "princípio P*n*" e um pacote do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) como "pacote P*n*". A palavra só é omitida no campo ou na coluna "Testes" do [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) e nas colunas "Bloqueia" e "Onde" do [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), que só contêm pacotes.

## 1. Estrutura

**P1. Núcleo estável, domínios extensíveis.** O núcleo (instituição, pessoas, acesso) e a camada transversal (auditoria, integrações, documentos, solicitações) mudam pouco e só por expansão compatível. Um serviço novo entra como módulo novo, com tabelas próprias e linhas novas em tabelas de referência, sem alterar tabela existente. O teste de extensibilidade ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md)) comprova isso no SQLite local. *Fonte: mandato, seções 1 e 15.*

**P2. Cadastro compartilhado nunca é duplicado.** Pessoa, unidade, curso, habilitação, semestre, disciplina e documento existem uma vez. Todo módulo guarda a chave (`pessoa_id`, `disciplina_id`), nunca nome, Nº USP, e-mail ou código como referência. *Fonte: mandato, seção 15; decisão de 15/10/2026 do legado ("outros apps devem guardar o `disciplina_id`, não o código").*

**P3. Relação relevante é chave estrangeira.** Nenhuma relação existe só como texto, nome, e-mail ou posição de coluna. Exceção única e delimitada: referências polimórficas de infraestrutura (auditoria, fila de tarefas, divergências, linhagem), que apontam para qualquer tabela ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9). *Fonte: mandato, seção 4.*

**P4. Um escritor por recurso.** Cada tabela tem um módulo dono, e só o código desse módulo gera escritas nela. Uma operação pode compor, no mesmo batch, instruções de vários módulos donos (por exemplo, a colação encaminhada ao processo de diploma), mas cada instrução vem do repositório do módulo dono, e a composição segue a direção das dependências: o módulo de baixo nunca chama o de cima pelo nome (regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4). *Fonte: PCG-DEC-008 do legado (D1–D15 do plano do formulário de colação), generalizado.*

**P5. Sem motor genérico de workflow.** Estados de cada tipo de solicitação são linhas de referência (`sol_estados`); as transições ficam no código do módulo, com testes. Um motor configurável só seria aceito se dois ou mais processos reais precisassem da mesma configuração em tempo de execução, o que não acontece hoje ([ARQUITETURA.md](ARQUITETURA.md), seção 5). *Fonte: mandato, seção 5.*

## 2. Integridade

**P6. O banco protege o que nunca pode ser violado; a API aplica o que pode mudar.** Invariantes estruturais (chave existe, estado pertence ao tipo, versão é inteiro, semestre tem o formato AAAAS) ficam em CHECK, chave estrangeira e índice único. Limites administrativos mutáveis (até 6 disciplinas, faixa de ano de ingresso, horários aceitos na grade) ficam na API, com o ID da regra, porque mudá-los no banco exigiria reconstruir tabela. *Fonte: proposta desta rodada; ver [MIGRACOES.md](MIGRACOES.md), seção 6, sobre o custo de reconstrução.*

**P7. Toda alteração é uma unidade de trabalho atômica, auditada e idempotente.** A alteração, a linha do tempo e o evento de auditoria são gravados no mesmo batch do D1; se a auditoria não grava, nada grava. Repetir a mesma execução não reaplica nada. *Fonte: decisão 1 de 20/10/2026 do legado (alteração recusada se a auditoria não grava), que no Sheets não era atômica; aqui passa a ser ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3).*

**P8. Concorrência otimista explícita.** Registro que duas pessoas podem editar tem `versao`. Gravar exige a versão lida; versão diferente vira CONFLITO, nunca sobrescrita silenciosa. *Fonte: padrão "Registro ID + Versão" do legado (Diplomas, Habilitações, Trancamento total).*

**P9. Histórico não é substituído pelo estado atual.** Nada de negócio é apagado fisicamente: pedidos são encerrados, pessoas duplicadas são incorporadas, atribuições são revogadas, processos são cancelados, linhas retiradas ficam com data. Auditoria e linhagem só aceitam inclusão. *Fonte: mandato, seção 8.1; prática do legado ("linhas nunca apagadas" na colação 2.0; "excluir registro não apaga pasta", 4.0.1).*

**P10. Arquivo nunca é sobrescrito nem enviado à lixeira pela plataforma.** Substituição cria registro novo que aponta o anterior. *Fonte: riscos abertos do legado (upload com mesmo nome manda o antigo à lixeira; DIP-R08) e regra INT-R06.*

## 3. Fontes e regras

**P11. Nenhuma regra é inventada.** Toda regra tem ID estável, procedência e confiança ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md)). O que o legado faz sem documento normativo é "comportamento implementado" (CI) e só muda por decisão humana. Lacuna vira lacuna numerada, não suposição. *Fonte: mandato, seção 2; classificação RA/CI/PT/RP/DH do legado.*

**P12. Formatos e textos do legado são aceitos na migração, mas não viram contrato.** A migração lê "AAAA/S" e "AAAAS", "PSA0101 - Nome" e "PSA0101 Nome"; o banco guarda uma forma só. *Fonte: guia de migração do legado ("invariante não é comportamento antigo").*

**P13. Base legal e prazo de guarda não são inventados.** Onde não há fonte institucional, a retenção é "A VALIDAR INSTITUCIONALMENTE" (DP-11), e o expurgo fica desligado até a decisão. *Fonte: política de segurança do legado.*

## 4. Classificação dos dados

As classes são as do legado (`docs/seguranca/CLASSIFICACAO_DE_DADOS.md`), aplicadas coluna a coluna no DDL e no [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md). Na dúvida, vale a classe mais restritiva.

| Classe | Significado | Exemplos no modelo | Consequência no banco |
|---|---|---|---|
| N0 | Público | disciplinas, grade pública, rótulos de estado | pode ir à página pública |
| N1 | Interno operacional | UUIDs, IDs do Drive, contagens, códigos de motivo | nunca no Git nem no navegador (IDs do Drive) |
| N2 | Pessoal ou restrito | nome, Nº USP, e-mail, telefone, protocolo, respostas, situação acadêmica, número do RG | leitura de dado de outra pessoa exige perfil; operação com `le_dado_restrito = 1` sempre gera evento de auditoria |
| N3 | Sensível ou de alto impacto | justificativa que pode citar saúde, documentos digitalizados, histórico escolar completo | tabela separada (`sol_textos_restritos`) ou só no Drive; valor nunca copiado para a auditoria (`valor_omitido`) |
| N4 | Segredo | token de sessão | só o SHA-256 é guardado (`ace_sessoes.token_hash`); segredo nunca entra no banco |

**Separação exigida pelo mandato (seção 8.2):** auditoria administrativa (`aud_eventos`, `aud_alteracoes`) fica no D1; diagnóstico técnico (pilhas de erro, tempos) fica nos logs do Worker, fora do banco; informação sensível nunca vai para nenhum dos dois.

## 5. Plataforma

**P14. Projetado para o D1 como ele é hoje, conferido na documentação oficial.** Limites e recursos citados vêm das páginas oficiais conferidas em 12/11/2026 ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 10). O que a documentação não declara (STRICT, RETURNING, gatilhos, visões, índices parciais) não é pressuposto: ou há alternativa, ou vira portão do pacote P1 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)).

**P15. Banco, código e documentação evoluem juntos.** O DDL anotado é a fonte; o dicionário é gerado dele e conferido por ferramenta; toda mudança atualiza os artefatos listados em [GOVERNANCA.md](GOVERNANCA.md), seção 3. *Fonte: mandato, seção 6.5.*

**P16. Nada de produção antes da hora.** Esta rodada só documenta. A implementação depende de auditoria independente e de aprovação expressa do responsável; a produção é a última etapa ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)). *Fonte: mandato, seções 14, 16 e 17.*

**P17. A escolha de plataforma é institucional.** Sheets e Apps Script vieram das condições do setor e da recusa de custodiar dados institucionais em infraestrutura pessoal. A migração para o D1 só é admissível com infraestrutura e autorização institucionais, preservando contratos de dados e regras (ADR-001 do legado; DP-16 e DP-17 desta proposta).
