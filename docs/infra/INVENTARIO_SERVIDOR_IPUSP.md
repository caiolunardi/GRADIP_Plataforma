# Inventário do servidor do IPUSP e contexto para migração do GRADIP

Consolidado em **04/12/2026** para futura retomada pelo Claude Code ou outro agente executor. Este inventário complementa o [guia de acesso SSH e homologação](SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md), que contém o comando de login.

**Situação:** servidor disponível e login de Caio realizado; adaptação e implantação do GRADIP ainda não iniciadas. Primeiro concluir e validar o portal no ambiente atual. A existência do acesso não autoriza, por si só, operações remotas ou mudanças nos serviços compartilhados. A tarefa que gerou este documento foi exclusivamente documental.

## 1. Fontes e grau de confirmação

| Referência | Fonte recebida | O que permite afirmar |
| --- | --- | --- |
| S1 | PDF de Rodrigo, “Servidor ipcomunica: manutenção, acesso e continuidade”, atualizado em 04/12/2026, seis páginas. | Arquitetura existente de Listmonk/Caddy, rede, backup, manutenção e pendências declaradas pelo administrador. |
| S2 | Mensagem de Rodrigo a Caio com hardware e preparação da homologação, em 04/12/2026. | CPU, memória, espaço livre e consumo informado; usuário `gradip`, porta proposta e responsabilidades. Citava inicialmente Docker Rootless. |
| S3 | Complementos posteriores de Rodrigo em 04/12/2026. | O ambiente entregue ao GRADIP usa **Podman + podman-compose rootless**; o Docker do Listmonk/Caddy permanece separado. Esta informação prevalece sobre a menção inicial a Docker Rootless para o GRADIP. |
| S4 | Transcrição de login SSH bem-sucedido enviada por Caio em 04/12/2026. | Acesso com chave ao usuário `gradip`, hostname, versão exibida do sistema/kernel e valores instantâneos do banner. |

O agente documental não acessou o servidor, não fez varredura de rede e não confirmou versões de pacotes, isolamento, backups, disco ou serviços. As fontes foram recebidas nesta conversa; os segredos e o PDF original não foram incorporados ao Git. Os dados transcritos abaixo permitem a retomada sem depender do acesso a essa conversa.

## 2. Hardware, armazenamento e capacidade informada

| Item | Valor conhecido | Fonte e limite |
| --- | --- | --- |
| Tipo de servidor | PC físico localizado no Instituto de Psicologia da USP. | S1, p. 1. Não é uma VM dedicada ao GRADIP. |
| CPU | **AMD Ryzen 3 3200G, quatro núcleos.** | S2. Frequências, threads, limites e capacidade sob carga não foram medidos pelo agente. |
| Arquitetura | `x86_64`. | S4. |
| Memória total | **30 GiB.** | S2; não arredondar para outra capacidade nominal como se tivesse sido confirmada. |
| Memória livre informada | Aproximadamente **29 GiB**, no momento da mensagem. | S2. Valor dinâmico, não reserva exclusiva. |
| Consumo dos serviços existentes | Listmonk e Caddy somavam **menos de 110 MiB**, segundo Rodrigo. | S2. Não é uma medição de pico nem comprovação de todos os processos do host. |
| Disco principal | SSD SATA, descrito como cerca de **477 GB**. | S1, p. 1. Fabricante, modelo, saúde e capacidade efetiva a reconferir. |
| Espaço livre informado | Aproximadamente **429 GB**. | S2. Unidade e medição originais preservadas; não é cota do GRADIP. |
| Outro disco | HDD antigo descrito como `sda`; SSD descrito como `sdb`. | S1, p. 6. Remoção do HDD e independência do boot ainda eram pendências. Nomes de dispositivos devem ser reconferidos antes de qualquer manutenção. |
| Nobreak | Ausente no documento inicial. | S1, p. 5–6; não houve confirmação posterior de instalação. |

### Fotografia do banner de login de Caio

Instante apresentado pelo servidor: **04/12/2026 às 18:00:59 UTC (15:00:59 em São Paulo)**. Esta é a hora exibida no banner, sem aferição independente do relógio.

