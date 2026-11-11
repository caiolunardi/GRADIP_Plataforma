# Arquitetura exploratória — GRADIP Plataforma

**Situação:** hipótese em estudo. Nenhuma integração real implementada.

## Prioridades

1. Experiência de uso: frontend rápido, agradável e coerente com os componentes existentes.
2. Centralização futura dos gerenciadores, sem copiar cadastros.
3. Banco relacional por ambiente, com PK/FK, integridade e migração gradual.
4. Desenvolvimento ágil, preferencialmente com commits diretos na main nesta fase.
5. Reaproveitamento seletivo das rotinas Apps Script que já funcionam.

## V1: somente interface

Vite com HTML/CSS/JavaScript sem framework. Esta é uma escolha **provisória** para facilitar avaliação do visual e aproveitamento do legado HTML; React/TypeScript ou outra stack podem ser considerados depois, quando houver necessidade real.

Telas de demonstração: Painel, Pessoas e Diplomas. Dados fictícios locais. Não há serviços externos no runtime.

O visual azul é preliminar, inspirado no padrão institucional já utilizado; **não representa aprovação da identidade visual definitiva**.

## Horizonte futuro (não implementado)

- **Portal:** Google Sites no domínio da conta USP, como ponto de entrada. Incorporação de páginas autenticadas ainda é hipótese, sujeita a limitações de iframe/cookies; links externos são fallback.
- **Frontend:** mesma origem da API quando possível, para simplificar sessão e navegação.
- **Backend:** Cloudflare Worker para autenticação, autorização, operações rápidas e contratos dos módulos.
- **Dados:** Cloudflare D1/SQLite com um banco por ambiente e núcleo comum de pessoas, e-mails, vínculos, atribuições e tabelas por módulo; PostgreSQL é alternativa a estudar.
- **Documentos e e-mails:** manter Google Drive/Docs/MailApp via adaptadores Apps Script para rotinas adequadas a execução assíncrona.
- **Integração híbrida:** fila de tarefas idempotentes e verificáveis. O browser hospedado na Cloudflare **não tem google.script.run**; esse método é próprio do HTML Service.
- **Segurança:** credenciais mínimas, autorização no backend, diferenciação entre protótipo sintético e qualquer tratamento de dados institucionais reais.

## Fronteiras

- Os repositórios Apps Script atuais continuam independentes e inalterados.
- O protótipo não lê/edita planilhas, Drive nem dados acadêmicos.
- Nenhum esquema SQL ou login é criado nesta rodada.
- A execução de Apps Script, banco e deploy remoto serão fases separadas, após avaliação do visual.
- A conta Cloudflare e o domínio definitivo não são pressupostos deste repositório.

## Fontes de decisão

Parecer técnico de 11/11/2026: viabilidade experimental de Workers + D1 e possibilidade de adaptadores Apps Script, com ressalvas de autenticação, governança e operação. O documento completo permanece com o responsável; este arquivo registra apenas decisões relevantes a este laboratório.
