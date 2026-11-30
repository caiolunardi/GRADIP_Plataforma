# Roadmap preliminar para o encerramento da apresentação

**Situação em 12/11/2026 — referência inicial para desenvolver uma visualização executiva posteriormente.**

**Adendo de 28/11/2026:** a evolução do produto, incluindo a extensão Chrome para apoiar os servidores no Júpiter, está registrada no [roadmap do portal](../docs/portal/ROADMAP.md). As descrições de maturidade de 12/11 abaixo são históricas; o estado vigente deve ser conferido em [Contexto/ATUAL.md](../Contexto/ATUAL.md).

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

## Evolução futura — extensão de apoio aos servidores (28/11/2026)

Extensão Chrome para aproximar o Júpiter e o GRADIP: importar dados de uma ficha de aluno para o portal, trazer informações acadêmicas e preencher campos de estrutura curricular. A pessoa opera a sessão do Júpiter e conserva todas as decisões e cliques de confirmação; a extensão não efetiva atos acadêmicos.

**Planejada, não implementada.** A sequência proposta começa pela importação assistida para Pessoas e depois avança para estrutura curricular e outros fluxos. Ver [escopo e limites](../docs/portal/ROADMAP.md#extensão-chrome--ponte-júpiter--gradip). Não apresentar esta visão como funcionalidade já disponível.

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

## Teaser navegável do fluxo da Grade Horária — V2.0 (12/11/2026)

Quatro telas de **prévia visual**, disponibilizadas no Portal dos Servidores após deploy:

1. [Secretaria Departamental](https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/fluxo-grade) — acompanhamento das disciplinas e pendências.
2. [Preenchimento pelo Docente](https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/fluxo-grade-docente) — proposta com horários, docentes, vagas e rascunho simulado.
3. [Conferência e Ratificação](https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/fluxo-grade-revisao) — validações e devolução ilustrativa.
4. [Consolidação pelo Serviço de Graduação](https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/fluxo-grade-consolidacao) — visibilidade institucional e preparo para lançamento manual no Júpiter.

**Atenção para a fala na Congregação:** os dados, os perfis, as aprovações e os processos são **fictícios**. Os botões atuam apenas em memória, e não existe autenticação nem vínculo com planilhas reais. Esta visualização demonstra uma direção de UX, **não um sistema funcional homologado ou compromisso de implantação**. Não usar números da prévia como indicadores institucionais.

Antes de 30/11, conferir se o Worker de servidores foi atualizado e se os quatro links estão apresentáveis em navegador; manter plano B com capturas.
