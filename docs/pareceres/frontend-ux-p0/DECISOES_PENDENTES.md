# Decisões humanas necessárias após o parecer P0

**Nenhuma decisão abaixo está tomada por este parecer**. Conclusão técnica ≠ aprovação para editar código, publicar Worker ou atualizar método. Cada ponto deve virar decisão versionada no contexto operacional GRADIP, depois do aceite; só os que alteram método vão ao repositório Context.

| ID | Decisão solicitada | Opções relevantes | Recomendação técnica P0 | Efeito/limite |
|---|---|---|---|---|
| DP-FUX-01 | Aceitar o parecer consolidado como base de planejamento P1? | aceitar com ressalvas; solicitar revisão de itens CFUX; rejeitar/aguardar prova | aceitar **apenas como documento de diagnóstico**, sem homologação | PR de P0 continua em rascunho até revisão |
| DP-FUX-02 | Aprovar estratégia tecnológica de partida? | A com disciplina B; B ampliado desde início; C framework | A + contratos, testes e modularização pontual; reavaliar biblioteca/tipos por gatilho | nenhuma migração ou dependência autorizada automaticamente |
| DP-FUX-03 | Qual política para nomes de docentes e oferta 2027/1 em beta público? | somente fictícios; dados acadêmicos selecionados com autorização; acesso restrito; suspender exposição enquanto avalia | **confirmar autorização institucional explicitamente antes de novas publicações; não inferir que planilha fornecida significa permissão de publicação** | governança e eventual correção em PR/deploy separados; sem exposição de nomes neste parecer |
| DP-FUX-04 | Aceitar ou rejeitar gradientes/glow/scale na Grade e Auditoria? | manter como exceção local versionada; adequar ao design system; aprovar revisão do próprio DS em outro mandato | manter decisão visual em aberto; não alterar o design system universal nem local sem aceite | CFUX-027/036; a11y/contraste independe de glow |
| DP-FUX-05 | Política de render e DOM/estado para P1? | manter string templating com escaping por padrão; DOM APIs; biblioteca leve | provar utilitário seguro e lifecycle mínimo antes de nova dependência | CFUX-001/012/013 |
| DP-FUX-06 | Como identificar build publicado de cada Worker? | SHA no HTML/metadado visível; endpoint/manifest estático; check de release | manifesto rastreável e verificação pós-deploy, sem exibir segredos | CFUX-018, não exige backend funcional |
| DP-FUX-07 | Qual profundidade de testes/CI para beta visual? | baseline simples em PR; abrangência proporcional ao risco; CI pesado | unit contratos + keyboard/axe nas primitivos e 7 larguras antes de P2; demais como gates progressivos | D-002 permitia fluxo leve na main; eventual revisão da política Git exige decisão |
| DP-FUX-08 | Mensagens de simulação devem validar campos? | prévia sem validação; semântica de obrigatoriedade e erro ilustrativo; validação simplificada | manter honestidade "não enviado", simular erro apenas para demonstrar UX, não fingir regra acadêmica | CFUX-005/006 e integração de backend futura |
| DP-FUX-09 | Navegação pelo modo Abas usa details nativo ou popover controlado? | details nativo sem Escape obrigatório; popover com contrato de fechamento e foco | manter semântica nativa enquanto não houver necessidade de popup real; resolver rótulo/current e mobile | CFUX-024; Grok GUX-042 não é automaticamente não conformidade |
| DP-FUX-10 | A Grade muda automaticamente visualização quando viewport muda? | manter escolha do usuário; adaptar somente default inicial sem escolha; trocar ao redimensionar | priorizar escolha explícita do usuário e legibilidade, validar 320/400% | CFUX-029; Grok GUX-043 reclassificado |
| DP-FUX-11 | Estado da Grade/filtros deve ser compartilhável por URL? | nenhum; somente filtros não sensíveis; todos com redaction | decidir casos de uso antes de persistir, jamais incluir PII ou protocolo confidencial em URL | CFUX-022; LUX-082 |
| DP-FUX-12 | Qual cronograma P1–P5 e quem aprova release? | aprovar ondas; modificar prioridades; pedir orçamento/testes | primeiro P1 contratos/CI, P2 componentes, P3 páginas, P4 jornadas, P5 método | separação inequívoca de aprovação, merge e publicação |
| DP-FUX-13 | Reader testing e usuários representativos? | laboratório controlado; somente técnico; com estudantes/servidores mediante governança | testar ao menos NVDA+Firefox e VoiceOver+Safari antes de alegação de conformidade; usuários representativos quando viável | sem PII e com consentimento institucional |
| DP-FUX-14 | Normas novas versus receitas? | receitas de construção sob LUX existente; novas regras em P5; nenhuma mudança | ênfase em receitas; candidatas novas só com lacuna inequívoca | Context continua inalterado nesta P0 |

## Distinção de autoridade

- **Decisão do produto**: política de beta, permissões futuras, publicação Cloudflare, variações do design system GRADIP e aprovação de implementações. Registrar no GRADIP quando aprovado.
- **Decisão metodológica**: alterações LUX, gates/release, regras de construção universais. Decidir em P5 separada e versionar em `caiolunardi/Context`.
- **Segurança e dados reais**: presença do valor na planilha ou no código **não equivale** à autorização para divulgar. Uma autorização de acesso técnico também não autoriza deploy.
- **Comparação de arquiteturas do banco**: conduzida em outra frente; aqui no máximo são declarados contratos futuros, sem modelagem D1/migration/OAuth.

## Próximo ato legítimo

Revisar PR de P0 e registrar aceite, ressalvas e opções DP-FUX-* pelo responsável humano. Somente após isso abrir mandato P1 separado; qualquer remoção de dado do beta ou ajuste de HTTP deve ter autorização operacional explícita e plano de reversão.
