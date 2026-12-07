# Parecer final — auditoria de segurança e do banco (retomada de 07/12/2026)

07/12/2026, Brasília. Feito pelo Claude a pedido do responsável: "Nosso banco de dados de fato precisa ser auditado e tudo deve ser registrado para quando o repositório ficar público."

Base: `main` em `12975e6` (depois dos PRs #91 e #92). Nada foi publicado, nenhuma migration remota foi aplicada e nenhum projeto Apps Script de produção foi alterado pelo agente.

## Conclusão

**O banco e o portal podem continuar em produção no modo atual**: formulários em ENSAIO (sem e-mail para alunos), rotinas de âncora e reconciliação desligadas e só contas do cadastro admitidas. Não há achado bloqueante aberto.

Três condições valem daqui para a frente:

1. **Publicar o #91 e o #92** (`-AtualizarPortais` no PC de casa e o adaptador colado no editor). Até lá, as correções de 02/12 existem só na `main`.
2. **Antes de mandar e-mail real aos alunos (março de 2027)**: fechar H-32, H-41, E-1, E-2 e E-5 ([critérios da P3](CRITERIOS_P3.md)).
3. **Antes de ligar `ROTINAS_INTEGRACAO=1`** (âncoras e reconciliação): fechar H-35, H-36, H-37, H-40, H-45 e E-3.

## O que foi feito

| Passo | Resultado | Registro |
|---|---|---|
| 1. Correções dos achados de 02/12 | S-01 (adaptador), S-02 a S-05, S-09, S-12 a S-15, S-17 e SEG-001 a SEG-006 (SEG-002 só no Worker) corrigidos, com teste. PRs #91 e #92 mesclados. | [CORRECOES_20261207.md](../seguranca-20261202/CORRECOES_20261207.md) · [rodada 176](../../../Contexto/rodadas/2026-12-07-176-correcoes-seguranca.md) |
| 2. Nova passada em 0061–0071 e no código de B7 a B11, setores e grade | Sem achado bloqueante nem médio. Três informativos (I-1 a I-3). `npm audit --omit=dev`: 0 vulnerabilidades. | [PASSADA_0061_0071.md](PASSADA_0061_0071.md) |
| 3. Saldo dos 25 critérios da P3 | 9 encerrados por decisão do responsável em 07/12 (4 por prova local, 5 superados), 2 conferências de leitura em produção, 2 com data, 5 para março, 6 inativos, 1 relevante agora (E-7). E-6 encerrado como não acionado. | [CRITERIOS_P3.md](CRITERIOS_P3.md) |
| 4. Decisões do responsável | Prazos de sessão mantidos; sem HMAC; ano de ingresso do cadastro em TRT, HAB e EXC; botão "Sair de todos os lugares". | [rodada 176](../../../Contexto/rodadas/2026-12-07-176-correcoes-seguranca.md) |
| 5. Repositório público | Nenhuma credencial em nenhum commit, branch ou PR. Subdomínio pessoal e ID de conta saíram do Contexto. Abertura adiada pelo responsável. | [REPO_PUBLICO.md](REPO_PUBLICO.md) |

## Riscos que ficam, conscientemente

| Item | Por que fica | Quando rever |
|---|---|---|
| SEG-002, lado do adaptador | Mover a trava quebra a nova tentativa em `TRANSFERENCIA_EM_CURSO`. Um bilhete inventado custa uma chamada ao Worker, sem gravação. | Se o volume de bilhetes falsos aparecer nos logs. |
| S-16 | Na dúvida, o envio não se repete (INT-R05): o aluno pode não receber um recibo, mas nunca recebe dois. | Março, junto com H-32. |
| S-18 | A prévia de arquivo é do Drive; o portal já manda `nosniff`. | — |
| S-19 | Só ferramenta de desenvolvimento (wrangler). | Na próxima revisão de dependências. |
| S-20 | Regra de negócio, não de segurança. | — |
| I-3 | A busca de Pessoas leva até 5.000 pessoas para a memória da página, o mesmo conteúdo da exportação CSV. | Se o perfil de quem consulta Pessoas se ampliar. |
| E-7 | A rotina do #91 estouraria os 10 ms do plano Free com a fila acumulada; corrigida em 07/12 para um lote de 10 selos por execução, o custo de um login ([reforços](REFORCOS_20261207.md)). O container não reproduz a CPU do Worker. | Logo depois da publicação. |

I-1 (gatilhos de imutabilidade) e I-2 (forma do id do Drive no Worker) foram corrigidos no mesmo dia, a pedido do responsável, junto com o ajuste da E-7 ([reforços](REFORCOS_20261207.md)).

## O que o responsável faz (PC de casa)

1. Se ainda não fez: `-AtualizarPortais` com a `main` atual e colar `Codigo.js` e `Nucleo.js` no editor do adaptador; conferir que `RESPONDER_PARA` é um endereço `usp.br`.
2. Depois da publicação, no painel da Cloudflare: execuções agendadas do portal da equipe sem `exceededCpu` (E-7). A fila sem selo diminui a cada 5 minutos (consulta em [reforços](REFORCOS_20261207.md)).
3. No Console do D1, só leitura: as duas consultas de H-01 e H-38 em [CRITERIOS_P3.md](CRITERIOS_P3.md).
4. 31 dias depois da publicação: a linha mais antiga de `aud_navegacao` tem menos de 30 dias (H-39).

## Decisões do responsável nesta etapa

Em 07/12/2026, por cartões: os 9 critérios dos grupos 1 e 2 de [CRITERIOS_P3.md](CRITERIOS_P3.md) estão encerrados; a abertura do código ao público fica **adiada**, porque ele quer reorganizar o repositório antes (o caminho e o destino dos logs de `docs/correcoes` se decidem quando for a hora, a partir de [REPO_PUBLICO.md](REPO_PUBLICO.md)).
