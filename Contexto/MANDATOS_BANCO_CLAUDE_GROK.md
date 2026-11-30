# Mandatos em andamento — Claude e Grok: arquitetura de banco GRADIP

**Corte documental:** 13/11/2026. Registro de instruções e acompanhamento, **não** um parecer técnico. **Fonte autoritativa do que foi efetivamente produzido:** GitHub em cada branch, seus checkpoints, DDL e provas.

## A. Diretrizes idênticas aplicáveis aos dois agentes

- Investigar profundamente o legado operacional em `caiolunardi/Sistemas_IPUSP_GoogleScript` e a arquitetura de destino em `caiolunardi/GRADIP_Plataforma`.
- Fazer engenharia reversa de **11 diretórios GAS** e de seus gerenciadores complementares, documentação e pastas compartilhadas; identificar o que está fora do Git como **lacuna**, não inventar código.
- Inventariar planilhas/abas/colunas/ID_INDEX, papéis de leitura/escrita, vínculos, estados, regras, documentos, Drive/Docs/Gmail, Júpiter e auditoria da Grade Horária. Modelar entidades/invariantes, não copiar planilhas mecanicamente.
- Entregar arquitetura **extensível**, novas aplicações sem remodelar núcleo, nomes canônicos, PK/FK/UNIQUE/CHECK, índices, contratos por domínio, autenticação Google validada em backend, autorização por perfil/recurso/operação, separação pessoa/vínculo/conta, integração por adaptadores/filas, migração rastreável/retomável.
- Auditoria transversal confiável: quem, quando, quê, resultado, antes/depois minimizado, correlação, retenção/integridade, autorização de leitura e gravação atômica com mudanças de negócio. Comparar com auditoria GAS existente; não pressupor que cadeia de hash ou D1 já estejam operando.
- DDL SQL **propositivo**, dicionário, diagramas, ADRs, testes negativos e de extensão, resultados reproduzíveis. Teste SQLite local ≠ prova do Worker D1 remoto.
- Foco na infraestrutura Cloudflare **Workers + D1 Free** por restrição financeira, com PostgreSQL/Supabase como comparador rigoroso; CPU Workers Free, consultas, storage, backups, localização/transferência internacional, custos e limites devem ser **verificados e medidos**, não presumidos. Não escolher serviço pago automaticamente.
- **Nenhum dado real, planilha real, deploy, migration remota, OAuth novo, publicação de app ou alteração de main** sem autorização humana específica.
- Trabalhar em branch independente e entregar documentação completa, verificações, decisões pendentes e PR **sem merge**, com contexto recuperável.

## B. Mandato Claude — arquitetura D1 atual

**Branch:** `claude/arquitetura-banco-rodada-1`  
**SHA observado em 13/11:** `4b9227bc394eac094479c0696edaebf8b7c06702`.  
**Pasta de trabalho:** `docs/banco/` na branch.

O Claude foi encarregado de construir um **plano de arquitetura relacional D1** do GRADIP completo e auditável. Documentou propostas de princípios, invenção de entidades e regras, relações, DDL por família, decisão de escritor único, uso de batch atômico, auditoria de só acréscimo, extensão por novos módulos, migrações e integração Google. Sua documentação contém decisões numeradas DP, riscos RI e lacunas L.

**Instruções humanas mais recentes, transmitidas ao Claude no chat externo conforme relato do responsável:**
- **“Fica o D1, no plano Free: termino a rodada nele e registro no parecer a comparação com o Supabase e o limite de 10 ms de CPU como risco a medir no P1.”**
- **“Free ou Paid continua em aberto na DP-16, para decidir pelas medições.”**
- Concluir relatório final, índice de documentação/banco e conferência da ferramenta; comparar com prévias recentes da `main` (grades anteriores, Grade pública ao vivo/publicada e fluxo departamental como **extensão**, evitando afirmar que preview está funcional).
- Não converter proposta em implantação. O próprio `docs/banco/PLANO_IMPLEMENTACAO.md` coloca **P0 auditoria/aceite → P1 prova técnica D1 → P2 migrations núcleo → P3 acesso/adaptador → P4 módulo com fictícios → P5 migração ensaiada → P6 virada de produção**. Cada pacote tem autorizações separadas.

