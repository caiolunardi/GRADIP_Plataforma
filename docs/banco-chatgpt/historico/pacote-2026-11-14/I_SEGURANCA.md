# I — Identidade, autorização, revogação e ameaças

## Fluxo verificável proposto

1. Worker recebe sessão autenticada por OIDC com `issuer`, `subject`, `audience`, `nonce`, `state`, `exp`, assinaturas e proteção CSRF; **validação está no servidor**. Não confiar em `email` como identidade estável nem em parâmetros de rota ou `X-User` do browser.
2. Vincular conta externa `auth_account` ao cadastro `person` só após prova de vínculo acadêmico institucional. Para egressos sem `@usp.br`, exigir procedimento de verificação separado e registrado; não conceder acesso apenas por digitar Nº USP.
3. Resolver perfil por capacidades (`request.submit`, `request.manage`, `curriculum.manage`, `grade.review`, `degree.process`, `person.read`, `person.update`, `audit.read`), unidade e escopo. As capacidades do exemplo de SQL só cobrem `request.*`; **demais guards ainda não foram implementados**.
4. Antes de qualquer mudança, ler versão, janela, pessoa, vínculo, papel e política. No INSERT/UPDATE, o trigger consulta `auth_grant` atual e rejeita a revogação que tenha sido confirmada antes da mutação SQL. Prova local: testes 05, 08 e 11.
5. Registrar uma decisão de autorização, correlação, autor, objeto e operação sem transcrever documentos, CPF, nome, e-mail ou payload sensível em logs operacionais.

## Matriz de ameaça

| Ameaça | Resposta exigida | Cobertura atual |
|---|---|---|
| IDOR / leitura de pedido de outro aluno | associação sujeito OIDC→pessoa e filtro SQL por pessoa; não aceitar `personId` como prova | **NÃO TESTADO HTTP** |
| Servidor com papel revogado após carregar página | verificação de concessão no instante da mutação SQL | **TESTE LOCAL** apenas para `academic_request` |
| Acesso de equipe a aluno de outra unidade | perímetro da unidade e vínculo; políticas também no SELECT | **PARCIAL**: guarda INSERT/UPDATE compara unidade |
| Requisição duplicada em rede instável | chave idempotente por `(account,operation,key)` e hash de payload | **TESTE LOCAL** da unicidade, não implementação do protocolo HTTP |
| Troca de documento via arquivo externo | validar owner/folder/permissão do usuário institucional; não aceitar external ID arbitrário | **NÃO TESTADO** |
| Auditoria violada por SQL privilegiado | append-only triggers + cópia de evidência fora do banco + digest encadeado assinado | **PARCIAL**: triggers bloqueiam UPDATE/DELETE comuns, DB admin pode alterar schema |
| Execução Google duplicada com timeout | idempotency key, estado UNKNOWN e reconciliação por ID externo | **PROPOSTA** |
| PII vazando para grade pública | API de leitura com DTO selecionado e testes de não exposição | **NÃO IMPLEMENTADO** |
| Ataque no parser de PDF / extensões | sandbox, limite MIME/tamanho, varredura, parser atualizado, sem eval | **NÃO TESTADO**; legado registra risco pdf.js antigo |
| Injeção de SQL | placeholders e validação de parâmetros; proibir interpolação de SQL de usuário | **NÃO TESTADO API** |

### LGPD e jurisdição

Dados de estudantes, documentos e histórico acadêmico são pessoais e potencialmente sensíveis no contexto. Aprovação jurídica/institucional deve cobrir agente controlador, operadores, bases legais, finalidade, retenção, eliminação, direitos do titular, transferência internacional, incidentes, backups e contas de serviço. **Sem aprovação formal da USP, esta arquitetura não está apta a receber dados reais.**

O D1 oferece jurisdições documentadas EU/US/FedRAMP, mas não fixação brasileira. Não supor que `location hint` prove permanência nacional. Avaliar regiões e DPA do provedor alternativo antes de decidir. Fonte oficial: https://developers.cloudflare.com/d1/configuration/data-location/ .