| Indicador | Valor exibido |
| --- | --- |
| System load | `0.04` |
| Temperatura | `39.0 C` |
| Filesystem raiz | `3.4% of 467.35GB` utilizados, conforme o texto do banner. |
| Processos | `182` |
| Uso de memória | `2%` |
| Uso de swap | `0%` |
| Usuários conectados no banner | `0` — fotografia do MOTD, não conclusão sobre sessões ou disponibilidade. |

O tamanho da raiz exibido pelo Ubuntu, o tamanho nominal do SSD e o espaço livre da mensagem são registros diferentes. Não converter unidades nem declarar divergência ou equivalência sem nova medição com `lsblk`/`df`. Ainda faltam medições de CPU, I/O, concorrência e crescimento do banco para dimensionar a produção.

## 3. Sistema operacional e rede

| Item | Informação conhecida | Fonte |
| --- | --- | --- |
| Sistema | Ubuntu Server **26.04.1 LTS**. | S1 e S4. |
| Kernel exibido | `7.0.0-43-generic`, GNU/Linux `x86_64`. | S4. |
| Hostname | `ipcomunica`. | S1 e prompt de S4. |
| IPv4 fixo | **`143.107.146.33/23`**. | S1, p. 1. |
| Gateway | `143.107.146.1`. | S1, p. 1. |
| Interface | `enp4s0`. | S1 e S4. |
| Configuração de rede | `/etc/netplan/00-installer-config.yaml`. | S1, p. 1. Apenas referência; manutenção do host é do administrador. |
| Portas já descritas | `22` SSH; `80` e `443` Caddy. | S1, p. 2. Não é resultado de varredura atual. |
| Porta proposta ao GRADIP | `8080` para aplicação web em homologação. | S2/S3. Não foi verificado listener, exposição ou acesso HTTP pelo agente. |
| Alcance do SSH | Rodrigo relatou testes a partir da USP e de sua casa. Caio depois informou o próprio login bem-sucedido. | S1 e S4; a rede de origem do teste de Caio não foi identificada. |
| Relógio | Chrony com `a.ntp.br`, `b.ntp.br` e `c.ntp.br`. | S1, p. 3. Configuração em `/etc/chrony/sources.d/ntpbr.sources`. |

Os servidores padrão Ubuntu com NTS não sincronizaram nessa rede, segundo S1. Relógio atrasado já causou erro de `apt update` por arquivo Release ainda não válido. Confirmar sincronização na retomada, também por sua relação com sessões, bilhetes e integração Google.

No login de Caio havia aviso de reinicialização necessária, 15 atualizações disponíveis, quatro delas de segurança padrão e duas atualizações adicionais via ESM Apps. São avisos daquele instante, não estado atual confirmado. Não habilitar assinaturas, atualizar ou reiniciar o host por inferência; Rodrigo deve coordenar a manutenção com os demais serviços.

## 4. Acesso, contas e separação dos ambientes

| Conta/ambiente | Papel conhecido | Limite para a migração |
| --- | --- | --- |
| `gradip` | Usuário criado para o GRADIP, com SSH por chave e ambiente Podman rootless, conforme S3. Login confirmado em S4. | Nenhum privilégio `sudo` foi informado para esta conta. Não presumir acesso ao daemon Docker ou aos arquivos administrativos. |
| `ipcomunica` | Conta de administração dos serviços existentes, com `sudo` protegido por senha, conforme S1. | Não é a conta de operação do GRADIP; não solicitar ou reutilizar a chave privada do administrador. |
| SSH | Login por senha desativado; configuração citada: `/etc/ssh/sshd_config.d/10-sem-senha.conf`. | Usar a chave de Caio conforme o guia; para outros operadores, autorizações próprias. |
| Docker existente | Pacotes Ubuntu `docker.io` e `docker-compose-v2`, usados com privilégios administrativos para Listmonk/Caddy. | Preservar essa instalação e seus serviços. Versões exatas ainda não registradas. |
| GRADIP | `podman` e `podman-compose` dos repositórios Ubuntu, execução rootless por `gradip`, segundo Rodrigo. | Versões, configuração rootless, limites, persistência e inicialização após reboot/logout ainda não verificados. |

S1 descreve chaves administrativas autorizadas nos computadores de trabalho e de casa de Rodrigo, em `/home/ipcomunica/.ssh/authorized_keys`. Não contém senhas. A recuperação administrativa sem chave depende do console físico e das credenciais sob custódia institucional. Essa recuperação não deve ser tentada por um agente da migração.

