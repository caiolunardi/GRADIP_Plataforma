# Banco de dados da GRADIP Plataforma

> **Estado: PROPOSTO (rodada 1, de 12 a 15/11/2026); escolhido como base pela decisão D-039 do repositório em 16/11/2026.** Nada do banco está implementado. Não existe banco D1 criado, migration aplicada, Worker com acesso a dados, API nem login. O DDL de [ddl/proposta/](ddl/proposta/) nunca foi aplicado em banco nenhum: só foi carregado num SQLite temporário em memória pela [ferramenta de conferência](ferramentas/README.md), com dados fictícios. Depois da auditoria independente, do confronto das três propostas e da revisão independente dele, o responsável escolheu esta proposta como base da implementação (pacote P0 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 3.1; mandato, seção 17). O alvo é o Cloudflare D1 no plano Free, como referência de arquitetura e não como homologação (decisão D-016 do repositório); Free ou Paid é a DP-16.
>
> **Auditoria do P0 (15/11/2026).** A revisão independente (PR #15) não aprovou o P0 nesta rodada e apontou o achado bloqueante B-01: a concessão de acesso não entrava no predicado da escrita. O mandato 01 da P0 corrigiu o B-01 neste PR: a autorização passou a valer dentro da transação que grava (ACE-R09; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3; [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3.1; cenário C12). A reauditoria encerrou o B-02 e apontou um resíduo do B-01, que o mandato 02 da P0 corrigiu: a vigência da atribuição e a expiração da sessão valem no instante da decisão, lido do relógio do banco dentro da escrita (cenário C13). A reauditoria do mandato 02 encerrou o B-01 e o B-02 em `fb9d607`. Os registros estão em `Contexto/rodadas/2026-11-15-027-banco-p0-b01-corrigido.md` e `Contexto/rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md`.
>
> **Decisões do P0 (16/11/2026).** O confronto das três propostas (PR #18) recomendou esta proposta como base, e a revisão independente dele foi favorável. O responsável aceitou a recomendação (D-039). O mandato 04 da P0 aplicou neste PR a correção CL-4 do confronto, com `EXC-R07` em confiança Indiciária e `AUD-R04` em confiança Parcial e escopo delimitado ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md)), e registrou as decisões: princípios adotados, DP-01 fechada, oito ADRs aprovados e dois PROPOSTOS até o P1 ([adr/README.md](adr/README.md)), Trancamento Total como primeiro piloto de escrita do P4 e os marcos das demais correções e incorporações em cada pacote ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 3.1). Falta a conferência independente desta entrega; depois dela vem o P1 local, e a parte remota do P1 tem autorização própria. O registro está em `Contexto/rodadas/2026-11-16-032-banco-p0-cl4-e-decisoes.md`.

> **Histórico completo (15/12/2026).** Propostas concorrentes, confronto, auditorias P0–P3, decisões D-039 a D-048 e o estado em que a concepção fica encerrada: [HISTORICO_DA_CONCEPCAO.md](HISTORICO_DA_CONCEPCAO.md). As faixas de estado acima são do momento da rodada 1.

Esta pasta responde ao mandato de arquitetura de dados de 12/11/2026. O ponto de partida para auditar é o [PARECER_RODADA_1.md](PARECER_RODADA_1.md), que traz o relatório final (seções A a H) e o veredito.

## 1. Por onde começar

| Quem | Leia primeiro | Depois |
|---|---|---|
| Quem audita a proposta | [PARECER_RODADA_1.md](PARECER_RODADA_1.md) | [ARQUITETURA.md](ARQUITETURA.md), [PRINCIPIOS.md](PRINCIPIOS.md), [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md) e a saída de `ddl.mjs conferir` |
| Quem decide | [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), seção 2 (decisões pendentes com recomendação e consequências) | [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), para saber o que cada decisão bloqueia |
| Quem vai criar um módulo ou mudar o esquema | [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md) | [GOVERNANCA.md](GOVERNANCA.md), [MIGRACOES.md](MIGRACOES.md) e `ddl.mjs impacto` |
| Quem procura uma tabela ou coluna | [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) | o README do domínio, em [dominios/](#4-mapa-dos-arquivos) |
| Quem procura uma regra | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) | `ddl.mjs impacto <ID da regra>` |

## 2. Como cada documento diz o estado das coisas

O mandato (seção 7) pede que a documentação separe o que está implementado, o que é proposto, o que foi decidido, o que está pendente, a compatibilidade com o legado e as evoluções futuras. Aqui isso aparece assim:

| Estado | Onde e como aparece |
|---|---|
| Implementado | nada do banco. O que existe é o legado em Apps Script e planilhas, descrito com a versão em que cada comportamento vale (coluna "Estado" do [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md); seção "Estado" de cada README de domínio) |
| Proposto | a faixa "Estado" no topo de cada documento; o estado de cada ADR ([adr/README.md](adr/README.md)), dos quais o B004 e o B007 continuam PROPOSTOS até o P1 |
| Decidido | só pelo responsável: as decisões D-*nnn* de `Contexto/DECISOES.md` (por exemplo D-013, D-015, D-016, D-019 e D-039, que escolheu esta proposta como base e fixou o estado dos ADRs) e o item "Decisão" com data numa ficha de decisão pendente |
| Pendente | DP-*nn*, com recomendação e consequências, na seção 2 do [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md) |
| Lacuna e risco | L-*nn* e RI-*nn*, no mesmo documento |
| Compatibilidade com o legado | a seção "Compatibilidade com o legado" de cada README de domínio e a [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md) |
| Evolução futura | a seção "Evoluções previstas" de cada README de domínio e a [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md) |

## 3. Os 20 entregáveis do mandato

| Nº | Entregável (mandato, seção 13) | Onde está |
|---|---|---|
| 1 | Diagnóstico do legado, com limitações e lacunas | [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md); resumo no [PARECER_RODADA_1.md](PARECER_RODADA_1.md), seção A |
| 2 | Inventário das fontes de dados e seus contratos | [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md) |
| 3 | Matriz de regras de negócio, com identificação e procedência | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) |
| 4 | Modelo conceitual integrado | [MODELO_CONCEITUAL.md](MODELO_CONCEITUAL.md) |
| 5 | Modelo lógico relacional | [MODELO_LOGICO.md](MODELO_LOGICO.md) e o DDL anotado de [ddl/proposta/](ddl/proposta/) |
| 6 | Diagrama ER versionável | [diagramas/](diagramas/README.md), em Mermaid, gerado do esquema |
| 7 | Dicionário de dados | [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md), gerado do DDL |
| 8 | Arquitetura modular, com núcleo e domínios | [ARQUITETURA.md](ARQUITETURA.md) |
| 9 | Extensibilidade, com um serviço futuro hipotético | [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md) e [ddl/simulacao/](ddl/simulacao/) |
| 10 | Evolução do esquema e governança de migrations | [MIGRACOES.md](MIGRACOES.md), [GOVERNANCA.md](GOVERNANCA.md), [ADR-B007](adr/ADR-B007-ddl-anotado-como-fonte.md) e [ADR-B008](adr/ADR-B008-governanca-por-pr-para-o-banco.md) |
| 11 | Proposta de DDL SQLite/D1, sem aplicação | [ddl/proposta/](ddl/proposta/), 18 arquivos |
| 12 | Integridade, idempotência, concorrência e auditoria | [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md) e [contratos/README.md](contratos/README.md) |
| 13 | Integrações com o Google Workspace | [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md) |
| 14 | Migração das planilhas existentes | [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md) |
| 15 | Autenticação e autorização futuras | [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md) |
| 16 | Padrão de documentação das regras e da lógica | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 1; modelo do README de domínio no [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md), seção 4, aplicado nos oito READMEs de [dominios/](#4-mapa-dos-arquivos) |
| 17 | Guia técnico para novos módulos | [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md) |
| 18 | Riscos, dependências e decisões pendentes | [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md) e [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md) |
| 19 | Implementação em pacotes, com critérios de aceite | [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) |
| 20 | Parecer final de arquitetura | [PARECER_RODADA_1.md](PARECER_RODADA_1.md) |

## 4. Mapa dos arquivos

```text
docs/banco/
├── README.md                       este índice
├── PARECER_RODADA_1.md             relatório final A–H e veredito
├── PRINCIPIOS.md                   princípios P1 a P17
├── ARQUITETURA.md                  camadas, 18 módulos, regras de dependência R1 a R5
├── INVENTARIO_LEGADO.md            sistemas, planilhas, leituras e escritas do legado
├── MAPA_DE_DEPENDENCIAS.md         produtores e consumidores; análise de impacto
├── MODELO_CONCEITUAL.md            entidades do negócio
├── MODELO_LOGICO.md                convenções do DDL e por quê
├── DICIONARIO_DE_DADOS.md          gerado: tabelas, colunas, chaves
├── REGRAS_DE_NEGOCIO.md            registro de regras com ID, fonte e confiança
├── INTEGRIDADE_E_CONCORRENCIA.md   unidade de trabalho, idempotência, auditoria, limites do D1
├── AUTENTICACAO_E_PERMISSOES.md    login Google, perfis, operações, atribuições
├── GOVERNANCA.md                   como uma mudança do banco entra
├── EXTENSIBILIDADE.md              teste do serviço hipotético
├── GUIA_NOVO_MODULO.md             os doze passos de um módulo novo
├── MIGRACOES.md                    numeração, ensaio, reconstrução de tabela
├── ESTRATEGIA_MIGRACAO_LEGADO.md   diagnóstico, ensaio, reconciliação e virada
├── INTEGRACOES_GOOGLE.md           adaptador Apps Script, fila e documentos no Drive
├── RISCOS_E_LACUNAS.md             DP-01 a DP-29, L-01 a L-24, RI-01 a RI-17
├── PLANO_IMPLEMENTACAO.md          pacotes P0 a P6 do banco
├── adr/                            ADR-B001 a ADR-B010
├── contratos/                      o que é o contrato de um módulo
├── ddl/proposta/                   18 arquivos, um por módulo
├── ddl/simulacao/                  3 arquivos do teste de extensibilidade
├── diagramas/                      gerado: Mermaid por grupo de módulos
├── dominios/                       um README por domínio (lista abaixo)
└── ferramentas/                    ddl.mjs e o seu README
```

Onde cada um dos 18 módulos está descrito (a coluna `documentacao` de `sis_modulos` aponta o mesmo arquivo, e a ferramenta confere que ele existe):

| Camada | Módulos | Documento |
|---|---|---|
| Núcleo | `ins`, `pes` | [dominios/pessoas/README.md](dominios/pessoas/README.md) |
| Núcleo | `ace` | [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md) |
| Transversal | `sis` | [ARQUITETURA.md](ARQUITETURA.md) |
| Transversal | `aud` | [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md) |
| Transversal | `int`, `doc` | [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md) |
| Transversal | `sol` | [dominios/solicitacoes/README.md](dominios/solicitacoes/README.md) |
| Transversal | `mig` | [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md) |
| Domínio | `exc`, `trp`, `trt` | [dominios/matriculas/README.md](dominios/matriculas/README.md) |
| Domínio | `hab` | [dominios/habilitacoes/README.md](dominios/habilitacoes/README.md) |
| Domínio | `col` | [dominios/colacoes/README.md](dominios/colacoes/README.md) |
| Domínio | `dip` | [dominios/diplomas/README.md](dominios/diplomas/README.md) |
| Domínio | `ec`, `rc` | [dominios/curriculos/README.md](dominios/curriculos/README.md) |
| Domínio | `gh` | [dominios/grade-horaria/README.md](dominios/grade-horaria/README.md) |
| Domínio | `ate` | [dominios/atendimento/README.md](dominios/atendimento/README.md) |

## 5. Conferência

Da raiz do repositório, com Node.js 22.5 ou mais novo e nenhuma dependência:

```text
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs impacto <tabela | módulo | regra | operação>
```

O que cada comando confere, e o que nenhum deles confere, está no [README da ferramenta](ferramentas/README.md). A ferramenta é da documentação: ela não cria banco, não é migration e não acessa a rede.

## 6. Convenções de citação

| Forma | O que é | Definido em |
|---|---|---|
| `XX-Rnn` (por exemplo `GH-R08`) | regra de negócio do módulo XX | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) |
| F01 a F17 | fontes das regras (código, documentação e decisões do legado) | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 2 |
| DP-*nn*, L-*nn*, RI-*nn* | decisão pendente, lacuna, risco | [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md) |
| ADR-B*nnn* | decisão de arquitetura do banco | [adr/](adr/README.md) |
| "princípio P*n*" | princípio, sempre com a palavra "princípio" | [PRINCIPIOS.md](PRINCIPIOS.md) |
| pacote P0 a P6 | pacote de implementação do banco | [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) |
| G-D1-01 a G-D1-03 | portões técnicos do pacote P1 | [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 4 |
| G0, G1, G2 | portões institucionais do segundo parecer | [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 11 |
| C1 a C13 | cenários da ferramenta com dados fictícios | [ferramentas/README.md](ferramentas/README.md) |
| `MODULO.OBJETO.ACAO` | operação ou tipo de tarefa do catálogo | `ace_operacoes` e `int_tipos_tarefa` do DDL |
| D-*nnn* | decisão do responsável no repositório | `Contexto/DECISOES.md` |

- **Os pacotes P0 a P6 são do banco.** As rodadas da frente de interface registradas no Contexto do repositório (D-018 a D-038) usam outra numeração, também começando em P0. Nesta pasta, "pacote P1" é sempre o do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md).
- **Número retirado nunca é reaproveitado**, seja de regra, decisão, lacuna, risco, ADR ou operação.
- **Nada de dado real.** Nenhum documento traz ID de arquivo do Google, e-mail, nome, Nº USP ou segredo. Os exemplos usam dados fictícios, e o endereço de e-mail do Serviço aparece como "endereço institucional do Serviço".
- **Datas** em dd/mm/aaaa; horário de Brasília quando houver hora.

## 7. O que esta pasta não autoriza

Aprovar a proposta não aplica nada. Criar o D1 descartável do pacote P1, aplicar migrations na homologação ou na produção, ligar o login e migrar planilhas são autorizações separadas do responsável, cada uma no seu pacote, e acesso técnico não é autorização para operação remota (decisão D-015 do repositório; [GOVERNANCA.md](GOVERNANCA.md), seção 2).
