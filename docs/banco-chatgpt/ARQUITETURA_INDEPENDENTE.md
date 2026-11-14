# Proposta independente — arquitetura e riscos

**Proveniência:** relatório congelado antes de consultar concorrentes, laboratório SQLite local; data 2026-11-14. Fonte: 11 diretórios operacionais de `Sistemas_IPUSP_GoogleScript/main` e frontend `GRADIP_Plataforma/main`. Este documento na branch é uma síntese; a versão completa A–V acompanha o pacote transferível.

## Domínios e identidades

Uma `person` possui `person_identifier`, `person_email` e `affiliation` múltiplos e temporalizados. Nº USP não é PK nem senha. Conta OIDC usa chave imutável `issuer+subject`, permitida em `auth_account`; concessões por unidade/capacidade em `auth_grant`. Egresso sem e-mail USP deve passar por prova específica de identidade, ainda pendente.

Currículos e regras: `program`, `curriculum`, `discipline`, `curriculum_requirement` e vínculos curriculares versionados. Formulários: `request_window`, `academic_request`, `request_item`, `habilitation_request` e histórico. Diplomas: `degree_case` e `degree_stage` por processo, preservando múltiplas colações da mesma pessoa. Grade: ciclos, submissões departamentais, ofertas e histórico; publicação por snapshot ainda a implementar. Documentos: pasta da pessoa, objetos versionados e relações para colação/pedido; **nunca excluir pasta do aluno ao apagar processo**.

## Fronteiras

- Portais do aluno e servidor são clientes de apresentação e não decidem direitos.
- Worker valida OIDC, CSRF, vínculo e competência por operação, unit, pedido e sessão.
- Banco relacional verifica FK/CHECK/UNIQUE, versão otimista, grant ativo no instante do UPDATE e auditoria na mesma instrução; isso foi testado no SQLite apenas para `academic_request`.
- Google Workspace executa anexos, documentos, MailApp e integrações via jobs com chave externa única, lease e reconciliação. Sem transação distribuída; efeitos incertos não podem ser reenviados cegamente.
- Migração staged por onda com hash da origem, linhagem linha→destino, reconciliação, shadow-read, freeze e rollback ensaiado. Nada de dual-write incontrolado.

## Discrepâncias observadas no legado

Na abertura de habilitações, gerenciador trata como pendente K que não contenha 'conclu', mas painel de servidores só conta K exatamente 'pendente'. A célula J mistura comentário do aluno e observação administrativa. Na exclusão de disciplinas há várias linhas por pedido e o gerenciador não está no repositório; mesma fonte apresenta status por linha. A pasta Drive de diploma é por Nº USP e pode abrigar arquivos de várias colações. Versões de código no Git e versões em produção são distintas; a plataforma Cloudflare ainda é demonstração, sem backend real.

## Limitações graves do baseline

Guarda de autorização SQL só cobre pedido e módulo fictício; leitura HTTP não testada; inconsistência de subtipo/janela/mesma pessoa precisa de mais restrições; `UNIQUE` com colunas NULL em `document_relation` não deduplica; regras de currículo ONE_OF/GRUPO incompletas; grau de auditoria não é WORM, e a reconstrução de tabela-pai com FKs requer plano adicional. **Não existe teste D1, do Worker nem de planilha real.**

## Escolha tecnológica condicional

D1 Paid é candidato por proximidade do frontend Cloudflare; PostgreSQL/Supabase Pro é alternativa forte para RLS e operações complexas. Não decidir sem jurisdição/DPA USP, custo medido, performance, backup/restauração e políticas. D1 Free tem limites rígidos, risco de indisponibilidade em pico. O Brasil não é uma jurisdição prometida pelo D1 segundo documentação do provedor.

**Veredito:** candidata a prova técnica independente; não apta a produção.
