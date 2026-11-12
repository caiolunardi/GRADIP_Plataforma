# Rodada 002 — Centralização visual dos frontends legados

**Data:** 2026-11-11  
**Origem:** Sistemas_IPUSP_GoogleScript (consulta somente leitura)  
**Destino:** GRADIP_Plataforma / main

## Pedido

Analisar os frontends atuais e adaptar o que for viável para uma única plataforma, aproveitando o núcleo comum sem recarregar estilos e componentes para cada módulo. Sem rigor Lunaris DEV, sem CI e sem PR obrigatório.

## Resultado

- Inventário de 140 arquivos \`.html\` de \`sistemas/**/src\`, com 12 cópias de cada um dos quatro fragmentos visuais principais.
- Consulta aos frontends principais de 13 fluxos existentes mais referências de tema/navegação e documentação UX.
- Criação de catálogo com 14 telas (incluindo o painel inicial unificado).
- Novas páginas demonstrativas de formulários e gerenciadores, usando um shell compartilhado.
- Reaproveitamento dos tokens originais do tema e dos logos institucionais (SVG).
- Interações locais: navegação, tabs, busca, fichas, ajuda, seleção de tema, sidebar/abas, simulação de ações.
- Nenhum arquivo da origem alterado e nenhuma integração com produção realizada.

## Evidência limitada

Checagem sintática JS dos principais módulos e invocação das 14 funções de renderização sem exceção; build/npm e teste em navegador não executados nesta rodada.

## Não realizado

Portação integral de todos os HTMLs, ajuda, regras, chamadas \`google.script.run\`, importação, emissão, auditoria, autenticação ou banco.

## Continuidade

Feedback visual do responsável e testes locais; V1.3 para fidelidade e refinamento. Seguir desenvolvendo direto na main e atualizar \`Contexto/ATUAL.md\`.
