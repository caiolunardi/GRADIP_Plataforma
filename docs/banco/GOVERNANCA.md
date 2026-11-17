# Governança das mudanças do banco

> **Estado: fluxo da seção 2 ADOTADO pela decisão D-039 do repositório (16/11/2026), que fecha a DP-01; o restante foi proposto na rodada 1 (12/11/2026), dentro da base escolhida pela mesma decisão.** A D-039 adota o fluxo da seção 2, com a saída da ferramenta e a análise de impacto no PR e a revisão por outra sessão ou outro agente, e a conferência automatizada das migrations no PR a partir do pacote P2 do banco (seção 5). O essencial já valia pela D-015 do repositório (13/11/2026): branch e PR, auditoria e aceite humano para banco, migrations, autenticação, autorização, APIs, integrações e dados reais, e acesso técnico não autoriza operação remota (DP-01, [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md)). A D-040 (16/11/2026) diz quem aplica as migrations (seções 1 e 2).

Este documento responde às seções 6.4 e 6.5 do mandato: como uma mudança do banco é feita, o que ela precisa atualizar, como se descobre que documentação e esquema divergiram e o que não vale a pena automatizar.

## 1. Papéis

| Papel | Quem | Responsabilidade |
|---|---|---|
| Responsável | o responsável pelo projeto | aprova decisões (DP-*nn*), ADRs e cada merge que muda o banco; autoriza separadamente qualquer aplicação em banco compartilhado e executa o comando do Wrangler no banco remoto aprovado, autenticado na conta institucional (D-040) |
| Autor | a pessoa ou o agente que faz a mudança | segue o [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md) ou a tarefa correspondente da seção 3; roda a ferramenta; abre o PR |
| Revisor independente | outra sessão ou outro agente, que não escreveu a mudança | lê o PR contra os princípios, a ferramenta e o impacto; registra o parecer no PR; numa migration, testa a aplicação num D1 local com dados fictícios e entrega o comando exato para o banco e o ambiente aprovados (D-040). Parecer de IA não substitui o ok do responsável |
| Instituição | quem responde por custódia, proteção de dados, contratos e temporalidade | decide DP-11, DP-16, DP-17 e o que mais a ficha indicar |

