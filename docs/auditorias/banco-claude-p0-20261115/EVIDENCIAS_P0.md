# P0 Claude — Protocolo de provas, limitações e reprodução

**Alvo:** GRADIP_Plataforma PR #13 @ 0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9.
**Origem:** PLANO_IMPLEMENTACAO §3 e PARECER_RODADA_1 §H.
**Acesso:** leitura pelo conector GitHub em repositório privado; sem acesso a clone autenticado no runtime da auditoria.

## E1. Conferência independente de inventário SQL, sem executar DDL

Foram lidos os **18** arquivos docs/banco/ddl/proposta/*.sql na revisão indicada. Um contador textual independente identificou:

| Arquivos | Tabelas | Índices | Visões | Gatilhos | REFERENCES |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01_sis a 11_rc (10 arquivos) | 69 | 131 | 2 | 6 | 130 |
| 20_exc a 40_mig (8 arquivos) | 34 | 65 | 0 | 2 | 75 |
| **Total** | **103** | **196** | **2** | **8** | **205** |

Método: ocorrência por instrução CREATE TABLE, CREATE [UNIQUE] INDEX, CREATE VIEW e CREATE TRIGGER em início de linha; para FKs, ocorrências de REFERENCES seguidas por identificador de tabela e parêntese. Contagem textual coincidente com o parecer, mas não equivale a SQL aplicado, todas as colunas válidas ou PRAGMA foreign_key_check.

A ferramenta do autor tem 65.429 caracteres e foi inspecionada, inclusive a função concluirPedido e os casos C1/C2/C9. Não houve invocação de Node nesta sessão.

## E2. Reprodução sintética de B-01 e N-02

**Ambiente de execução efetiva do auditor:** Python sqlite3 / SQLite 3.46.1, somente :memory:, dados e chaves fictícios, nenhum banco remoto e nenhum arquivo institucional.

Prova B-01:

- Atribuição fictícia vigente foi vista numa consulta prévia (PERMITIDO).
- Revogação foi gravada e confirmada antes do início do batch.
- O batch reproduziu literalmente a condição de marca e UPDATE mostrados no contrato, em tabelas reduzidas.
- Resultado observado: solicitação fictícia **CONCLUIDO**, versão **2**, apesar de o grant já estar revogado.

Prova N-02:

- Tabela em memória com CHECK length(id)=36 AND id NOT GLOB '*[^0-9a-f-]*'.
- String sintética de 36 hífens aceita como ID.

**Escopo honesto:** a reprodução de B-01 não envolve DDL integral, autenticação Google, Worker ou D1. Demonstra que os predicados publicados **não contêm** a condição de acesso no instante da escrita. A prova completa deverá ser adicionada aos cenários oficiais do autor, usando o seu próprio esquema.

Script versionado: repro_p0.py. Reproduzir localmente:

~~~sh
python docs/auditorias/banco-claude-p0-20261115/repro_p0.py
~~~

## E3. Execução obrigatória pendente do checker original

O P0 exige reexecutar estes comandos no SHA da branch de Claude:

~~~sh
git fetch origin
git checkout --detach 0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9
git status --short
node --version
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
~~~

Registrar stdout/stderr, código de saída, versão SQLite relatada pelo checker, hash SHA-256 de ddl.mjs, hash do commit e confirmação de árvore limpa.

**Situação:** NÃO EXECUTADO_PELO_AUDITOR. O parecer do autor relata 30 verificações e 13 planos de consulta, mas tal evidência não pode receber selo de reexecução independente.

O plano P1 define os testes D1 e medições posteriores. Nenhum comando acima requer produção ou banco remoto.

## E4. Amostra de regras

**Universo:** 161 registros por expressão de linha ID-Rnn; candidatos com fontes do legado Fxx, excluindo classe IP, n=142.
**Semente:** 20261115. Seleção: Fisher-Yates com xorshift32; foram examinadas as primeiras 10 regras do conjunto embaralhado, com IDs e evidências no parecer.

Arquivos de legado consultados incluem:

- busca-alunos/src/Codigo.gs: máximo geral de campo 500;
- estrutura-curricular/src/BaseDisciplinas.gs e EnvioGrade.gs: precedência de habilitações, hash do envio e formato canônico;
- estrutura-curricular/REGRAS.md e Importacao.gs: composição do código de currículo e prévia/assinatura;
- trancamento-parcial/README.md e formulario/src/Codigo.gs: gerenciador ausente e pedido PENDENTE;
- exclusao-disciplinas/formulario/src/Codigo.gs: recuperação de histórico de pedidos;
- pedido-colacao-grau/src/ColacaoPedidos.gs: validação do procurador;
- shared/auditoria/Auditoria.gs e abertura-habilitacoes/AUDITORIA.md: escopo da auditoria;
- docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md: formatos legados;
- emissao-diplomas/src/HistoricoMotor.gs e estrutura-curricular/planilha-grade/Validacoes.gs: controles adicionais.

Todos os documentos acima foram lidos no SHA a08959c557bce551907e75f1db3e1183c5647064. Um caso documentado sem função executada não foi promovido a CONFIRMADO por intuição.

## E5. Varredura indicativa de dados reais no PR #13

Foram examinados, em cinco lotes, os 74 caminhos listados como alterados no PR. Buscas textuais procuraram endereços de e-mail, sequências longas e indicadores de identificadores.

- Em docs/banco/ não apareceu candidato de e-mail de domínio real após excluir exemplos claramente fictícios.
- Em Contexto/ATUAL.md havia três menções a uma caixa institucional já presentes na versão anterior; o patch da PR apenas acrescenta referência à rodada Claude.
- Sequências longas em documentação exigem contexto e podem corresponder a hashes e identificadores Git. O procedimento **não prova** ausência de segredos/IDs reais em todos os formatos.

**Situação:** triagem estática sem achado novo evidente de dado pessoal; gitleaks, scanning do histórico Git e inspeção de valores do DDL não foram executados. Se uma evidência positiva surgir, o gate do P0 é bloqueante.

## E6. Teste de extensibilidade

Foi produzido desenho no papel de módulo OFI (ofícios administrativos), sem pedido acadêmico, reutilizando cadastro de pessoas, unidade, documentos, autenticação, auditoria e integrações por três tabelas próprias. O procedimento de nova aplicação expressamente permite serviço sem solicitante. **Nenhum DDL de OFI foi executado.** O objetivo foi confirmar coerência conceitual, não performance.

## E7. O que falta para o aceite

1. Correção arquitetural B-01 em ADR, documentação e código de teste de Claude.
2. Reexecução completa dos comandos E3 sobre checkpoint e correção.
3. Revisão de confiança/proveniência de EXC-R07 e escopo da auditoria AUD-R04.
4. Decisão humana registrada dos ADRs, princípios e ordem do P4.
5. Após P0, P1 com provas D1; **não** tratar resultados SQLite como prova D1.

Este diretório de auditoria é independente da branch Claude. Nenhum arquivo de proposta foi modificado e nenhum merge ou operação remota foi autorizado.
