# Roadmap preliminar para o encerramento da apresentação

**Situação em 12/11/2026 — referência inicial para desenvolver uma visualização executiva posteriormente.**

**Importante:** este é um roteiro **proposto**, não cronograma oficial, promessa de implantação ou decisão arquitetural aprovada. Confirmar novamente o status de cada linha na semana de 30/11.

## Visão de evolução

```text
Aplicações Google Apps Script em operação
                  │
                  ▼
Portal GRADIP — protótipos visuais dos dois públicos
                  │
                  ▼
Arquitetura extensível e banco — estudo / auditoria / decisão
                  │
                  ▼
Autenticação institucional, autorização e módulos funcionais
                  │
                  ▼
Homologação ponta a ponta e migração controlada dos dados
                  │
                  ▼
Implantação progressiva em produção institucional
```

| Horizonte | Entrega / transformação | Situação / observações |
|---|---|---|
| **Agora — soluções existentes** | Formulários, gerenciadores, estrutura curricular, elaboração e consulta da grade, colação/diplomas em Apps Script | **Há sistemas existentes em uso**; verificar individualmente implantação e impactos antes dos slides |
| **Protótipo de integração** | Portal do Aluno e Portal dos Servidores publicados em URLs beta da Cloudflare; apresentação web de grade e consultas | **Protótipo visual**, com dados fictícios ou snapshot não oficial; sem autenticação/persistência funcional |
| **Fundação arquitetural** | Modelo de dados extensível, dicionário, regras e decisões tecnológicas; comparação SQLite/D1 e PostgreSQL | **Em estudo e auditoria**; não há banco final aprovado, nem migrations de produção |
| **Funcionalização modular** | Autenticação Google, permissões por perfil, módulos de solicitações, departamentos, grade/estrutura curricular e integração Workspace | **Proposta futura**, dependente de requisitos, autorização e homologação |
| **Migração e validação** | Reconciliação das planilhas, preservação de históricos, testes, segurança e plano de rollback | **Proposta futura**; dados reais não migrados neste protótipo |
| **Produção** | Liberação institucional progressiva após validação, suporte e governança operacional | **Meta condicionada** a auditorias, responsabilidade institucional, infraestrutura e decisões administrativas |

## Possível visual para o último slide
Quatro macroetapas com identificação de maturidade, sem datas de entrega:
1. **Arquitetura e dados** — desenhar, auditar e homologar a base.
2. **Serviços e acesso** — autenticação, permissões e funcionalidades.
3. **Migração e homologação** — testes e integração com legados.
4. **Implantação gradual** — segurança, continuidade, treinamento e produção.

Antes dessas quatro etapas, contextualizar: **as aplicações Apps Script existentes já entregam valor** e os **dois portais beta** mostram uma direção visual, não uma conclusão do projeto.

## Dependências e ressalvas
- A escolha entre Cloudflare D1/SQLite e PostgreSQL (por exemplo, Supabase ou servidor institucional) **ainda não foi decidida**.
- O banco precisa aceitar novos serviços, tabelas, relações e fluxos mediante migrations e documentação rigorosa.
- Implantação em domínio `usp.br` depende de autorização e configuração institucional.
- Os serviços para secretarias departamentais, aproveitamento de estudos e integração entre processos são **visões de evolução**, não sistemas entregues no portal.
- Etapas futuras dependem de segurança, LGPD, permissões efetivas, revisão de contratos, auditorias e aprovação dos responsáveis.
- Os gestores não devem entender protótipo como ferramenta habilitada para solicitações reais.

## Questão norteadora para o encerramento
**Como passar de automações úteis e independentes a uma infraestrutura institucional documentada, integrada e capaz de crescer com os serviços de graduação?**

Este roadmap deve ser revisto em data próxima à reunião, à luz da auditoria arquitetural do Claude e do status real das funcionalidades.
