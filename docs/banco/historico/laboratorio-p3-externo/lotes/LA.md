# LA — bloqueio, escopo e revogação em uma rodada

26/11/2026. Laboratório P3 externo; produto original `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` preservado. O Worker de homologação foi relatado em `06949b7beeba4d1d2211ad755722e541b3b74e52`; reconfirmar a prova de publicação antes de executar. Os módulos ACE/PES/INS usados por LA não fazem parte do patch GRA-2-A1.

| Critério | O executor faz | Alcance máximo no host |
|---|---|---|
| H-12 | Leitura positiva; bloqueio por `ACE.IDENTIDADE.BLOQUEAR`; duas sessões terminam com `BLOQUEIO`; cookie antigo recebe `CONTA_BLOQUEADA` | PARCIAL: falta novo login Google real após bloqueio |
| H-23 | Conta de setor lê pessoa da unidade e recebe `FORA_DO_ESCOPO` fora dela | Proposta de fecho com identidade e sessão sintéticas |
| H-24 | Conta de setor com `ins.ADMINISTRADOR` não cria habilitação (`CONTA_DE_SETOR`); continua lendo a própria unidade | Proposta de fecho com identidade e sessão sintéticas |
| H-04e | Revoga por API uma admissão consumida de fixture; conta bloqueada, sessão encerrada no mesmo instante e próxima operação negada | Proposta de fecho do comportamento de revogação; sem novo login/primeiro acesso Google |

Todas as propostas dependem de revisão da prova e aceitação expressa da equivalência sintética. **O teste local não encerra nenhum desses critérios.** H-04f/H-48/H-49 não são executados por LA.

## Fixture e efeitos

- Quatro identidades, cinco pessoas, cinco atribuições, cinco sessões, uma admissão consumida, uma unidade/tipo/curso e um vínculo SERVIDOR, todos novos e fictícios. Não utiliza a identidade `identidade_teste` da configuração antiga.
- Um dos perfis é `ace.ADMINISTRADOR`, somente na pessoa fictícia administradora desta rodada. Tokens de sessão duram 30 minutos e só ficam no plano privado; o D1 recebe hashes SHA-256. A limpeza revoga os perfis, bloqueia as quatro contas e encerra as sessões.
- A admissão precisa do formato `@gmail.com` por CHECK do schema. O endereço aleatório é uma fixture de formato: nenhum Gmail é criado, consultado, contatado ou declarado existente. As outras contas usam domínio `.invalid`; sujeitos são aleatórios e não são identidades Google utilizáveis.
- Carga e limpeza auditadas; sem `DELETE`. Cadastros fictícios permanecem identificáveis para auditoria, com unidade/vínculo encerrados e curso/tipo inativos. Conta, admissão e perfis reais não são alvos.
- Dez operações HTTP no host, sem envio de e-mail, Google, Apps Script, fila do adaptador, mudança de relógio, configuração global, produto, migration, deploy, restauração ou merge.

O caso local adicional de login usa o verificador original com RSA/JWKS do próprio teste. O host não fornece esse gancho e nunca recebe token Google fabricado.

## Operação pelo agente

Use um clone próprio desta revisão e o checkout original limpo. Não substitua arquivos do preparo antigo nem os planos de B4/B5. A configuração privada fica fora do Git; derive uma cópia da config já conferida e defina `lotes_autorizados: ["LA"]` somente nessa cópia. Use nova pasta de saídas da rodada. Preserve os campos de alvo/prova existentes; LA não exige `apps_script`/`recursos_google`, mas campos presentes continuam sujeitos à validação. Confirme conta/UUID/perfil contra a prova P2, catálogo 5/5, 14 migrations e FK zero.

```powershell
# $lab e $configLA são caminhos privados já localizados pelo agente.
# Plano: nenhuma chamada remota e nenhuma sessão criada.
node (Join-Path $lab 'laboratorio/p3-externo/executar.mjs') --config $configLA --lote LA
# Uma execução, após o gate Docker e a conferência do plano.
node (Join-Path $lab 'laboratorio/p3-externo/executar.mjs') --config $configLA --lote LA --executar
```

O CLI reutiliza autorização por alvo e nível, configuração Wrangler exclusiva, preflight, backup e bookmark antes de escrever. A autorização desta preparação é para a rodada sintética no mesmo D1 de homologação já conferido, depois do gate; não exige um novo pedido genérico ao responsável.

**Resultado esperado no host, quando as provas presentes passam:** H-23/H-24/H-04e `PROPOSTA_DE_FECHO`; H-12 `PARCIAL`; limpeza `CONFIRMADA`; resultado geral **FAIL e exit 2**, pois falta o login real de H-12. Este FAIL preserva uma pendência conhecida e não autoriza repetir o lote nem mudar o veredito para PASS. Anexe o resultado e as provas, caso a caso, para revisão.

## Falhas e retomada

- Nunca repetir uma rodada encerrada para tentar obter PASS. O plano é imutável, conferido por hash no jornal e em marcador de propriedade no D1.
- O `finally` limpa após falha HTTP, resposta divergente e carga interrompida. A limpeza exige marcador do plano e correspondência de todas as linhas presentes com os campos de propriedade; colisão ou propriedade alterada causa recusa antes de mudar a linha externa.
- Uma carga parcial **reconhecida** na retomada não é completada: o executor recusa novos HTTP e apenas limpa. Qualquer evento de prova já existente impede repetir as operações; faz a limpeza e registra FAIL.
- Trava antiga após processo morto exige diagnóstico de processo e jornal antes de remover o arquivo de trava. Não gerar novo plano enquanto o anterior tiver efeitos pendentes.
- Falha original e falha de limpeza ficam separadas. Limpeza divergente permanece FAIL e requer diagnóstico dirigido com os planos privados, sem restauração ou SQL amplo.
- `--executar --apenas-conferir` só consulta D1 e não usa HTTP. Sem as observações HTTP da execução, devolve PARCIAL/FAIL; não transforma consulta isolada em prova de ponta a ponta.

## Evidências

Guarde plano, backup, bookmark, jornal, log nativo/Docker, resultado e diagnósticos fora do Git. O JSON de resultado não inclui tokens, e-mails nem IDs operacionais. Antes de publicar, ainda faça revisão de sanitização e inclua método, versão, instante, casos parciais e limpeza. Compare também o estado externo final com o retrato privado anterior; o digest do driver cobre a janela dos casos, e a consulta final confirma o encerramento da fixture.
