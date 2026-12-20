# R — Comparativo adversarial, produzido após checkpoint independente

**Sequência comprovável:** primeiro commit independente 42e13928dabb95753999acbbc06393f73235ab19. Pacote local de 28 arquivos SHA-256 agregado 88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302. Só depois desses registros, consultas a Claude e Grok.

**Fontes da fase II:** claude/arquitetura-banco-rodada-1 (4b9227bc394eac094479c0696edaebf8b7c06702), grok/arquitetura-banco-independente (1e6297bf4290071979ab0407c38d3e238af6b0c3); pastas docs/banco/ e docs/banco-grok/ dos respectivos branches. Este arquivo é síntese do R_COMPARATIVO.md detalhado entregue em ZIP, ainda não sincronizado.

| Tema | Claude | Grok | ChatGPT independente | Juízo |
|---|---|---|---|---|
| Cobertura | 103 tabelas reportadas; domínios acadêmicos e diplomas extensos | 76 tabelas, 95 regras, 23 fichas de planilha reportadas | 37 tabelas-base, 24 regras documentadas | ChatGPT menos completo; números não equivalem a qualidade |
| Autorização | predominante pré-batch, janela TOCTOU | asserção dentro do batch e D1 local | trigger de grant atualizado para solicitações SQLite | Grok mais forte no D1; nenhuma alternativa comprovou Worker/IDOR |
| Workflow | estados com comportamento no código | catálogo de tipos/transições como guarda SQL | CHECK de tipo e estados fixos | Conciliar guardas Grok com domínio Claude; ChatGPT ainda rígido |
| Dados sensíveis | isolamento de texto N3 em tabela própria | conteúdo versionado JSON e hashes | notas no pedido, sem segregação | Mudar ChatGPT; hash simples não protege valores de baixa entropia |
| Auditoria | evento, marca anti-replay, ferramentas governança | 156 gatilhos, selo encadeado local | triggers locais atomicidade, sem selo | Todos sem WORM institucional; Grok exige controle de complexidade |
| Testes | SQLite 30 cenários relatados; 8/8 D1 local feitos pelo Grok sobre o DDL Claude | 51/51 SQLite e 12/12 D1 Miniflare relatados | 36/36 SQLite antes + 10/10 após, zero D1 | Maior prova D1 local relatada do Grok, sem medição real remota |
| Migrations | C9 demonstra falha rebuild pai com FK | faltou ensaio de rebuild | rebuild de tabela-folha, falha pai explicitada | Reproduzir antes de migrations destrutivas |
| Extensibilidade | módulo hipotético acoplado a solicitações | módulo de reserva usando o motor genérico | módulo separado de reservas sem modificar núcleo | Teste de extensibilidade ChatGPT é parcial |

## Achados adversariais

**Claude:** conferência de acesso antes do batch pode deixar revogação em corrida; replay de marcador de execução já levou a erro de duplicação C1c antes da correção; negativa em segundo batch pode não ser auditada; volume de tabelas impõe implementação faseada.

**Grok:** 156 gatilhos elevam custo de evolução e portabilidade; ordem das asserções criou falso NAO_AUTORIZADO antes da correção; hash de valor restrito não garante anonimização; faltou prova de rebuild FK; preços e cota de ~1000 pedidos/dia derivam da DDL Grok e são inválidos como medição da carga real IPUSP.

**ChatGPT:** insuficiente para equivalência curricular/diplomas, falta política de leitura e de identidade, prova D1 e proteção N3; SQL inicial permite duplicatas por UNIQUE com NULL e associações indevidas de pasta/documento. Complemento pós-confronto 005, separado do baseline, teve 10/10 testes locais, sem D1.

## Decisão provisória

Não mesclar mecanicamente os schemas. Usar Claude como referência de domínio e segregação de dados sensíveis; Grok como referência de autorização dentro do batch, tipagem de conflito e provas D1; ChatGPT como protótipo de núcleo enxuto. Criar schema consolidado somente com oráculos funcionais do legado, provas D1/API, migração, backup e aceite institucional sobre LGPD, jurisdição, retenção e identidade de egressos. **Nenhuma opção está pronta para produção.**