**Estado reconhecido:** limite de uso atingido no Claude; screenshot mostrou retomada prevista **domingo 15/11/2026 09:00**, sem prova de que retomou. Em 13/11, no GitHub, havia branch/proposta, mas **nenhum PR aberto**, nem parecer final independente/auditoria de aceitação.

**Estado em 15/11/2026, registrado pelo Claude na branch:** a rodada retomou às 09h e foi concluída. PR [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho e **sem merge**; parecer final em `docs/banco/PARECER_RODADA_1.md` (commit `1ca8cd8`; links das fontes oficiais e datas em `92d391a`); veredito do autor **APTA COM RESSALVAS**: pronta para a auditoria do P0, não para implementação; ferramenta de conferência sem nenhum problema. As propostas dos PRs #1 e #11 não foram lidas. Detalhes na [rodada 026](rodadas/2026-11-15-026-arquitetura-banco-rodada-1.md).

**Mandato 01 da P0, 15/11/2026, registrado pelo Claude na branch:** a auditoria independente (PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15)) não aprovou a P0 sobre `0bfa1b9`, com o bloqueante B-01 (concessão de acesso fora do predicado da escrita) e a pendência B-02 (reexecução da ferramenta pelo auditor). O responsável mandou corrigir o B-01 no PR #13 ([mandato 01](https://github.com/caiolunardi/GRADIP_Plataforma/blob/faf19ce9ab99456a4aa614d812c1b9197c38f606/Contexto/rodadas/2026-11-15-banco-p0-mandato-01-b01.md)). Correção em `892b2b2` e `ee9f299`: a autorização entrou na marca da unidade de trabalho (ACE-R09, proposta; ADR-B004 revisto, continua PROPOSTO), com os cenários C12a a C12l e C3c; DDL sem mudança. O PR continua em rascunho e sem merge, e o aceite depende de nova revisão independente e da decisão do responsável. Detalhes na [rodada 027](rodadas/2026-11-15-027-banco-p0-b01-corrigido.md).