Rootless não equivale a isolamento físico ou disponibilidade independente. Host, kernel, CPU, RAM, disco e energia são compartilhados. Não presumir limites de recursos, bloqueio de acesso a cada diretório ou políticas de firewall somente porque o runtime é rootless.

## 5. Serviços existentes que precisam ser preservados

O Listmonk envia newsletters e boletins em **https://listmonk.sistemas.ip.usp.br**. Foi transferido em novembro de 2026 de uma VM da internuvem, posteriormente apagada, para este PC físico (S1, p. 1).

Os caminhos abaixo pertencem à conta administrativa **`/home/ipcomunica`**, não ao `~` do usuário `gradip`.

| Componente | Estrutura declarada em S1 | Observação operacional |
| --- | --- | --- |
| Aplicação Listmonk | `/home/ipcomunica/listmonk/docker-compose.yml` e `config.toml`; container `listmonk-app`. | Não alterar nem atualizar como parte da preparação do GRADIP. |
| Banco do Listmonk | PostgreSQL, container `listmonk-db`, dados em `/home/ipcomunica/listmonk/data/postgres`. | Não é o banco do GRADIP. O documento registra senha ainda padrão, a trocar pelo administrador; não reproduz essa senha. |
| Mídias | `/home/ipcomunica/listmonk/uploads`. | Arquivos das campanhas, fora do escopo de dados do GRADIP. |
| Proxy | `/home/ipcomunica/proxy/docker-compose.yml` e `Caddyfile`; container `caddy`. | Publica 80/443. Rodrigo orientou que a stack do Caddy seja operada a partir dessa pasta. |
| Certificados | Volume Docker `caddy_data`. | Geridos pelo Caddy. |
| Redes Docker | `listmonk-net` interna e `proxy` compartilhada no Docker administrativo. | Não presumir que uma rede homônima no Podman rootless se conecta a essas redes. |
| Retorno dos serviços existentes | `restart: unless-stopped`, conforme documento. | Não comprova reinício automático dos futuros containers Podman do GRADIP. |
| Sobras de migração | `config.old.toml`, `docker-compose.old.yml`, `docker-compose.yml.bak*`, `nginx`, `ssl` e `uploads-old` na pasta do Listmonk. | Limpeza pendente do administrador; não remover durante a migração GRADIP. |

O Listmonk usa SMTP do Gmail com as contas `ipcomunica@usp.br`, `institucional.ip@usp.br` e `atad.comunica@usp.br`, segundo S1, p. 5. Credenciais ficam no Listmonk. Isso não concede essas contas ao GRADIP nem substitui o adaptador Google já existente do portal.

Dois diagnósticos históricos do Listmonk: Root URL diferente de `https://listmonk.sistemas.ip.usp.br` causava falha de login/links; uma requisição HEAD com `curl -I` podia retornar 404 enquanto GET funcionava. Não alterar o Root URL para acomodar o GRADIP nem interpretar apenas HEAD como evidência de indisponibilidade.

## 6. DNS, HTTPS e ligação futura ao Caddy

- O DNS institucional aponta o nome para o IP; segundo S1, não oferece proxy nem certificado. Alterações de DNS dependem da TI responsável.
- O Caddy emite e renova certificados Let's Encrypt; o método descrito usa validação HTTP pela porta 80. A implantação existente depende de 80/443 acessíveis para suas finalidades.
- O registro de `listmonk.sistemas.ip.usp.br` deve apontar para o IP atual. Havia registro duplicado para o IP antigo `200.144.254.167`, associado a 503 e falha de emissão do certificado. Esse IP é **histórico, não destino de migração**.
- Rodrigo propôs futuramente subdomínio em `*.sistemas.ip.usp.br` e liberação de pasta específica de configuração do Caddy para a equipe GRADIP. Nome definitivo, caminho dessa pasta, permissões, processo de recarga e topologia não foram definidos.
- O tutorial de novo site do PDF parte de aplicações no **mesmo Docker administrativo**, conectadas à rede `proxy`. Com GRADIP em **Podman rootless**, essa receita não deve ser aplicada automaticamente: conferir como o container Caddy alcançará a aplicação, quais portas/interfaces serão usadas e quem manterá a configuração. `localhost` dentro do container Caddy não identifica automaticamente o host ou o container GRADIP.
- `http://143.107.146.33:8080` é apenas a proposta inicial de acesso. Para ensaio completo de login Google e sessões, preparar domínio/HTTPS na homologação e configurações específicas de origem/retorno. Para testes iniciais individuais, avaliar túnel SSH com serviço restrito ao loopback, conforme o guia.

