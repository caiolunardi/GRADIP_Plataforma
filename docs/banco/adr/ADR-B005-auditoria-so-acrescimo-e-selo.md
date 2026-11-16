# ADR-B005 — Auditoria no mesmo batch, só de acréscimo, separada da linha do tempo, com selo e âncora

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório) |

## 1. Contexto

O legado tem um modelo comum de auditoria (`docs/auditoria/MODELO.md`), com dicionário de eventos `OBJETO.ACAO`, e sela a auditoria do Painel dos servidores e das Habilitações com SHA-256 encadeado (AUD-R03). Nos campos de identificação, ele não copia nome, Nº USP e e-mail do aluno para a auditoria (AUD-R04), mas grava os termos de busca, que podem ser um nome ou um Nº USP, e o texto das observações antes e depois nas Habilitações (escolhas confirmadas em 22/10/2026); a proposta trata esses dois casos pelas DP-10 e DP-21. No D1, quem tem acesso à conta da Cloudflare pode editar o banco ou restaurá-lo a um minuto anterior. O mandato (seção 8.2) pede separar auditoria administrativa, diagnóstico técnico e informação sensível.

## 2. Problema

Como garantir que toda alteração tenha registro de quem fez o quê, que esse registro não possa ser alterado nem apagado pela aplicação, que uma reescrita do banco seja detectável, e que o registro não vire depósito de dado pessoal.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Auditoria em batch separado, depois da alteração | a alteração pode ficar sem registro, que é o defeito do legado |
| Uma tabela só para linha do tempo e auditoria | leitores, visibilidade e prazos de guarda diferentes: o aluno vê a linha do tempo do seu pedido, nunca a auditoria |
| Auditoria só de acréscimo protegida apenas pela API | uma instrução errada da própria aplicação poderia alterá-la |
| Auditoria no mesmo batch, tabelas separadas da linha do tempo, gatilhos que recusam alteração e exclusão, selo encadeado e âncora fora do banco | escolhida, com o selo e a âncora dependendo da DP-09 |

## 4. Decisão

1. O evento de auditoria (`aud_eventos`) e as alterações campo a campo (`aud_alteracoes`) entram no mesmo batch da alteração (AUD-R01, [ADR-B004](ADR-B004-unidade-de-trabalho-em-um-batch.md)).
2. Linha do tempo de negócio (`sol_eventos`) e auditoria são tabelas separadas, ligadas pelo `execucao_id`.
3. As tabelas de auditoria e de linhagem só aceitam inclusão: gatilhos recusam alteração e exclusão (cenários C4a a C4c). O expurgo, quando houver prazo decidido (DP-11), apaga só os valores e marca a data (C4d).
4. O código da operação (`ace_operacoes`) é o mesmo na autorização e na auditoria; código nunca é reaproveitado (AUD-R08).
5. Valor de classe N3 nunca é copiado (`valor_omitido = 1`); os campos estruturados de identificação do aluno também não (AUD-R04). Texto livre e termos de busca seguem as DP-21 e DP-10, decididas antes do pacote P3.
6. Selo encadeado por rotina agendada e âncora diária do hash mais recente numa planilha da conta institucional (`AUD.ANCORA.EXPORTAR`), se a DP-09 for aprovada.
7. Pilha de erro e tempos ficam nos logs do Worker, fora do banco.

## 5. Justificativa

- "Se a auditoria não grava, nada grava" passa a ser atômico, o que o Sheets não permitia.
- Os gatilhos protegem contra erro da própria aplicação; o selo e a âncora tornam detectável uma reescrita feita por fora dela.
- Separar a linha do tempo permite mostrá-la ao aluno sem expor a auditoria.

## 6. Consequências

- A auditoria é a tabela que mais cresce ([MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 7).
- As planilhas de auditoria do legado não são importadas: são arquivadas (DP-12), e a corrente da plataforma começa do zero.
- Leitura de dado de outra pessoa também gera evento (`le_dado_restrito = 1`).
- A ordem dos eventos é a do inteiro sequencial de `aud_eventos`, que é a ordem do selo.

## 7. Riscos

- **O D1 não aceitar gatilho (RI-02).** Portão G-D1-03; a alternativa enfraquece a proteção e precisa ser registrada ([MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.12).
- **A âncora não impede a reescrita**, só a denuncia; quem administra a conta da Cloudflare continua podendo restaurar o banco.
- **Prazo de guarda indefinido** enquanto a DP-11 não for decidida.

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório). Selo e âncora continuam dependendo da DP-09, e os valores copiados, da DP-21. No mesmo dia, o mandato 04 da P0 delimitou o escopo de `AUD-R04` aos campos estruturados de identificação (decisão 5).

## 9. Critérios para revisão

- A instituição definir prazos de guarda (DP-11) que exijam expurgo por classe de dado.
- O D1 passar a oferecer registro de auditoria imutável próprio.
- O volume medido da auditoria ameaçar o limite do plano.