**Mandato 02 da P0, 15/11/2026, registrado pelo Claude na branch:** a reauditoria do PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15) encerrou o B-02 para `0bfa1b9` e `a5e58d5` e deixou aberto um resíduo do B-01: a vigência da atribuição e a expiração da sessão eram comparadas com a hora capturada pelo Worker antes do batch. O responsável mandou corrigir a partir de `a5e58d5` ([mandato 02](https://github.com/caiolunardi/GRADIP_Plataforma/blob/89f8492bc69c6d74d714f5c8bf71b1bfc5ce5c1e/Contexto/rodadas/2026-11-15-banco-p0-mandato-02-vigencia.md)). Correção em `17d3b7d`, sobre a base `a5e58d5`: a primeira instrução do batch lê o instante da decisão no relógio do banco, a guarda só admite a marca se a autorização vale nesse instante (início inclusivo; fim e expiração exclusivos), e a classificação, as datas gravadas e a recusa usam o mesmo instante (ACE-R09 revista; ADR-B004 revisto, continua PROPOSTO; coluna `admitida` na marca). Cenários C13a a C13h, com relógio controlado só no banco de teste; ferramenta com código 0 e 0 (51 verificações, 15 planos). O PR continua em rascunho e sem merge; o aceite depende de nova revisão independente e da decisão do responsável. Detalhes na [rodada 028](rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md).

**Mandato 04 da P0, 16/11/2026, registrado pelo Claude na branch:** o confronto das três propostas (mandato 03, PR [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18)) recomendou a base Claude `fb9d607`. Depois da revisão independente, o responsável aceitou a recomendação ([D-039](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026), no PR #15) e mandou aplicar a correção CL-4 e registrar as decisões da P0 no PR #13 ([mandato 04](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/rodadas/2026-11-16-031-banco-p0-aceite-e-mandato-04.md)). Documentação em `72a9797`, sobre a partida `fb9d607`: `EXC-R07` com confiança Indiciária e `AUD-R04` com confiança Parcial e escopo delimitado, com as referências alinhadas; princípios adotados, DP-01 fechada, oito ADRs aprovados (B003 com a CL-3 e B006 com a I-4) e B004 e B007 propostos até o P1; ACE-R09 decidida; Trancamento Total como primeiro piloto de escrita; marcos de P1 a P4. O DDL mudou só em comentário; ferramenta com código 0 e 0 (51 verificações, 15 planos). O PR continua em rascunho e sem merge, para a conferência independente do SHA final. Detalhes na [rodada 032](rodadas/2026-11-16-032-banco-p0-cl4-e-decisoes.md).

**Mandato 05 (P1 local), 16/11/2026, registrado pelo Claude na branch do ensaio:** com a P0 aprovada em `743a406` (rodada 033, PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15)), o responsável mandou provar o esquema como migrations no D1 local via Wrangler, com dados fictícios, e conferir a aplicação, o rollback e o registro de recusas e conflitos ([mandato 05](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0dcb73b734449c534a3a195c23ab50b3b198005f/Contexto/rodadas/2026-11-16-033-banco-p0-encerramento-e-mandato-05.md)). Entrega no PR de ensaio [#19](https://github.com/caiolunardi/GRADIP_Plataforma/pull/19), rascunho e sem merge, da branch `claude/p1-ensaio-local-d1` para a do PR #13: relatório `docs/banco/ensaios/P1.md`, roteiro reproduzível e saídas em `f98b04c`, sobre a partida `743a406`. Os portões locais passaram (41 de 41 itens); ADR-B004 e ADR-B007 continuam PROPOSTOS até a parte remota, e a parte remota só começa com autorização específica (D-040). Detalhes na [rodada 034](rodadas/2026-11-16-034-banco-p1-local-mandato-05.md).

**Mandato 06 (preparação da prova remota do P1), 16/11/2026, registrado pelo Claude na branch do ensaio:** depois da auditoria da P1 local (rodada 035), o responsável mandou preparar e testar localmente o roteiro PowerShell da prova remota, a partir de `e50aa5b`. Entrega no PR de ensaio [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), rascunho e sem merge, da branch `claude/p1-prova-remota` para a do PR #19. O pacote traz o relatório `docs/banco/ensaios/P1_REMOTO.md`, o roteiro e a matriz remota em `docs/banco/ensaios/p1-remoto/` e as três correções da auditoria em `p1-local/` (`4c57bf3687e950a7d57b3826194468a9051241b3`). Só preparação: o modo remoto é do responsável, depois da auditoria, do G0 e da autorização própria (D-040). Detalhes na [rodada 036](rodadas/2026-11-16-036-banco-p1-prova-remota-mandato-06.md).

**Mandato 07 (correção do roteiro remoto do P1), 16/11/2026, registrado pelo Claude na branch do ensaio:** depois da auditoria do roteiro (rodada 037), o responsável mandou corrigir a conferência da conta e do UUID, a reconfirmação do alvo e a prova do Time Travel, e provar os controles localmente com respostas fictícias do Wrangler, a partir de `2655abb`. Entrega no mesmo PR [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), rascunho e sem merge. As correções estão em `0341563` e `10d3ab7`, e o relatório na seção 17 do `P1_REMOTO.md`. Controles 32 de 32, ensaio local 41 de 41 e matriz do roteiro 55 de 55. O modo remoto continua com o responsável (D-040). Detalhes na [rodada 038](rodadas/2026-11-16-038-banco-p1-mandato-07-roteiro-remoto-corrigido.md).

**Mandato 08 (P2 local), 17/11/2026, registrado pelo Claude na branch da entrega:** com o P1 aceito pela D-041 ([rodada 046](rodadas/2026-11-17-046-banco-p1-aceite-e-mandato-08.md)), o responsável mandou preparar e validar localmente as migrations `0001` a `0008`, a unidade de trabalho em batch e as verificações automatizadas, a partir de `6828248`, num D1 local vazio, com dados fictícios. Entrega em PR rascunho e sem merge, da branch `claude/p2-migrations-nucleo` para `audit/p1-retomada-binding-20261116`; relatório em `docs/banco/ensaios/P2.md` e registro na [rodada 047](rodadas/2026-11-17-047-banco-p2-local-mandato-08.md).

**Nota de proveniência:** isto reconstrói o pedido/escopo de conversas e documentos existentes; **não é transcrição literal integral** do mandato original do Claude. Quando retomar, seguir documentos da própria branch e a mensagem original do agente quando disponível.

## C. Mandato Grok Bot — segunda opinião e proposta independente

**Branch:** `grok/arquitetura-banco-independente`  
**SHA observado em 13/11:** `6cc7ba7c118a052fef8d2d0adab92759aa5ac53e`.  
**Pasta de trabalho:** `docs/banco-grok/`.

**Pedido transmitido ao Grok:** trabalhar em **nível máximo de esforço**, investigar tudo o que se sabe do funcionamento dos GAS/planilhas/documentação, desenvolver arquitetura independente de D1/SQLite e comparar Supabase/PostgreSQL; não economizar esforço nem saltar processos. **Primeiro construir projeto próprio sem ler a proposta Claude**, gravar checkpoint e SHA; **somente depois** ler a branch do Claude, produzir confronto adversarial com provas e recomendações.

**Fases determinadas ao Grok:**
1. Reconhecimento de repos, docs, módulos e estados.
2. Engenharia reversa de 11 apps, integrações, planilhas, IDs e leituras/escritas.
3. Catálogo rastreável de regras de negócio, com fonte e grau de certeza.
4. Modelagem independente e princípios, com extensibilidade não artificial.
5. Modelagem física DDL/dicionário/diagramas/contratos.
6. Testes sintéticos de integridade, rollback, idempotência, concorrência e adição de novo módulo.
7. Segurança, auditoria, contratos de integração Workspace, migração e governança.
8. **Comparação adversarial com a proposta Claude só após registrar baseline própria**.
9. Parecer final, bloqueadores, decisões pendentes e plano de implementação.
10. Entrega organizada por commit e **PR de revisão, sem merge**.

**Entregáveis A–N exigidos:** inventário; regras; arquitetura; modelos conceitual/lógico; dicionário; DDL; verificações; segurança/auditoria; integração/migração; extensibilidade; comparação independente; riscos/decisões; plano; relatório executivo.

**Restrições:** nunca tocar em main, branch Claude, cloud remota, Apps Script de produção ou dados reais; criar apenas branch e testes sintéticos/SQL propositivo.

**Estado em GitHub observado em 13/11:** `docs/banco-grok/CHECKPOINTS.md` relata fases 1–7 e baseline independente registrado em SHA `fa92f92317bd5841fc1d6f5b05430e2ebf8ca7ea`. `G_VERIFICACOES.md` reporta 51/51 testes SQLite local e verificações Miniflare D1 local. **São relatórios do autor, não auditoria independente.** Nenhum PR aberto identificado na consulta. Verificar existência e aceite dos arquivos de fases 8–10 e resultados de testes completos antes de considerar encerrado.

## D. Quando ambos entregarem

1. Congelar SHA de cada proposta e verificar se os arquivos finais e testes estão presentes.
2. Auditar **independentemente** os fatos do legado, regras administrativas, invariantes, esquema/DDL, migração, privacidade e permissões, auditoria atômica, integrações, estimativas de limite D1/CPU/custo, documentação e extensibilidade.
3. Avaliar lacunas de código/planilhas **não acessíveis** sem inferir dados reais; registrar bloqueios.
4. Confrontar divergências com tabelas de decisão e provas, sem aceitar autoridade de um agente por nome.
5. Responsável aprova arquitetura e decisões pendentes no **P0**; P1 de testes reais somente após autorização específica. Nada do SQL em produção na presente rodada.

**Referências na própria plataforma:** [handoff](HANDOFF_2026-11-13.md), [ATUAL](ATUAL.md), [DECISOES](DECISOES.md), [PENDENCIAS](PENDENCIAS.md).