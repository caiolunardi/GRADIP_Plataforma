# Roteiro para ligar as filas e para voltar

**Nada daqui foi feito no portal real.** O mesmo caminho foi ensaiado com dados fictícios em `tests/banco/ate_ponta_a_ponta.test.mjs` e, na tela, em `laboratorio/pessoas-reais/filas.browser.test.mjs`. Cada passo abaixo depende da palavra do responsável.

## O que precisa estar pronto

- [ ] Semana de observação da 1A encerrada, sem recusa inesperada aberta ([roteiro](../etapa-1a/OBSERVACAO.md)).
- [ ] Parecer independente da 1B aceito e PR integrado.
- [ ] Cada pessoa da equipe já entrou uma vez com a própria conta, e a conta foi confirmada em Comunidade IPUSP. **Conta de setor não vê pedido nenhum com as filas ligadas.**
- [ ] Permissão dada a cada pessoa nos serviços que ela atende. Quem não tem permissão de alterar no serviço não aparece na lista para receber.
- [ ] Setor em todo serviço e chefia em exercício em todo setor, ou "Qualquer pessoa do setor" marcado no serviço. A tela não deixa ligar sem isso.
- [ ] Horário combinado, de preferência no começo do dia, com a chefia disponível para distribuir.

## 1. Publicar com as filas desligadas

Publicar pelo `publicar.ps1`. Ele aplica a migration 0082 antes do Worker, mostra o ponto de retorno do banco e conserva as chaves que já existem. O `ImportarPessoas.ps1 -AtualizarPortais` **apaga as duas chaves** e não serve aqui. O Apps Script não muda.

Conferir que nada mudou: menu igual, um pedido de cada serviço abre, as listas têm os mesmos totais. Com a chave ausente, nenhuma consulta nova sobre os pedidos roda.

## 2. Copiar o banco e contar

1. Anotar o ponto de retorno que o `publicar.ps1` mostrou. Vale por 7 dias no plano gratuito.
2. Fazer a cópia completa, fora do repositório. **O arquivo tem dados pessoais:** guardar só em pasta institucional e apagar depois da semana de uso. O banco fica parado enquanto a cópia roda.

   ```powershell
   .\.publicacao\ferramentas\node_modules\.bin\wrangler.cmd d1 export gradip-demo-congregacao-20261130 --remote --output "<pasta institucional>\antes-das-filas.sql"
   ```

3. Contar os abertos por formulário no console do D1 e guardar o resultado:

   ```sql
   SELECT CASE s.tipo_codigo WHEN 'MIX' THEN (SELECT servico_codigo FROM mix_pedidos WHERE solicitacao_id=s.id) ELSE s.tipo_codigo END AS servico, count(*) AS n
     FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo
    WHERE e.classe='ABERTA' GROUP BY 1
   UNION ALL SELECT 'BUSP.FINANCEIRO', count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='AGUARDANDO_FINANCEIRO'
   UNION ALL SELECT 'SOL.IDENTIFICACAO', count(*) FROM sol_solicitacoes WHERE identificacao_estado='PENDENTE'
   UNION ALL SELECT 'DIP', count(*) FROM dip_processos WHERE cancelado_em IS NULL AND diploma_expedido=0;
   ```

   A 2ª via do BUSP que está na Contabilidade aparece em `BUSP` e em `BUSP.FINANCEIRO`, porque são duas etapas com responsáveis próprios. Um pedido com identificação pendente também conta nas duas filas.

## 3. Abrir a tela e conferir a prévia

1. No painel da Cloudflare, no Worker da equipe (`gradip-servidores-beta`), em **Settings**, **Variables and Secrets**, adicionar uma variável do tipo **Text** com nome `CHAMADOS_1B` e valor `ligada`, e usar **Deploy**. A `CHAMADOS_1A` continua como está. Não pôr nada no Worker do aluno.
2. Sair e entrar no portal. Nada muda ainda para a equipe.
3. Em **Configurações**, **Cargos**, abrir a aba **Filas por pessoa**. Todos os serviços devem dizer **Pronto**.
4. Comparar a coluna **Abertos** com a contagem do passo 2. Os números têm de ser iguais, serviço por serviço. Se não forem, **parar** e avisar quem desenvolve.

## 4. Ligar

1. Usar **Ligar as filas**, ler o resumo e confirmar. A contagem do instante fica guardada no histórico.
2. Conferir, com a chefia de cada setor, que a soma dos cartões do painel é a contagem do passo 2, mais o que chegou no intervalo. Tudo começa em **Sem responsável**.
3. Pedir a uma pessoa da equipe que abra a Central: a fila dela está vazia.

Quem estava com o portal aberto só percebe ao abrir a próxima tela. Ninguém recebe e-mail.

## 5. Distribuir o que já estava aberto

A chefia abre **Pedidos anteriores**. A aba dos abertos mostra um grupo por formulário. Cada confirmação leva a prévia que está na tela: se algum pedido mudou no meio, nada é gravado e a tela mostra qual.

Depois, sem pressa: diplomas em andamento por colação, e concluídos só para quem precisar consultar.

## 6. Primeira semana

| Quando | O que conferir |
|---|---|
| Todo dia, no fim do expediente | A soma dos cartões bate com a coluna **Abertos** da aba Filas por pessoa |
| Todo dia | Nenhum pedido em **Sem responsável** há mais tempo do que o combinado |
| Todo dia | A faixa de e-mails da Central não mostra envio parado |
| Quando alguém disser "não acho o pedido" | O mestre usa **Ver como** com aquela pessoa, e procura o pedido no painel do setor |

A etapa 2 só pode começar depois de uma semana de uso sem pedido perdido e com a Frente A completa em produção. Esta semana é outra, e não a da observação da 1A.

## Voltar

**Voltar sem perder nada.** Em **Cargos**, **Filas por pessoa**, usar **Voltar ao modo anterior**. Na mesma hora cada pessoa volta a ver todos os pedidos dos serviços em que tem permissão. Responsáveis, histórico, cargos e configurações ficam guardados e valem de novo ao religar. O pedido que chegar no intervalo entra em **Sem responsável** quando as filas forem religadas.

**Parada de emergência.** Se a tela não abrir, apagar `CHAMADOS_1B` na Cloudflare e usar **Deploy**. O portal da equipe volta ao comportamento anterior sem consultar as tabelas novas. Enquanto a virada continuar gravada como ligada no banco, o pedido novo segue sendo distribuído no envio do aluno. Assim que a tela abrir, voltar também por ela.

**Voltar o código.** Os números das versões anteriores saem no resumo do `publicar.ps1`. As tabelas da 0082 podem ficar: o código anterior não as usa.

**Voltar o banco** desfaz também todos os pedidos recebidos depois do ponto. É o último recurso, e só com autorização própria.

Voltar na hora se:

1. alguém vê pedido que não é dele nem do setor que chefia;
2. um pedido some da soma do painel;
3. alguém não consegue concluir um pedido que está com ele;
4. o portal fica visivelmente mais lento, ou aparece erro de limite do banco.

## Depois da etapa 2

Com chamado aberto, a 1B **não** pode ser desligada: chamado não tem tela anterior, e ficaria escondido com o prazo correndo. Hoje não existe chamado, e por isso essa trava ainda não está no código. **A etapa 2 precisa entregá-la** junto com a primeira tabela de chamados (arquitetura, seção 18.4).
