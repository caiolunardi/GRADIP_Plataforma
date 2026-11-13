# GRADIP — P3 · Adequação seletiva das páginas

**PR:** [#7 — Adequação de páginas](https://github.com/caiolunardi/GRADIP_Plataforma/pull/7), rascunho. **Rodada:** P3-20261113-017. **Situação:** implementada na branch feat/p3-paginas-ux-20261113; não mergeada nem publicada. **Base:** main a60c0b0dbbc8ee9a0f5bb22e2d7063c101c20ee8 (P2 publicada e documentada).

**Referências:** P0 (PR #4, backlog F3 e matriz CFUX) e norma Lunaris DEV LUX em Context@1bf1b6b9. Não houve edição dos repositórios Context, GAS ou banco.

## Entregas concretas

- **Pesquisa de verdade e localizada:** Pessoas, Gerenciadores de Habilitações/Trancamento, Estrutura e Painel dos Servidores. Busca com normalização de acentos e combinação de facetas; contador e mensagem de zero resultados. Os filtros alteram somente a tabela/tiles da própria seção, sem tocar dados ou outras áreas.
- **Estrutura Curricular:** removido o filtro de habilitação enganoso, pois a fixture não possui vínculo da disciplina com habilitação. Natureza (Obrigatória/Optativa) agora funciona; tab Currículos não cria link autorreferente como se houvesse cadastro.
- **Grade Horária:** subtítulo interno neutro para alunos/servidores; cartões da visão Agenda passam a quebrar código/departamento e mostrar texto integral com espaçamento maior. A visão semanal usa posições fixas e continua compacta, com detalhe completo no modal. O modo de exibição padrão acompanha o viewport enquanto o usuário não tiver escolhido explicitamente outro.
- **Hierarquia:** títulos secundários específicos em Auditoria e quatro etapas de elaboração da Grade, evitando h2 igual ao h1 do shell.
- **Identidade:** favicon SVG GRADIP e ícones explícitos para Auditoria e três módulos de fluxo, sem fallback visual genérico.
- **Roteamento:** links internos inválidos recebem fallback canônico acompanhado de aviso, sem refletir o texto arbitrário da URL na página.
- **Fonte:** o chip do cabeçalho acompanha a referência 2027/1 versus cenário fictício quando alterada na Grade, sem atualizar página inteira.
- **Fluxo docente/departamental:** busca da secretaria passa a anunciar contagem e ausência de correspondências, inclusive com acentuação.
- **Testes:** 16 novos casos Node em tests/frontend/pages-p3.test.mjs, sem dependências novas de runtime.

## Escopo e limites

**A P3 NÃO migra regras do Apps Script, liga a API, envia solicitações, valida acesso real, grava dados em D1/Drive, atualiza snapshots acadêmicos ou muda componentes P1/P2 fora de sua apresentação.** Os 20 módulos foram reabertos em inventário de código; as melhorias se concentram apenas nas rotas com problemas verificáveis. O protótipo continua uma demonstração sem backend.

**Não alterado por decisão de risco:** glow/gradientes de Grade e Auditoria (CFUX-027), agrupamento dos bundles (CFUX-017), renderização simultânea das três visões (CFUX-033), backend/atos administrativos (CFUX-034). Vide [RASTREABILIDADE.md](RASTREABILIDADE.md).

## Fontes documentais e evidências

- [MATRIZ_ROTAS.md](MATRIZ_ROTAS.md): inventário das 20 rotas e alterações.
- [RASTREABILIDADE.md](RASTREABILIDADE.md): cruzamento CFUX/P0 → implementação, ressalvas e validação.
- [VALIDACAO.md](VALIDACAO.md): provas realizadas, não realizadas e limites.
- [ROTEIRO_NAVEGADOR.md](ROTEIRO_NAVEGADOR.md): testes que o responsável executará no PC de casa ou do trabalho.

## Gate para integração

Esta branch está em fase de revisão. Os testes isolados não comprovam o build Vite, WCAG ou comportamento real. Exigir npm test (52 testes declarados), 3 builds Vite, navegação nos dois públicos, cenários de busca e Grade, revisão visual 320/390 e zoom 200/400, smoke de regressão P1/P2 e, quando possível, axe/AT. **Sem merge ou deploy automático de P3.**
