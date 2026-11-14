# P5 — Autorrevisão adversarial: riscos de generalização e alegações

**Estado:** AUTORREVISÃO DO AUTOR, **NÃO** revisão independente. **Material confrontado:** Context LUX 1.0 ratificada (`1bf1b6b`), P0 CFUX 001–036, código/relatórios GRADIP P1–P4, design system GAS e referências oficiais W3C/OWASP. Identificador de análise `P5-ADV-01–15`. Cada controle requer segunda opinião se a proposta for adotada centralmente.

| ID | Pergunta adversarial | Risco se ignorada | Tratamento aplicado | Residual |
|---|---|---|---|---|
| ADV-01 | Estamos renomeando exigência LUX existente como regra “nova”? | Inflar norma e gerar duplicação | RC-01–12 **B**, já ligadas a LUX; só C01/C02 aparecem como candidatas | Revisão editorial externa |
| ADV-02 | `esc()` do GRADIP sanitiza URLs, CSS e JS? | XSS e falsa garantia | RC-01 limita a texto/atributo HTML entre aspas; URL tem política distinta | Sem pentest de outro projeto |
| ADV-03 | `aria-modal=true` garante fundo inerte? | Teclado escapa | RC-03 exige inércia real, trap e retorno | AT em combinações de sistema |
| ADV-04 | Roving tabindex basta para Tabs? | Painel órfão / navegação inconsistente | RC-04 requer vínculo 1:1, ativação e keyboard APG | Outros frameworks sem prova |
| ADV-05 | Toast é suficiente para erro de campo? | Mensagem desaparece sem remediação | RC-05/06 exigem feedback persistente associado | AT não executado na P5 |
| ADV-06 | `contain:layout paint` pode ser imposto a toda tabela? | Clipping de foco, tooltip, sticky, impressão | RC-07 diz explicitamente que foi solução **local** | Piloto de alternativa pendente |
| ADV-07 | 286 testes Chromium significam conformidade WCAG? | Certificação indevida | RC-12 e matriz separam axe/manual/AT | Não houve avaliação assistiva granular |
| ADV-08 | Benchmark de 5000 itens DOM prova tempo de Grade real? | Performance fictícia | RC-12 marca DOM sintético, não campo | Medição real fora da P5 |
| ADV-09 | F05 verde encerra todos os componentes relacionados? | Regressão oculta | RC-10/12 citam os 27 FAIL que só a matriz detectou | Novos consumidores exigem amostra |
| ADV-10 | CFUX-015 autoriza divulgar dados em todo produto? | Exposição indevida | RC-11 restringe autorização ao GRADIP e à declaração do responsável | Documento institucional externo não anexado |
| ADV-11 | `main` atual significa Worker Cloudflare P4 atualizado? | Público vê versão antiga | RC-09 exige hash/artefato servido; nenhum deploy P4 afirmado | Release Cloudflare separado |
| ADV-12 | SemVer deve ser norma universal para todo componente? | Burocracia para apps sem biblioteca distribuída | C02 **adiada**, só se houver dois consumidores independentes | Gatilho futuro |
| ADV-13 | CSP `default-src 'self'` funciona sem quebra em Google Sites, Workers e GAS? | Quebra iframe, script, login | C01 exige inventário e compatibilidade; não copia headers cegamente | Teste HTTP por plataforma pendente |
| ADV-14 | A P5 pode alterar a norma ratificada apenas porque teve bons testes? | Mudança de autoridade sem aprovação | Context PR **só proposta**, sem tocar `FRONTEND_UX_STANDARD.md` ou `release.json` | Decisão humana futura |
| ADV-15 | Há uma prova de portabilidade para Hermes/HKE/Licita? | Presunção de validação interproduto | Não foram alterados/auditados; solicitar piloto sintético ou segundo consumidor | **Pendente, não aprovado** |

## Achados metodológicos

**A-01 — Texto do P0 ainda era proposta.** O `BACKLOG_PRIORIZADO` foi usado como origem de hipótese. A autoridade da LUX vem somente de `Context@1bf1b6b` ratificada. O fato de P1–P4 terem sido executadas posteriormente não aprova automaticamente o parecer P0 inteiro.

**A-02 — Mistura de provas na matriz original.** 36 CFUX incluem fatos do código, relatos de browser, avaliação parcial, risco condicional e recomendações de produto; a P5 preserva grau e evita “36 bugs corrigidos” ou “36 normas novas”.

**A-03 — Ausência de prova de leitor de tela granular.** O responsável deu aceite humano agrupado da P4 e destacou o zoom; é suficiente para registrar aquele aceite técnico com ressalva, não para dizer que NVDA/Firefox e VoiceOver/Safari foram executados individualmente.

**A-04 — Lockfile e proveniência de release.** `P4-005/CFUX-018` não estão automaticamente resolvidos pelos três builds. Exigir `npm ci` sem lockfile real quebraria o projeto; RC-09 orienta criar/revisar lockfile genuíno **no produto e em mandato próprio**.

**A-05 — Dupla autoridade de design system.** O GRADIP UI/GAS já documenta 15 receitas específicas e tokens de marca. Transferir seus seletor CSS e preferência de tema ao Context criaria dependência inadequada. P5 descreve invariantes e testes, não copia identidade.

**A-06 — Proposta C01 tem risco de compatibilidade.** Uma CSP estrita/`frame-ancestors 'none'` pode quebrar embedding legítimo e fluxos de autenticação; o valor de cada header é decisão por produto. A P5 só recomenda cláusula condicional com testes e exceções, não fornece arquivo de configuração pronto para deploy.

## Limites da própria autorrevisão

A análise acima foi produzida pelo mesmo executor das receitas. **Não** é “auditoria independente”. Nenhum piloto de implementação, segundo ambiente, teste HTTP/segurança, tool NVDA/VoiceOver, ou comparação de renderização em outro produto foi executado nesta P5. Um revisor independente deve examinar os 15 achados e tentar refutar as conclusões, especialmente C01 e o custo das receitas antes da adoção central.

## Veredito provisório do autor

- **Aceitável para PR de proposta:** dossiê, 12 receitas, matriz de testes proporcional, C01/C02 como decisões futuras.
- **Não aceitável como ratificação/adoção generalizada ainda:** sem revisão independente e decisão explícita de metodologia.
- **Não altera status da P4:** P4 técnica integrada, não confundir com publicação Cloudflare.