## 7. Backup e recuperação já existentes: apenas Listmonk

| Item | Informação do PDF, p. 3–4 |
| --- | --- |
| Script | `/usr/local/bin/backup-listmonk.sh`. |
| Agendamento | Diário às `02:30`, cron em `/etc/cron.d/listmonk-backup`. **Fuso do cron/host ainda a confirmar.** |
| Conteúdo | Dump de PostgreSQL `db_DATA.sql.gz` e mídias `uploads_DATA.tar.gz`. |
| Cópia local | `/var/backups/listmonk`, retenção de sete dias, leitura restrita a root. |
| Cópia externa | Drive da conta institucional ipcomunica, pasta `backup-listmonk`, retenção de 14 dias. |
| Ferramenta | Rclone, remote `gdrive-ipcomunica`; configuração em `/home/ipcomunica/.config/rclone/rclone.conf`. O arquivo pode conter credenciais; não ler/exportar seu conteúdo para documentação. |
| Log | `/var/log/backup-listmonk.log`, descrito como contendo mensagens apenas em caso de erro. Log vazio não substitui ensaio de recuperação. |
| Configurações fora da cópia | `config.toml`, arquivos Compose, `Caddyfile` e certificados; certificados são reemitíveis, mas as configurações precisam de cópia segura. |
| Restauração | Procedimento descrito no PDF como **não testado**. Não reproduzir os comandos destrutivos do banco Listmonk no ambiente compartilhado. |
| Dependência de conta pessoal | Client ID do rclone vinculado a projeto Google Cloud pessoal de Rodrigo, com escopo `drive.file`, conforme PDF; exclusão do projeto exige reconfiguração. Reduzir essa dependência permanece pendente. |

O PDF descreve reconexão OAuth do rclone por túnel SSH para a porta local `53682`; essa é uma manutenção do administrador, não uma porta pública a abrir ou uma autorização para o agente acessar o Drive do ipcomunica.

**Nada desse backup inclui automaticamente o GRADIP.** Rodrigo atribuiu à equipe GRADIP a cópia e recuperação do banco/arquivos durante a homologação. A futura solução deve cobrir dados persistentes, configurações necessárias à reconstrução, segredos em custódia apropriada, retenção, cópia fora do host e prova de restauração. Ainda não há ferramenta, conta de destino ou política de backup GRADIP escolhida neste registro.

## 8. Pendências registradas e o que continua desconhecido

| Pendência | Situação documental | Responsável ou encaminhamento |
| --- | --- | --- |
| Nobreak e desligamento controlado | Sem nobreak em S1; `nut` foi citado como possibilidade, não como implantação. | Coordenar com Rodrigo e Instituto. |
| Religamento após falta de energia | BIOS ainda não configurada em S1; exigia acionamento físico. | Administrador. |
| Reinício controlado e retorno dos serviços | Ensaio pendente em S1; S4 exibiu reinício necessário. | Administrador; ensaio do GRADIP deve incluir seu próprio retorno. |
| Restore do Listmonk | Não testado em S1. | Administrador, sem intervenção no banco pela equipe GRADIP. |
| Cópia de configurações do host/serviços | Ausente do backup descrito. | Administrador. |
| Senha PostgreSQL existente | Ainda padrão no PDF. | Administrador; não é credencial a reutilizar. |
| Firewall | UFW desligado segundo S1. Nenhuma mudança posterior foi comprovada. | Rever as regras efetivas do host/runtimes antes de expor novos serviços. |
| HDD antigo e boot pelo SSD | Remoção do `sda` e independência do `sdb` pendentes. | Administrador; nunca remover ou formatar a partir de nomes históricos. |
| Usuário separado de outro sistema | PDF citava starter USPDev como pendência; não há informação posterior de conclusão. | Não confundir com o usuário `gradip`, cuja criação foi informada e cujo login foi confirmado. |
| Sobras da migração Listmonk | Limpeza pendente. | Administrador. |
| Custódia institucional do projeto rclone | Dependência pessoal ainda mencionada. | Administrador e instituição. |
| Contatos de continuidade | PDF deixou sem preencher contato da TI/DNS, chefia/substituto e locais de custódia de credenciais. | Identificar responsáveis e meios institucionais de recuperação, sem colocar senhas no Git. |
| Ambiente GRADIP efetivo | Versões Podman/Compose, rootless, armazenamento, rede, limites e boot não inspecionados. | Conferir no início da tarefa futura. |
| Banco e integrações do GRADIP | Motor, conectores fora do D1, domínio, portas finais e estratégia Google ainda não definidos para este host. | Decisões de migração, preservando regras e contratos existentes. |

