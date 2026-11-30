# Rodada 151 — Formulários e períodos

## Pedido e resultado

Após ler e receber o plano da rodada 150 (PR #50), o responsável autorizou “pode prosseguir com a implementação”. Primeiro bloco funcional preparado: Configurações → Formulários e períodos, integrado ao TRT e à situação de abertura no catálogo do aluno. Outros Apps Scripts continuam usando PERIODOS; particularidades de Colação, Exclusão/retificação e modalidades de Intercâmbio ficam para as respectivas migrações.

Busca/filtro de situação/ano, calendário contínuo/sazonal em Brasília, habilitação explícita, prévia, histórico com autor e consulta sem edição. Troca de regime/desativação preserva janelas e pedidos. Cancelamento explícito só para janela futura sem pedidos: exceção restrita à programação, auditada, com guarda no batch. Nenhum pedido, documento ou semestre é apagado. Janelas não editadas preservam os instantes exatos anteriores.

## Implementação

- `INS.CADASTROS.CONSULTAR`: consulta de configuração restrita aos serviços integrados, atualmente TRT. `INS.SERVICO.SALVAR`: gravação agregada com versão de serviço e janelas, validações, auditoria de valores e rollback integral.
- Escritas permanecem no módulo `ins.mjs`; helpers de validação/projeção não escrevem. `servicoAberto`/`janelaVigente` compartilhados entre envio e projeções.
- Permissão por pessoa/setor no menu novo, sessão EQUIPE e vínculo confirmado; conta de setor no máximo lê. Apenas estas duas operações INS ganham o mapeamento do menu; demais operações continuam exclusivas do mestre.
- Migration 0050: somente perfil `ins.PORTAL_GERENCIADO` e dois mapeamentos, sem concessão automática ou semente de calendários. As 17 migrations anteriores permanecem idênticas.
- Projeção pública específica `GET /api/catalogo/formularios`, sem identidades, contagens, contatos, códigos internos ou URLs operacionais. Falha/omissão de TRT não mantém uma abertura anterior. Reconsulta na retomada e no próximo limite do servidor; sem cron.
- Confirmação de resposta perdida conserva execução/conteúdo e relê o resultado pela operação de consulta auditada quando necessário. Saída/navegação impedidas enquanto gravação estiver incerta.
- Operador `-AtualizarFormularios`: conta/UUID/marcadores/checksums, backup adicional da base real, pasta isolada com somente 0050, comparação privada de cadastro/matriz/identidades/calendário, FKs e publicação dos dois portais. Retomada não reaplica a migration. `-AtualizarPortais` continua sem escrita no D1 e exige 18 migrations nesta revisão antes de publicar.

## Validação local

| Verificação | Resultado |
| --- | --- |
| Banco — suíte completa, D1 local | **229/229**; incluindo 11 casos específicos novos. |
| Frontend + operadores | **131/131**; incluindo atualização 17→18, retomada, backup recusado e checksum divergente. |
| Migrations geradas, dados/esquema/checksums/FK | **97/97**, 18 registros e zero violações de FK. |
| Build | **4/4**: aluno/equipe conectados e reservas visuais. |
| Chromium — regressão existente | **1/1** jornada integral de Pessoas, login/conta, catálogo, acompanhamento e fila. |
| Chromium — nova jornada | **1/1**: busca, configuração, resposta perdida/mesma execução, catálogo, limite automático, desativação, preservação, consulta delegada e saída. |
| Acessibilidade | **56 combinações** sem violações nas regras WCAG A/AA verificadas pelo axe: 52 da regressão e 4 do editor novo (claro/escuro, 320/1280 px). |

A nova jornada usa navegador em **Asia/Tokyo**, localidade pt-BR, e confirma horas civis de Brasília persistidas em UTC no teste de banco. O teste do próximo limite usa uma projeção pública controlada em 100 ms; não muda relógio de produção nem espera datas reais. As capturas de interface foram inspecionadas. A suíte do operador usa CLI/transporte fictícios; aplicação real no D1 remoto é a etapa do PC autenticado.

As falhas intermediárias foram corrigidas antes da entrega: comparação do ano com parâmetro numérico no D1 exigiu conversão explícita para inteiro/texto; o seletor ganhou nome acessível explícito; escritas foram mantidas no arquivo do módulo conforme a regra arquitetural; expectativas do registro de migrations foram atualizadas para a adição 0050. A fixture de leitura delegada passou a criar a concessão que pretendia testar, sem alterar permissões de produto.

Testes usam D1 efêmero, pessoas inventadas e Google local com assinatura fictícia. Não comprovam o deploy remoto nem substituem a auditoria independente do Claude. Sem operação em Cloudflare/Google/Drive/planilhas reais, e-mail, restauração ou merge nesta rodada.

## Conferência após atualização

1. Na equipe, abrir Configurações → Formulários e períodos com a conta mestre; conferir calendário existente antes de mudar qualquer data.
2. Configurar TRT sazonal/contínuo no ano escolhido e conferir no aluno a situação correspondente. O envio permanece ensaio exclusivo da identidade mestre original.
3. Desativar e conferir fechamento/ocultação, preservando Meus pedidos e atendimento. Deixar o calendário desejado ao concluir a conferência.
4. Se desejar delegação, usar a ficha/setor existente; consultar não permite editar e aluno não ganha acesso administrativo.
5. Receber o JSON sanitizado do operador e, após a conferência funcional, encaminhar o pacote acumulado ao Claude.

Reversão de UI usa as versões anteriores registradas privadamente; não restaurar todo o D1 sobre dados posteriores. Ver [contrato operacional](../../docs/portal/FORMULARIOS_E_PERIODOS.md).


## Retorno do responsável após publicar

Revisão funcional publicada informada: `057eb8a3aaf2f5122e21fb83621b585e3522f55d`. [JSON do operador](../../docs/portal/FORMULARIOS_E_PERIODOS_PUBLICACAO_INFORMADA_20261129.json): atualização OK nos dois portais, uma migration aplicada, total 18, banco/mestre/backup preservados, importação não repetida, FK zero, sem e-mail ou operação no Drive.

O responsável confirmou que as configurações estão funcionando e anexou captura de TRT contínuo com recebimento habilitado. Evidência classificada como relato do operador e confirmação visual/funcional do responsável. Não houve acesso remoto independente a Cloudflare/D1/Google por este agente, novo ensaio ou alteração de produto neste registro. Continua pendente a auditoria do Claude, e os outros formulários mantêm o roteiro de migração próprio.
