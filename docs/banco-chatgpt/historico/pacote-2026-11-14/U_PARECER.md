# U — Parecer executivo da arquitetura independente

## Veredito provisório

**APTA PARA DISCUSSÃO TÉCNICA E PROVA CONTROLADA; NÃO APTA PARA IMPLANTAÇÃO INSTITUCIONAL.**

A proposta de banco relacional único com domínios isoláveis, identidade estável, versionamento de processos, FKs, auditoria transacional e execução Google via integração assíncrona resolve fragilidades estruturais do padrão de planilhas. A prova executável de SQLite e um módulo fictício de extensão mostram viabilidade local da ideia. Não demonstram a conversão fiel dos motores acadêmicos, segurança HTTP, capacidade Cloudflare ou legalidade da hospedagem.

## Pontos fortes comprovados

- Estrutura física SQLite sintética compilável com 37 tabelas-base e extensão de três tabelas sem duplicação de pessoas.
- Testes locais de FK/UNIQUE/CHECK, CAS de versão, revogação verificada na mutação, rollback de auditoria, idempotência e reconstrução conservadora.
- Modelo de documento que separa titular de processo/colação e evita lixeira de pasta compartilhada por ações do banco.
- Trilhas de origem de migration, reconhecimento de inconsistências legadas e decisão condicional sobre provedor.

## Fragilidades e não provas

- Guarda de permissões implementada só no `academic_request` e na extensão fictícia; falta política completa para leitura e alteração de todos domínios.
- Invariantes cruzadas, e-mail externo, certificados, currículo/grupos, janelas e ratificação de grade ainda incompletos; nem a API nem o Worker existem.
- D1 não testado; preço não medido; região/jurisdição não aprovada; recuperação não ensaiada.
- Não houve leitura de planilhas reais, do código completo de gerenciadores externos nem de todas as funções do legado; não declarar engenharia reversa exaustiva.
- Proteção append-only local de auditoria não é WORM nem trilha institucional inviolável.

## Escolha recomendada nesta fase

Manter **ambas** as alternativas D1 Paid e PostgreSQL/Supabase Pro até um estudo comparativo de segurança, jurisdição, throughput, orçamentos completos e resiliência. A preferência por D1 como protótipo é operacional, não uma decisão institucional. Nenhum provedor Free deve ser assumido suficiente para carga/risco reais sem ensaio.

## Decisões humanas pendentes

Base legal e transferência internacional, controlador/operador, autenticação de egressos, titularidade de documentos, temporalidade de registros, regras de colação/grade, equivalência de fluxo, orçamento, equipe de suporte e autorização de cada migração. Riscos R01–R15 devem ser tratados formalmente antes de produção.

**Este parecer será complementado pelo confronto adversarial depois do checkpoint independente (ver R), sem reescrever o julgamento prévio.**
