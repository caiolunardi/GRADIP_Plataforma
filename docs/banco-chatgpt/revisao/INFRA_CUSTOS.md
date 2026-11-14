# Infraestrutura e custo — corte de 14/11/2026

D1 Free é a referência para o laboratório conforme D-016. Escolha de plano, implantação e análise de tratamento institucional são deliberações separadas. Valores abaixo em USD, sujeitos às tabelas dos provedores.

| Critério | Cloudflare D1 Free | Cloudflare D1 em Workers Paid | Supabase PostgreSQL Free | Supabase PostgreSQL Pro |
| --- | --- | --- | --- | --- |
| Preço base | US$ 0 | Workers a partir de US$ 5/mês por conta | US$ 0 | A partir de US$ 25/mês e adicionais por projeto/compute/uso |
| Banco e armazenamento | 500 MB por banco e 5 GB por conta | 10 GB por banco. 5 GB de armazenamento incluídos na cobrança; US$ 0,75 por GB-mês excedente | 500 MB de banco. 1 GB de storage de arquivos na tabela do plano | 8 GB de disco por projeto incluídos e excedente listado a US$ 0,125/GB. 100 GB de storage de arquivos incluídos |
| Leituras e escritas | 5 milhões de linhas lidas e 100 mil escritas por dia, renovação à meia-noite UTC | 25 bilhões lidas e 50 milhões escritas por mês incluídas, excedentes de US$ 0,001 e US$ 1 por milhão respectivamente | Uso dimensionado por compute, disco, conexões e rede. Tabela lista 5 GB de egress padrão e 5 GB de egress em cache | Compute, conexões e quotas por projeto. Tabela lista 250 GB de cada categoria de egress, com tarifas distintas para excedente |
| CPU e integração | Workers Free: 10 ms CPU por invocação e 100 mil requisições/dia. Limite D1 50 consultas por invocação, sujeito às regras de batch e subrequisição | Workers: teto configurável até 5 min de CPU, padrão 30 s, custo adicional por CPU e requisições. Limite D1 1.000 consultas por invocação, sujeito às regras de batch e subrequisição | Se usar Worker Free como API, o mesmo limite de borda se aplica. Conexões devem ser medidas com pooler e carga esperada | Dimensionar compute e conexões sem usar o plano do banco como prova de CPU da API |
| Concorrência | Banco individual executa consultas sequencialmente. Lote atômico D1. Limites de tamanho de instrução, parâmetros e duração | Mesmo modelo com cotas maiores. Testar pico e relatórios concorrentes com publicação | Transações PostgreSQL, MVCC, constraints e RLS. Usar papel efetivo e política verificável. Planejar locks de DDL e pool | Mesmo modelo, mais opções de capacidade. Definir custos do pool e conexões da integração |
| Recuperação | Time Travel 7 dias. Manter exportação externa aprovada e testar restauração isolada | Time Travel 30 dias, sujeito à mesma necessidade de verificar recuperação independente e efeitos externos | Exportação lógica e retenção sob responsabilidade do projeto. Oferta Free lista pausa após uma semana de inatividade | Backups diários por 7 dias no Pro. PITR é adicional. Tratar separadamente objetos de storage e restauração do PostgreSQL |
| Região, rede, observabilidade | D1 não executa na América do Sul na referência consultada. Jurisdições listadas são UE, EUA e FedRAMP. Medir latência do usuário até o Worker e o banco | Mesma limitação de disponibilidade geográfica do D1. Consultar metadados do D1, painel e API de analytics | Região específica AWS São Paulo (sa-east-1) consta da lista. Verificar disponibilidade do plano e localização de backup, logs, suporte e produtos associados | Mesmo critério. Logs, acesso institucional, suporte, RPO/RTO e egress precisam de modelo aprovado |
| Portabilidade | Dados relacionais exportáveis em SQL do motor; triggers/STRICT/operadores, lotes e APIs D1 demandam tradução | Idem, separar migração lógica e operação de restore | Exportação por ferramentas PG. Policies, extensões, funções e configurações Supabase demandam inventário | Idem, incluindo backup operacional e dependências associadas |

Fontes primárias consultadas: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/), [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/), [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Supabase pricing](https://supabase.com/pricing), [regiões](https://supabase.com/docs/guides/platform/regions), [backups](https://supabase.com/docs/guides/platform/backups), [conexões PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres) e [RLS PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).

## Medições e projeções

O D1 local forneceu `rows_read`, `rows_written` e `size_after`. O teste soma as leituras e escritas de cada instrução no lote, incluindo os efeitos que o runtime contabiliza para índices e gatilhos. `size_after` foi 655.360 bytes após cada lote desta amostra. É o tamanho do banco sintético no ponto do teste. [Log com metadados por instrução](../evidencias/r5-d1-worker-linux.log).

| Lote medido | Instruções | Linhas lidas | Linhas escritas |
| --- | ---: | ---: | ---: |
| Submeter exclusão com 2 itens | 9 | 30 | 33 |
| Transicionar com nota e aviso | 6 | 26 | 20 |
| Publicar grade com 2 horários | 8 | 61 | 21 |
| Reservar job de recibo | 5 | 18 | 13 |
| Encerrar tentativa com resultado incerto | 6 | 20 | 12 |

O exemplo sintético com submissão, transição, reserva de recibo e conclusão incerta soma 26 instruções, 94 leituras e 78 escritas nos quatro lotes medidos. A amostra exclui o lote de consulta de idempotência anterior à gravação, leituras HTTP, retentativas, execução Workspace e reconciliação posterior. O teste de publicação de grade é uma operação independente.

Para projetar consumo com medições representativas, usar R(dia) = Σ frequência(operação) × linhas_lidas(operação) + leituras de suporte e W(dia) = Σ frequência(operação) × linhas_escritas(operação) + escritas de suporte. Contabilizar jobs, retentativas e o efeito de índices uma única vez. Medir p50, p95 e p99 de duração e dispersão de linhas. Para Free, comparar totais e picos com as cotas e o restante da conta. Para Paid, além da mensalidade Workers, somar max(R(mês)−25 bilhões,0)/1 milhão × US$ 0,001, max(W(mês)−50 milhões,0)/1 milhão × US$ 1, storage excedente × US$ 0,75 e demais cobranças. Comparar Supabase pela configuração de compute, disco, conexões, egress e backups. Capacidade diária, latência e uso de CPU institucionais continuam sem medição.

O órgão responsável deve validar transferências, contratos, local de processamento, privacidade, retenção e escopo institucional. Escolher uma região de hospedagem é um item técnico desse exame. [ANPD — Assuntos Internacionais](https://www.gov.br/anpd/pt-br/assuntos/assuntos-internacionais).
