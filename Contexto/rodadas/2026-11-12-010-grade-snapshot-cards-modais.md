# Rodada 010 — Snapshot 2027/1 e cards de disciplinas

**Data:** 12/11/2026. **Escopo:** implementação demonstrativa de frontend; sem backend e sem deploy.

## Fonte
XLSX `Grade Horária - 1º semestre de 2027 (1).xlsx` enviado pelo responsável. Abas PSA, PSC, PSE, PST, Outras Unidades e Interdepartamentais. Ignorada por instrução expressa a aba **Outros Cursos**; omitidas Informações/DataBase.

## Seleção e proteção
- Critérios: oferta SIM, não Prática, dia segunda–sexta, horário inicial/final válido e semestre ideal 1–10.
- 52 registros: Obrigatória 29, Eletiva 9, Livre 14.
- Campos exportados: código, nome, natureza, semestre ideal, dia/horário, créditos-aula, departamento, docentes da coluna H e sala da coluna S.
- Sem observações administrativas, vagas, dados pessoais extras, metadados internos ou colunas auxiliares U+. Docentes ou salas não preenchidos indicados literalmente como não informados.
- **Snapshot de trabalho, não oficial; não representa grade publicada nem permite decisões acadêmicas.**

## Alterações
- `src/modules/grade-2027-1-snapshot.js` — dados estáticos de consulta.
- `src/modules/grade-preview.js` — usa o snapshot em 2027/1, mantém outro cenário fictício; renderiza cards e modal com estilo por natureza.
- `src/design/grade-preview.css` — cards com cor, badges, elevação, glow, feedback de clique, modal com hero e animação; respeita modo escuro e `prefers-reduced-motion`.
- `src/pages/render.js` — badge na Grade Horária e ajuda distinguem dados derivados do arquivo dos demais protótipos fictícios.
- `docs/GRADE_HORARIA_PREVIA.md`, `Contexto/ATUAL.md` e `Contexto/PENDENCIAS.md`.

## Não realizado
Nenhuma escrita na planilha, Google Apps Script, banco, migração, autenticação, configuração Cloudflare ou deploy remoto. Não interfere no trabalho do Claude sobre modelagem do banco.

## Próximos passos
Validar ambos os builds, testar em navegador real, efetuar deploy manual do beta quando aprovado e, antes da produção, submeter seleção e interface à auditoria do Claude.
