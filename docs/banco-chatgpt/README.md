# GRADIP — terceira arquitetura independente (14/11/2026)

**Status:** proposta documental e laboratório SQLite sintético. **Não implantada; não homologada; nenhum dado institucional, D1 remoto, Worker ou Google Workspace alterado.**

**Fonte independente:** Sistemas_IPUSP_GoogleScript/main; GRADIP_Plataforma/main (HEAD-base `c337c65addbc0295c8cc09d0a6617023f114c6c7`); método Context/lunaris-dev. **Nenhum material Claude/Grok consultado antes deste checkpoint.**

**Desenho:** pessoa central com identificadores/vínculos temporalizados; OIDC verificado no Worker, autorização atual por operação/unidade; núcleo relacional de solicitações, currículos, grade, colação e documentos; auditoria transacional; integrações Drive/Docs/Mail por fila com reconciliação; migração por ondas com linhagem e rollback. Regras vigentes não podem ser inferidas das prévias frontend.

**Prova independente local:** 37 tabelas SQLite STRICT no baseline, 3 tabelas de extensão fictícia e 36/36 testes SQLite sintéticos; **não foi testado em D1**. O pacote local completo possui 28 arquivos A–Q, S–V, SQL, testes e evidências, registrados por SHA256 no manifesto de freeze.

**Árvore SHA-256 do pacote independente local congelado (28 arquivos, excluindo manifesto e comparação R):** `88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302`.

Esta branch registra o checkpoint independente, mas os arquivos de laboratório locais adicionais **ainda não foram sincronizados integralmente com este repositório**. Não confundir checksum de pacote com prova de publicação Git de todos os seus arquivos. Consulte `ARQUITETURA_INDEPENDENTE.md` e `CHECKPOINTS.md` aqui; o pacote transferível é entregue no chat.

**Bloqueadores:** LGPD e jurisdição, ausência de backend/auth real, D1 não executado, algoritmos acadêmicos não portados, fluxo documental externo não transacional, falta de gerenciadores fora do Git e de validação de regras pela USP. Sem autorização adicional não haverá implantação.
