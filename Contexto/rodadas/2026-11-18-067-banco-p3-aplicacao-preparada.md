# Rodada 067 — Roteiro da aplicação do P3 pronto e validado localmente

**Data:** 18/11/2026 (São Paulo).
**Solicitação:** o responsável pediu o próximo passo após a confirmação do preflight OK da rodada 066 e a indicação de aplicar as migrations do P3.
**Código auditado:** `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`, PR #22.
**Operação remota:** continua sendo executada pelo responsável (D-040).

## Entrega

[Roteiro de aplicação](../../docs/auditorias/banco-p3-20261118/APLICACAO_P3.md) e `aplicar_p3.mjs`, reutilizando o `conferir_preflight.mjs` corrigido. O programa confere 29 hashes de fontes, prepara cópias LF das migrations, executa a matriz local de 72 itens, reconfirma a conta/nome/UUID e o preflight, confere o catálogo do prefixo existente e salva backup SQL e marcador de recuperação.

Antes da primeira escrita repete a conferência do alvo e das reservas e verifica estabilidade da prova, configuração e histórico. Aplica as pendências do conjunto auditado e exige 13 migrations, catálogo 5/5, checksums iguais e zero violações de FK. Repete o comando e exige ausência de pendências.

Não publica Worker, não configura segredos e não cria/exclui D1. Nenhuma migration ou regra de negócio do Claude foi modificada.

## Validação executada

**16/16 controles** com SQLite real e transporte Wrangler simulado. Foram cobertas aplicação, repetição, CRLF, retomada do prefixo 9, recusas de alvo/checksum/catálogo/FK, exportação vazia, marcador inválido, reserva após backup, alteração local de fonte, falso sucesso, falha após a 0041 e segunda aplicação sem confirmação.

**Wrangler 4.162.0 real, exclusivamente local:** partiu de P2 povoado com as duas pessoas fictícias do ensaio aprovado; passou por `8 -> 13 -> 13`, preservou as duas pessoas e conferiu 72/72, catálogo 5/5 e FK zero. Foram feitas duas exportações locais e 29 chamadas CLI locais. Conta/listagem/info e marcador Time Travel foram simulados. Node v24.22.3/Linux.

[Evidências dos controles](../../docs/auditorias/banco-p3-20261118/VERIFICACOES_APLICACAO.jsonl) · [Ensaio CLI local](../../docs/auditorias/banco-p3-20261118/WRANGLER_APLICACAO_LOCAL.json).

O adaptador do teste constrói as coleções do retrato a partir das consultas reais do SQLite em memória, preservando os arrays do contrato do D1; nesta versão do SQLite embutido no Node os subtipos JSON de subconsultas foram observados como texto. A consulta original do retrato foi exercitada sem essa adaptação pelo Wrangler local real e passou. Nenhuma alteração na consulta auditada foi necessária.

## Limites e continuidade

**Aplicação remota ainda não executada nesta entrega.** O auditor não operou a conta Cloudflare, não criou recursos e não acessou Google. O resultado remoto só será registrado após a saída do responsável. Não há aceite integral antecipado do P3.

A exportação de segurança é bruta, e a restauração segue o procedimento do P1; nenhum teste novo de recuperação foi declarado. Falha parcial não provoca restauração automática, e retomada exige prefixo íntegro e catálogo/FK corretos.

Próxima ação: responsável executar o roteiro na pasta privada do preparo já confirmado e compartilhar apenas o resumo JSON. Após confirmar aplicação e catálogo, continuar a configuração Google/OAuth/Apps Script de teste e cinco segredos, publicação isolada e cenários da homologação. D-040, D-042 e D-046 preservadas; sem decisão institucional nova, CI, merge ou alteração da branch do Claude.