Pela [decisão D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/19595db4d8785d8856b30ba67d26c70826021453/Contexto/DECISOES.md#d-040--execução-das-migrations-d1-16112026) do repositório (16/11/2026), hoje o Claude prepara e versiona as migrations no Git, o ChatGPT as audita e testa num D1 local, e o responsável executa o Wrangler no PowerShell. A execução segue este documento e a D-015.

## 2. Fluxo de uma mudança

1. **Branch própria**, nunca a main, para qualquer mudança em `docs/banco/` ou em `migrations/`.
2. **Mudança na fonte.** O DDL anotado é a fonte ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 1). Antes do pacote P2 ele está em `docs/banco/ddl/proposta/`; depois, a migration nova é escrita e o DDL anotado é atualizado no mesmo commit.
3. **Artefatos da seção 3** atualizados no mesmo PR.
4. **Conferência local:** `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` e `ddl.mjs dicionario --conferir` terminam sem problema; a migration é aplicada num D1 local limpo e num D1 local com a versão anterior e dados fictícios.
5. **PR** com: o que muda, por quê (regra, decisão ou ADR), natureza da migration ([MIGRACOES.md](MIGRACOES.md), seção 4), análise de impacto pela cadeia `MÓDULO → REGRA → OPERAÇÃO → TABELA → RELACIONAMENTO → CONSUMIDOR` ([MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 4), e a saída da ferramenta.
6. **Revisão independente** registrada no PR.
7. **Ok do responsável e merge.** O merge não aplica nada em banco nenhum.
8. **Aplicação na homologação** (`wrangler d1 migrations apply` com o banco de homologação), com autorização própria, pelo responsável, com o comando entregue pelo revisor (D-040), e conferência da seção 5. O registro da aplicação liga o resultado ao ambiente e ao commit das migrations.
9. **Aplicação na produção**, com autorização própria e do mesmo modo que no passo 8, depois de bookmark do Time Travel e, para mudança destrutiva, de exportação ([MIGRACOES.md](MIGRACOES.md), seção 7).

Para documentação sem efeito no esquema (corrigir um texto, acrescentar um exemplo), os passos 4 a 6 se reduzem a rodar a ferramenta, porque ela confere links e IDs.

## 3. O que cada mudança atualiza

O mandato (seção 6.5) lista os artefatos que uma mudança estrutural precisa manter coerentes. A tabela diz quais são obrigatórios para cada tipo de mudança. "Gerado" quer dizer que o arquivo sai da ferramenta e não é editado à mão.

| Artefato | Tabela nova | Coluna nova (expansão) | Retirada ou troca (contração) | Relacionamento novo ou alterado | Regra nova ou alterada | Operação nova | Módulo novo |
|---|---|---|---|---|---|---|---|
| DDL anotado | sim | sim | sim | sim | se estrutural | linha de seed | sim |
| Migration | CRIACAO | EXPANSAO | CONTRACAO ou RECONSTRUCAO | EXPANSAO ou RECONSTRUCAO | se estrutural | DADOS_REFERENCIA | CRIACAO |
| [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) e [diagramas/](diagramas/README.md) | gerado | gerado | gerado | gerado | gerado, se estrutural | gerado | gerado |
| Contrato do módulo ([contratos/](contratos/README.md)) | versão menor | versão menor | versão maior | versão do lado que muda; os dois se for entre domínios | se mudar operação | versão menor | contrato novo |
| [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) | regras citadas | se a coluna vier de regra | regras afetadas | regras afetadas | sim, com histórico | regras da operação | regras do módulo |
| Testes | sim | sim | sim, inclusive do caminho antigo | sim | um por regra | sim | sim |
| [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md) | se outro módulo ler | se outro módulo ler | sim | sim | não | se outro módulo chamar | sim |
| ADR | se houver escolha de arquitetura | não | se destrutiva ou irreversível | se criar dependência entre domínios | não | não | se houver escolha de arquitetura |
| README do domínio ([dominios/](dominios/pessoas/README.md)) | sim | se mudar o que o domínio faz | sim | sim | se mudar o processo | sim | sim |
| Histórico de versões do contrato e da regra | sim | sim | sim | sim | sim | sim | sim |
| Contexto de continuidade (`Contexto/` do repositório) | sim | sim | sim | sim | sim | sim | sim |

Mudança que não cabe em nenhuma coluna segue a mais parecida e explica no PR.

## 4. Versionamento de contratos

Cada módulo tem uma versão de contrato (`sis_modulos.versao_contrato`) no formato `maior.menor.correção`:

- **correção:** só documentação ou comportamento interno, sem mudança no que outro módulo ou a página vê;
- **menor:** algo novo e opcional (coluna, operação, estado, visão), que nenhum consumidor existente precisa conhecer;
- **maior:** algo deixa de existir ou muda de significado. Só acontece depois da contração, quando nenhum consumidor usa mais a forma antiga ([MIGRACOES.md](MIGRACOES.md), seção 5).

As operações registram a versão em que surgiram (`ace_operacoes.desde`). Os detalhes, o formato do contrato e a política de compatibilidade estão em [contratos/README.md](contratos/README.md).

## 5. Detecção de divergência

O mandato pede avaliar mecanismos de detecção de divergência entre documentação e esquema. O que existe nesta rodada e o que fica proposto:

| Verificação | Comando | O que recusa | Estado |
|---|---|---|---|
| Convenções do esquema | `ddl.mjs conferir` | tabela ou coluna sem anotação; nome fora do prefixo; módulo não registrado; mais de 100 colunas; padrão GLOB acima de 50 bytes; chave estrangeira sem índice ou com ação diferente de NO ACTION; coluna com nome de tabela fora das seis referências polimórficas admitidas | existe |
| Dependências entre módulos | `ddl.mjs conferir` | dependência para camada de cima; ciclo entre módulos | existe |
| Documentação | `ddl.mjs conferir` | regra (`XXX-Rnn`), decisão (`DP-nn`) ou lacuna (`L-nn`) citada e não definida; caminho de `sis_modulos.documentacao` inexistente; link relativo quebrado em qualquer `.md` de `docs/banco/` | existe |
| Cenários de integridade | `ddl.mjs conferir` | falha de qualquer cenário C1 a C13 com dados fictícios | existe |
| Análise de impacto | `ddl.mjs impacto <alvo>` | nada: lista, para uma tabela, módulo, regra ou operação, o que a seção 4 do [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md) manda conferir | existe |
| Dicionário e diagramas | `ddl.mjs dicionario --conferir` | dicionário ou diagrama diferente do que o DDL gera; arquivo sobrando em `diagramas/` | existe |
| Migrations contra o DDL | `migracoes.mjs conferir` (P2, mandato 08) | arquivo a mais, a menos ou renomeado; corpo diferente do DDL na forma A; registro ausente, repetido ou fora do fim; checksum declarado diferente do calculado (I-3); fim de linha CRLF; rota do `prepare()` sem comentários (CL-2) com esquema ou dados diferentes; esquema montado pelas migrations diferente do esquema montado pelo mesmo recorte do DDL anotado; chave estrangeira violada | existe (P2) |
| Banco real contra as migrations | `migracoes.mjs catalogo` e `homologacao/ler_esquema.mjs` (P2, mandato 08) | catálogo do banco (lido por `wrangler d1 execute` com uma consulta de leitura) diferente do esquema montado pelas migrations; `d1_migrations` diferente da pasta; nome em `d1_migrations` sem linha em `sis_migracoes_registro` ou o contrário; checksum gravado diferente do arquivo (alteração depois de aplicada); `PRAGMA foreign_key_check` com violação | existe (P2); exercido no D1 local, inclusive com o ambiente `homologacao`; no D1 de homologação, quem roda é o responsável (D-040) |
| Integração contínua | `.github/workflows/banco.yml` (P2, mandato 08) | as verificações acima, os testes de `tests/banco/` no D1 local do Wrangler 4.162.0 e as medições locais, em todo PR que mexe no banco; sem conta nem segredo da Cloudflare | existe (P2); DP-01 decidida pela D-039 |

A última verificação é a que pega o caso mais perigoso: alguém mudou o banco por fora de uma migration. Ela só lê o esquema, nunca dados.

## 6. Manutenção direta registrada

Toda mudança de esquema ou de dado passa por migration ou por operação da API. Existe um caso de exceção: incidente que exige SQL direto (por exemplo, uma marca da unidade de trabalho que sobrou depois de uma falha do D1, ou um dado corrompido que nenhuma operação corrige). O procedimento:

1. Autorização do responsável, por escrito, para aquele incidente.
2. Bookmark do Time Travel anotado antes de qualquer comando.
3. SQL escrito num arquivo, revisado por outra pessoa ou agente, e executado com `wrangler d1 execute --file`.
4. Na mesma execução, uma instrução que grava em `aud_eventos` o evento `AUD.MANUTENCAO.REGISTRAR`, canal MANUTENCAO, com o motivo em `detalhe_json` e as alterações em `aud_alteracoes`, como qualquer operação.
5. Se o incidente revelou uma falta no esquema ou na API, uma migration ou correção de código no fluxo normal da seção 2.

Manutenção direta nunca é rotina. Se o mesmo incidente se repete, ele vira operação da API.

## 7. Decisões de arquitetura (ADR)

As decisões ficam em [adr/](adr/README.md), um arquivo por decisão, com os nove campos do mandato (seção 6.4): contexto, problema, alternativas, decisão, justificativa, consequências, riscos, data e estado de aprovação, critérios de revisão. Uma decisão substituída não é apagada: muda o estado para SUBSTITUÍDA e aponta a que a substituiu. Os ADRs do banco usam a série `ADR-Bnnn`, para não colidir com o ADR-001 do repositório legado. As decisões gerais do repositório continuam em `Contexto/DECISOES.md` (série D-*nnn*).

## 8. O que não automatizar

O mandato pede não criar burocracia sem justificativa. Ficam de fora, de propósito:

- **Revisão obrigatória para texto sem efeito no esquema.** A ferramenta já confere links e IDs; um erro de redação se corrige no próximo PR.
- **Geração automática de documentos além do dicionário e dos diagramas.** Arquitetura, regras e fichas são escritas por quem entende o processo. Gerar texto a partir do esquema produziria documentação repetitiva, que o mandato rejeita.
- **Integração contínua antes do pacote P2.** A D-039 (DP-01) põe a conferência automatizada das migrations no PR a partir do P2, quando as migrations passam a existir; até lá, a ferramenta roda localmente e a saída vai no PR.
- **Aprovação automática.** Nenhum robô aprova nem faz merge.
- **Migration gerada por comparação de esquemas.** Ferramentas que geram `ALTER` a partir de diferenças não conhecem o procedimento de reconstrução do D1 nem expandir e contrair; a migration é escrita à mão e testada.
- **Gatilho de banco para regra de negócio.** Os gatilhos da proposta só protegem tabelas de acréscimo; regra administrativa fica no código do módulo, onde tem teste e ID.
