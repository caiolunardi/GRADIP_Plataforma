# Tokens V3, paleta e provas de contraste

## Contrato de origem

Os tokens V3 são **aliases semânticos**, não uma segunda paleta. Estão em `src/design/v3-tokens.css` e apontam para os valores institucionais existentes de `src/design/legacy-theme.css`. O seletor `:root[data-theme="dark"]` altera o tema do legado; não duplicamos DOM, logos ou estado.

| Token V3 | Origem / valor | Uso previsto |
|---|---|---|
| `--v3-canvas` | `--gradip-bg` | plano geral de página |
| `--v3-paper` | `--gradip-surface` | cards e painéis |
| `--v3-paper-raised` | `--gradip-surface-elevated` | modal |
| `--v3-paper-muted` | `--gradip-surface-2` | tabelas, áreas auxiliares |
| `--v3-ink` | `--gradip-text` | conteúdo principal |
| `--v3-ink-secondary` | `--gradip-text-muted` | apoio e explicação |
| `--v3-outline` | `--gradip-border` | separador sem papel interativo |
| `--v3-outline-control` | `--gradip-border-strong` | borda importante de controle |
| `--v3-accent` | `--gradip-primary` | botão primário, marca funcional |
| `--v3-accent-strong` | `--gradip-link-hover` | ênfase de interação |
| `--v3-accent-on` | `--gradip-on-primary` | texto sobre CTA |
| `--v3-accent-soft` | `--gradip-info-bg` | seleção contextual |
| `--v3-accent-outline` | `--gradip-info-border` | contorno suave |
| `--v3-focus` | `--gradip-focus` | anel de foco |
| `--v3-affirm` | `--gradip-success` | êxito semântico |
| `--v3-caution` | `--gradip-warning` | atenção |
| `--v3-critical` | `--gradip-danger` | erro/ação irreversível |

### Dimensão e ritmo

- Tipografia: `--v3-font` usa system-ui / Segoe UI / Arial (sem download e sem rastreio de fonte). Base `--v3-font-md:15px` e line-height de shell `1.58`.
- Espaçamento: 4, 8, 12, 16, 20, 24, 32, 40 e 48px; tokens `--v3-s1` a `--v3-s9`.
- Raios: 6, 9, 12, 16, 20px; `--v3-r-xs` a `--v3-r-xl`.
- Controle principal: `--v3-control-height:44px`. Área visível ainda deve ser testada quando ícone/ação for muito estreito.
- Largura máxima: `--v3-max-content:1376px`; rail desktop `--v3-rail-width:258px` e 232px em telas intermediárias.
- Elevação: `--v3-shadow-rest` é leve no claro e praticamente inexistente no escuro. Modal usa `--v3-shadow-raised`. Sombra nunca comunica estado de validação/seleção sozinha.
- Transições: 120–180ms, com tratamento `prefers-reduced-motion`; animações específicas da Grade não são reescritas pela P3.5.

## Contraste de pares calculados da paleta real

A seguir, cálculo matemático de luminância sRGB segundo WCAG, **a partir dos valores hexadecimais de `legacy-theme.css` lidos em 13/11/2026**. O alvo de texto normal é ≥4,5:1, e o de elementos não textuais relevantes costuma ser 3:1 quando o critério WCAG se aplica.

| Par de tokens / contexto | Claro | Escuro | Resultado local |
|---|---|---|---|
| texto principal sobre canvas | 13,64:1 | 17,12:1 | acima de 4,5 |
| texto secundário sobre card | 5,45:1 | 7,88:1 | acima de 4,5 |
| link sobre aviso informativo | 6,36:1 | 7,25:1 | acima de 4,5 |
| texto do botão primário sobre CTA | 7,97:1 | 5,10:1 | acima de 4,5 |
| foco sobre superfície do card | 7,97:1 | 9,04:1 | acima de 3,0 |

O teste `tests/frontend/design-v3.test.mjs` automatiza os quatro primeiros pares em ambos os temas. O par de foco acima foi calculado separadamente nesta rodada; outros controles ainda precisam de inspeção de cores **efetivamente computadas pelo navegador**. Esses números **não constituem certificado WCAG 2.2 AA** nem cobrem o conteúdo dinâmico/sobreposições.

### Amostras usadas no cálculo

- Claro: fundo `#f5f6f7`, card `#ffffff`, texto `#1f2933`, secundário `#5f6b76`, link `#005aa9`, info-bg `#eff6ff`, primário `#00509d`, on-primary `#ffffff`, foco `#00509d`.
- Escuro: fundo `#081219`, card `#101e28`, texto `#f7f3ef`, secundário `#b9afa7`, link `#66b5f2`, info-bg `#10232f`, primário `#2d8ad1`, on-primary `#081219`, foco `#7cc4ff`.

## Políticas de cores

1. Status = texto + tonalidade, nunca apenas tonalidade.
2. Cards e painéis usam `--v3-paper`, não fundo hex hardcoded. Cor exclusiva do domínio (Obrigatória/Eletiva/Livre na Grade) pode sobreviver se significado e contraste forem comprovados.
3. Tema escuro não usa branco puro em todo o texto, nem preto puro na superfície principal, conforme design system GRADIP legado.
4. Foco não é substituído por sombra fraca ou hover; outline explícito permanece.
5. Novos módulos devem consumir tokens V3/legado antes de inventar cor. Exceção exige ADR, risco, aprovação e teste.
6. Este documento é um catálogo de **tokens e amostras**, não inventário completo de todas as combinações da SPA. P4 deve analisar estados de hover, erro, disabled, badges, Grade semanal, Workflow e Auditoria.