A ausência de atualização no registro não comprova que uma pendência continua aberta no servidor. A próxima equipe deve confirmar o estado e registrar data, evidência e responsável quando houver resolução.

## 9. Retomada pelo Claude Code ou outro agente

1. Ler [Contexto/README.md](../../Contexto/README.md), [estado atual](../../Contexto/ATUAL.md), [decisões](../../Contexto/DECISOES.md) e [pendências](../../Contexto/PENDENCIAS.md). Não tratar a revisão deste documento como versão de implantação do produto.
2. Ler o [guia de acesso](SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md) e este inventário. Confirmar o escopo da tarefa vigente: a decisão registrada é concluir e validar o portal antes de migrá-lo.
3. Na tarefa futura autorizada, usar a chave que permanece no PC de Caio. Não pedir que ela ou sua senha sejam coladas no chat ou commitadas. A chave não existe por presunção no ambiente de outro agente.
4. Começar pela coleta de identidade, versões e capacidade, sem mudar o servidor. Se faltar permissão, registrar e alinhar com Rodrigo, sem elevar privilégios por tentativa.
5. Mapear dependências reais de Workers/D1 e integrações Google na revisão escolhida do GRADIP. Preparar o pacote e o banco de homologação com dados fictícios, preservando o ambiente atual, os contratos e os serviços existentes.
6. Definir com Rodrigo conectividade, HTTPS, limites, persistência, execução após reboot, backup e recuperação. Comparar funcionalidades com a versão de referência antes de propor a virada de produção.

### Consultas iniciais propostas, ainda não executadas pelo agente

Executar somente na sessão SSH autorizada. Os comandos abaixo consultam informações; não instalam, reiniciam ou publicam a aplicação.

```bash
whoami
hostname
uname -r
uname -m
lscpu
free -h
df -hT /
lsblk -o NAME,TYPE,SIZE,MODEL,FSTYPE,MOUNTPOINTS
ip -brief address
ip route
ss -lnt
date -Is
chronyc sources
podman --version
podman-compose --version
podman info
podman ps
loginctl show-user gradip -p Linger
```

Disponibilidade das ferramentas e permissão de leitura devem ser verificadas; não instalar nada automaticamente para completar essa lista. `podman info` ajuda a conferir a execução rootless, caminhos de armazenamento e rede; não substituir esse exame por supor que a instalação usa os padrões. `Linger` é uma evidência sobre sessões de usuário, não comprovação suficiente de que a futura aplicação sobe e permanece disponível após reboot. Registrar somente saídas necessárias e revisar eventuais dados internos antes de incorporá-las ao Git.

### Decisões que este inventário não toma

- Não escolhe Laravel nem exige reescrever a aplicação: hospedagem, linguagem e banco são decisões distintas.
- Não escolhe PostgreSQL porque o Listmonk já o usa, nem presume que D1 possa ser usado como um arquivo SQLite comum no servidor.
- Não declara Podman incompatível nem 100% intercambiável com Docker Compose; a implantação precisa ser validada nas versões efetivas.
- Não concede acesso à conta `ipcomunica`, ao Docker administrativo, ao Google Drive de backup, ao Caddy ou a dados de alunos.
- Não é uma execução de migração, teste de carga, auditoria de configuração ou autorização de produção.

O [guia de acesso](SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md#7-fontes-técnicas-e-eventual-publicação-do-repositório) reúne referências oficiais e o cuidado já combinado para eventual publicação deste repositório privado, inclusive revisão do histórico Git.
