# Rodada 167 — calendário COL recusado na primeira configuração

Data: 03/12/2026. Continuidade da B7, durante a avaliação do responsável antes do aceite/merge.

O responsável informou a publicação de `7c19378` nos dois portais e a atualização do Apps Script. A revisão tinha sido revalidada como APTO pelo Grok (`47f470a`). A tentativa de configurar o calendário de Colação apresentou “Este formulário ainda não pode ser configurado por esta tela”.

Causa comprovada localmente: `INS.SERVICO.SALVAR` mantinha uma lista própria com TRT/HAB/EXC/TRP, enquanto `FORMULARIOS` e as consultas já incluíam COL. A correção usa a mesma lista compartilhada para leitura, catálogo público e gravação. Preserva permissão de edição, versão, validação de datas, auditoria e ensaio exclusivo da identidade mestre.

Os testes anteriores de B7 ativavam COL e preenchiam a referência diretamente no banco de teste. O novo caso do navegador parte do estado inicial da migration, configura o calendário e a referência pelos portais, envia o ensaio com anexos e confere recusa da conta que não é mestre. Três testes novos do banco reproduzem o erro antigo e verificam a correção.

[Relatório e resultados](../../docs/correcoes/b7-calendario-20261203/RELATORIO.md) · [Publicação anterior informada](../../docs/correcoes/b7-calendario-20261203/PUBLICACAO_INFORMADA.md).

Nenhuma migration, dependência ou fonte do Apps Script foi alterada. O agente não publicou código nem acessou D1/Google reais. A atualização do PR e o comando fixado tornam a correção disponível para o responsável retestar; a liberação aos alunos e o merge continuam pendentes.
