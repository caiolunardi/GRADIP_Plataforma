# Rodada 033 — Encerramento da P0 e Mandato 05

**Data** · 16/11/2026  
**Parecer independente** · P0 aprovada com base na entrega `743a406` do PR #13 e no aceite humano registrado na D-039. Próximo pacote é a prova local da P1.  
**Base da arquitetura** · `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`  
**Entrega documental auditada** · `743a406c311c65c085fc40d0fd51a9bc8f36ff15`

## Conferência independente do Mandato 04

Comparei os SHAs completos. A árvore final reconstruída tem o SHA Git `f7b250b3c99d5942c00974b4b804e6e6682afc26`, igual ao publicado. Os 29 arquivos do diff estão em `docs/banco/` e `Contexto/`. A única mudança em arquivo SQL consiste em duas anotações de `06_aud.sql`. As linhas executáveis coincidem em todos os arquivos SQL em `docs/banco/ddl/`. [Entrega do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/Contexto/rodadas/2026-11-16-032-banco-p0-cl4-e-decisoes.md) · [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13)

| Item | Resultado |
|---|---|
| CL-4 / EXC-R07 | **Indiciária.** A revisão localizou o histórico de vários pedidos no formulário do legado. O alcance da evidência ficou explícito e a confirmação com o Serviço de Graduação ficou para o P4 de Exclusão. |
| CL-4 / AUD-R04 | **Parcial.** A equivalência cobre os campos estruturados de identificação em `aud_alteracoes`. Navegação e buscas vão para DP-10 e texto livre para DP-21, com decisão institucional antes do P3. |
| Governança | As decisões da D-039 foram registradas, incluindo a DP-01 e a vigência da autorização na escrita. O índice e as fichas deixam B004 e B007 propostos para o P1 e registram as condições de B003 e B006. A D-040 define a execução remota pelo responsável via Wrangler no PowerShell. |

[Registro de regras](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/REGRAS_DE_NEGOCIO.md) · [Índice de ADRs](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/adr/README.md) · [D-039 e D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/19595db4d8785d8856b30ba67d26c70826021453/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026)

Reexecutei os dois comandos em ambas as árvores, com Node v24.22.1 e SQLite 3.53.4 em memória, usando dados fictícios. Em cada versão, os códigos foram 0 e 0 e o stderr ficou vazio. As saídas coincidiram byte a byte entre as duas versões.

| Verificação | Resultado | SHA-256 do stdout |
|---|---|---|
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | 51 verificações, 15 planos com índice, integridade e chaves estrangeiras conferidas | `90688ec6bbadf5bf32e9a994142ef92b9dc46b6091ef3ddc1b0ee9eac39c0633` |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | Dicionário e 8 diagramas de acordo com o DDL | `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de` |

O B-01 e o B-02 continuam encerrados pela reauditoria de `fb9d607`. A referência correta no caso CC-C2 do comparativo é **I-1**. A observação do log cita I-2, enquanto o parecer e o cronograma registram I-1 corretamente. [Reauditoria do Mandato 02](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_MANDATO_02.md) · [Seção 4 do confronto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#4-a-proposta-do-claude-no-mesmo-nível-de-prova)

**Conclusão.** Os critérios da seção 3 do plano para a P0 estão cumpridos. O próximo ensaio é a P1 local, com o esquema da entrega `743a406` e dados fictícios. [Plano de implementação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#3-pacote-p0-auditoria-independente-e-aprovação)

## Mandato 05 — Prova local de migrations no Cloudflare D1

**Destinatário** · Claude  
**Ponto de partida** · `743a406c311c65c085fc40d0fd51a9bc8f36ff15` do PR #13  
**Entrega** · PR em rascunho com o roteiro reproduzível da P1 local, relatório em `docs/banco/ensaios/P1.md` e registros em `Contexto/`.

Abra uma branch própria a partir do SHA acima. Use a branch `claude/arquitetura-banco-rodada-1` como destino do PR de ensaio para que o diff mostre a prova local. Leia a seção 4 do plano e a seção 8 de `D1_E_MANUTENCAO.md`. Use ambiente local isolado do Wrangler, com dados fictícios. Coloque migrations de ensaio em pasta temporária, ou mantenha os arquivos usados para gerá-las com o roteiro de ensaio. A pasta de migrations de implementação faz parte do P2. [Plano P1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#4-pacote-p1-prova-técnica-do-d1) · [Hipóteses e portões](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/D1_E_MANUTENCAO.md#8-hipóteses-a-verificar-no-p1)

### Provas locais

| Item | O que executar e registrar |
|---|---|
| CL-2, G-D1-03, H-P1-03 | Aplique o esquema da proposta em D1 local pelo caminho `wrangler d1 migrations apply --local`. Verifique a carga com comentários após o `;` e, se exigido, repita em base limpa com os comentários reposicionados. Documente a diferença e demonstre equivalência do SQL executável. Confirme os objetos de esquema, `integrity_check` e `foreign_key_check`. |
| G-D1-03, H-P1-04 | Reexecute os casos C1 a C13 e confronte o resultado com a ferramenta SQLite. Use o binding local do D1 para os casos que dependem de `DB.batch()`, mantendo explícitas as adaptações de parâmetros e tipos. Identifique qualquer caso pendente de adaptação e a causa. |
| G-D1-01 | Verifique rollback de um batch com falha, leitura do estado durante o batch e consistência do instante de decisão do banco na autorização e na classificação. Inclua os controles de vigência de sessão e atribuição, a medição do relógio prevista no plano e a limpeza dos registros transitórios. |
| G-D1-02, H-P1-05 | Aplique uma migration descartável que falhe ao final e compare esquema, registros e histórico de migrations com o estado anterior. Faça a reconstrução da tabela referenciada do cenário C8d como migration e confira as referências. |
| H-P1-06 | Confira a ordem de aplicação e os registros em `d1_migrations`. Teste uma reaplicação e o caso de uma migration de numeração menor introduzida depois. Faça a prova local do controle de versão e checksum com os insumos de ensaio, deixando a implementação definitiva de I-3 para o P2. |
| DN-2 e DN-3 | Ensaie o registro de `NEGADO` e de `CONFLITO` no mesmo batch da tentativa. Confira o instante de decisão, o evento correspondente e a preservação dos dados de negócio. Se a prova exigir um segundo batch, descreva o caso e a janela em que a trilha pode se perder. |

### Entrega e aceite da parte local

- Registre o SHA de partida e o final, as versões efetivas de Node e Wrangler, a configuração de ensaio e os comandos para rodar de novo em checkout limpo. Inclua a matriz de resultados por portão com logs ou saídas que permitam conferir cada conclusão.
- Compare a prova local com os critérios da seção 4 do plano. Registre as diferenças e o efeito sobre ADR-B004, ADR-B007 e CL-2. Se houver portão local que falhe, documente a alternativa com a evidência correspondente.
- Atualize `Contexto/ATUAL.md` e registre a rodada em `Contexto/rodadas/`. Entregue o PR em rascunho para reexecução independente.

A P1 completa inclui D1 remoto descartável, medições de custo e recuperação. Essa parte segue o plano e a autorização própria. A D-040 atribui a execução remota ao responsável no PowerShell, com o comando conferido após a auditoria local. [D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/19595db4d8785d8856b30ba67d26c70826021453/Contexto/DECISOES.md#d-040--execução-das-migrations-d1-16112026)
