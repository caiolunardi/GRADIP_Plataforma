# Formulários e períodos — primeiro bloco funcional

Implementação autorizada após o [plano da rodada 150](PLANO_FORMULARIOS_E_PERIODOS.md). A fonte nova de prazo é o D1, começando pelo Trancamento Total. Os formulários Apps Script continuam com o controle antigo até sua migração individual.

## Operação pela equipe

1. Entre no Portal dos Servidores e abra **Configurações → Formulários e períodos**.
2. Escolha o ano; a busca por nome e o filtro de situação são locais e imediatos.
3. Em Trancamento Total, clique **Configurar**. Outros formulários estão identificados como em preparação, sem fingir que a nova tela altera o sistema antigo.
4. Escolha **Contínuo** ou **Sazonal** e deixe **Recebimento habilitado** conforme a necessidade. Para sazonal, preencha abertura/encerramento de pelo menos um semestre; o outro pode ficar vazio se ainda não tiver programação.
5. Confira o resumo e clique **Salvar configuração**. O histórico mostra instante e responsável. A gravação entra em vigor no servidor após o sucesso.

Datas usam o horário de Brasília, mesmo com computador em outro fuso. O semestre é a referência selecionada, não uma inferência da data; uma janela pode atravessar mês/ano. Abertura é no início do minuto e encerramento inclui o minuto inteiro, até `:59.999`. A decisão final é o instante do recebimento no banco.

**Desativar recebimento** exige confirmação, fecha novos envios e oculta o cartão no catálogo do aluno. Acesso direto informa o fechamento. Meus pedidos e atendimento da equipe continuam acessíveis. Trocar para contínuo ou desativar não apaga programações nem pedidos.

Janelas existentes que não foram editadas ficam fora do payload e conservam seus instantes exatos. Editar suas datas reconverte explicitamente os horários exibidos em minutos; não há alteração automática de segundos ao salvar apenas regime/habilitação. Uma janela já iniciada ou referenciada por pedido não pode ser removida. Programação futura sem pedidos pode ser cancelada explicitamente: a exclusão é auditada, inclusive valores anteriores. Nenhum semestre institucional ou pedido é apagado.

Se outra sessão salvar antes, a versão é recusada; volte à lista e atualize. Se a resposta de uma gravação se perder, use **Confirmar a mesma gravação**: a execução/conteúdo são os mesmos. Navegação e saída da conta ficam impedidas enquanto a confirmação estiver pendente. Após confirmação de uma repetição, a tela relê a configuração pela operação auditada de consulta. Nunca inventa sucesso local.

**Trancamento Total continua em ensaio exclusivo da administração mestre**, sem ato acadêmico ou envio de e-mail. Configurar datas não autoriza novos alunos a participar. A abertura/fechamento automático não exige rotina diária, Apps Script ou computador ligado.

## Acessos

A administração configura **Formulários e períodos** na ficha de uma pessoa ou do setor existente. A seção Configurações também respeita o limite por seção. Sem acesso é o padrão; só cargo, cadastro ou vínculo de equipe não concedem configuração.

| Nível | Tela e API |
| --- | --- |
| Sem acesso | Não consulta nem salva. |
| Consultar | Lista, calendário e histórico; campos desabilitados, sem botão Salvar. |
| Editar | Consulta e grava a configuração autorizada. |
| Conta de setor | No máximo consultar, mesmo se houver uma concessão de edição por engano. |

A permissão requer sessão EQUIPE, vínculo confirmado, atribuição válida e nível do menu no batch. Revogação após o preparo impede a escrita. Delegar este menu não libera edição de unidades, habilitações, perfis ou outros serviços `ins`.

## Contratos

| Rota/operação | Contrato deste bloco |
| --- | --- |
| `POST /api/operacoes/INS.CADASTROS.CONSULTAR` | Sessão EQUIPE e menu nível ≥1. `dados.ano` opcional; ano corrente em Brasília por padrão. Somente serviços integrados, hoje TRT. |
| `POST /api/operacoes/INS.SERVICO.SALVAR` | Sessão EQUIPE, conta pessoal e menu ≥2. Atualiza serviço e até duas janelas em um batch auditado. |
| `GET /api/catalogo/formularios` | Somente no Worker ALUNO com `FORMULARIOS_ATIVO=1`, sem sessão. Projeção pública explícita e `no-store`; query string é recusada. |

Consulta administrativa devolve ano, instante, capacidade de edição, sinalizador de ensaio e dados do formulário: código, regime/ativo/versão, situação, datas vigentes/próximas, janelas do ano e janelas de outras referências para calcular a prévia, além das dez últimas alterações desta operação. O histórico usa o nome atual do responsável registrado no evento; valores anteriores/novos completos ficam em `aud_alteracoes`.

Gravação usa o envelope padrão `execucao_id` + `dados`:

```json
{
  "codigo": "CODIGO_ESTAVEL_DO_SERVICO",
  "versao": 1,
  "regime": "SAZONAL",
  "ativo": true,
  "ano": 2027,
  "janelas": [{
    "id": "00000000-0000-4000-8000-000000000001",
    "periodo": "20271",
    "versao": 0,
    "abertura": "2027-02-01T08:00",
    "encerramento": "2027-02-10T23:59"
  }]
}
```

UUID acima é fictício. Versão zero cria janela; versão positiva corrige a existente. Cancelar usa somente `id`, `periodo`, `versao` e `remover:true`. Janelas omitidas são preservadas; contínuo exige lista vazia. Código só aceita o serviço cujo módulo é TRT neste bloco. O backend confere formatos, versões, referências, calendário real e sobreposição com todas as janelas, inclusive outros anos. Regime sazonal habilitado exige janela remanescente no ano selecionado. Pode criar o semestre institucional ausente, sem tocar em retificação.

A projeção pública contém apenas identificador de rota, nome, situação/regime, visibilidade, abertura/encerramento e instante do servidor. Sem pessoas, contagens, códigos internos, contatos, IDs do Google ou endereços operacionais. Usa o mesmo motor de serviço/janelas do envio. Recebimento aberto de TRT é apresentado como **Ensaio restrito** na base real. Configuração ausente, retorno incompleto e falha de consulta nunca liberam o cartão. A tela atualiza ao abrir, retomar, pedir atualização ou alcançar o próximo limite informado pelo servidor.

## Banco, atualização e reversão

A migration **0050_ins_formularios.sql**, gerada do DDL anotado, acrescenta somente `ins.PORTAL_GERENCIADO` e as duas operações acima. Total esperado: **18 migrations**. Não altera pessoas, matriz, atribuições, serviços ou calendário. Não concede direitos a usuários; o mestre delega pela ficha/setor.

Na instalação sobre a base real de 17 migrations, usar **`ImportarPessoas.ps1 -AtualizarFormularios`** da revisão fixada entregue ao responsável. Este modo:

- Confere conta, UUID, marcador real, importação concluída, versões/bindings dos dois Workers e os nomes/checksums de todas as migrations.
- Preserva a custódia original e cria outro backup privado da base já importada antes da nova escrita.
- Isola e aplica apenas 0050. Compara antes/depois os cadastros, contatos, vínculos, pastas, setores, identidade mestre, identidades, matriz, atribuições e calendário; confere FKs.
- Publica os dois portais com a funcionalidade habilitada. Se já houver 18 migrations corretas, não reaplica. Pode retomar após publicação parcial usando o mesmo preparo.

**`-AtualizarPortais` continua sem escrita no D1**; nesta revisão exige as 18 migrations antes de publicar. Não usar a importação sem switch para instalar esta funcionalidade. `-Plano` não executa chamadas remotas. Preparos, backups, fontes reais e segredos ficam fora do Git.

Reversão de publicação: recuperar as versões anteriores registradas privadamente, conferindo Workers/binding. A adição de metadados pode permanecer sem ser usada; não apagar perfis nem restaurar todo o banco sobre alterações posteriores. Correções de calendário são feitas pela API com versão/auditoria. O backup é custódia para recuperação avaliada, não uma instrução de restauração automática.

Colação, Exclusão/retificação e modalidades de Intercâmbio permanecem no próximo bloco, junto da migração dos respectivos formulários. Não há integração de escrita com a planilha `PERIODOS` nesta entrega.


## Exceção de apresentação: Colação de Grau (B7)

A tela COL não usa as duas seções semestrais do editor genérico: apresenta **um prazo de recebimento e o semestre acadêmico da colação**, salvos juntos. O prazo pode atravessar o ano, e o ano de conclusão é derivado do semestre pelo servidor. O editor é Formulários e períodos → Pedido de Colação de Grau; Diplomas conserva somente modelos, cerimônia e signatário. A configuração completa exige edição nos dois recursos, sem ampliar os acessos existentes. Janelas anteriores ficam preservadas e o catálogo só considera a janela da referência atual. Contrato e validação em [Colação/Diplomas](../formularios/COLACAO_DIPLOMAS.md#configuração-completa-do-recebimento--contrato-da-api). As regras e o editor genérico dos demais formulários permanecem.
