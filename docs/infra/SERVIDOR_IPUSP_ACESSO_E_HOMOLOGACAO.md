# Servidor do IPUSP — acesso e retomada da homologação

Registro de 04/12/2026. Responsável pelo servidor: Rodrigo, IPUSP.

**Para retomar: abra o PowerShell no computador que tem sua chave e execute:**

```powershell
ssh -i "$env:USERPROFILE\.ssh\gradip_ipusp" gradip@143.107.146.33
```

Caio informou uma conexão bem-sucedida em 04/12/2026, com a chave local protegida por senha e o prompt `gradip@ipcomunica:~$`. Essa é a evidência de acesso do operador; o agente não se conectou ao servidor nem inspecionou sua configuração.

**Estado combinado:** concluir a implementação e validar os fluxos, regras e segurança no ambiente atual; depois fixar uma versão de referência, preparar sua adaptação para o servidor e homologá-la novamente. O acesso está disponível, mas o GRADIP ainda não foi implantado nesse servidor. Este guia não inicia migração, instalação, cópia de dados ou mudança de produção.

## 1. Onde ficam as chaves e qual senha usar

| Item | Local ou significado |
| --- | --- |
| Chave privada | `$env:USERPROFILE\.ssh\gradip_ipusp` no PowerShell; no PC usado no teste, `C:\Users\Caio\.ssh\gradip_ipusp`. Fica sob custódia local do titular. |
| Chave pública | Mesmo caminho, com a extensão `.pub`: `gradip_ipusp.pub`. Foi enviada ao Rodrigo para autorizar o acesso. |
| `Enter passphrase for key ...` | Solicita a senha local que protege a chave privada. A digitação não aparece no terminal. |
| Senha de login do servidor | O acesso SSH foi disponibilizado por chave, com login por senha bloqueado. O guia não contém nem solicita essa senha. |

O `-i` é necessário neste comando porque a chave tem nome personalizado. `ssh gradip@143.107.146.33` sozinho só a selecionará se houver configuração ou agente SSH apropriado.

Para localizar os dois arquivos no Windows:

```powershell
explorer "$env:USERPROFILE\.ssh"
```

Para copiar **somente a chave pública**, se o administrador precisar dela novamente:

```powershell
Get-Content "$env:USERPROFILE\.ssh\gradip_ipusp.pub" | Set-Clipboard
```

Não versionar chave privada, senha da chave, tokens, arquivos `.env` ou dados reais. O conteúdo das chaves não foi incluído neste registro. Para outro computador ou operador, gerar outra chave e pedir sua autorização ao Rodrigo, preservando as chaves já existentes.

## 2. Primeira conexão, identidade do servidor e saída

Na primeira conexão de um computador, o SSH pode mostrar `The authenticity of host ... can't be established` e perguntar `yes/no/[fingerprint]`. Confirmar a impressão digital com Rodrigo por um canal confiável antes de responder `yes`.

Impressão digital **observada no terminal de Caio** em 04/12/2026:

```text
ED25519 SHA256:3AnTpK1ItxsMuAR6EEBbVg08wp8fBvkT9P6Jw0K1fQM
```

Este registro não substitui a confirmação independente com o administrador. Uma alteração futura inesperada exige conferência; não apagar a entrada de `known_hosts` nem desativar a validação para contornar o aviso.

Depois de autenticar, `gradip@ipcomunica:~$` identifica a sessão Ubuntu. A partir daí, os comandos são executados no servidor, não no Windows. Para encerrar e voltar ao PowerShell:

```bash
exit
```

## 3. Ambiente disponibilizado por Rodrigo

Para hardware, medições recebidas, rede, serviços, backups, continuidade e retomada pelo Claude Code, consultar o [inventário completo do servidor](INVENTARIO_SERVIDOR_IPUSP.md). Ele distingue informação administrativa de evidência do login e registra o que ainda falta conferir.

| Componente | Informação recebida em 04/12/2026 |
| --- | --- |
| Endereço SSH | `gradip@143.107.146.33`, porta padrão 22. |
| Máquina | Hostname `ipcomunica`; Ubuntu Server 26.04.1 LTS. |
| CPU | AMD Ryzen 3 3200G, quatro núcleos. |
| Memória | 30 GiB totais; aproximadamente 29 GiB livres no momento informado. |
| Disco | Aproximadamente 429 GB livres no momento informado. |
| Containers do GRADIP | **Podman e podman-compose**, em execução rootless pelo usuário `gradip`. A comunicação inicial mencionava Docker Rootless; Rodrigo depois esclareceu que disponibilizou Podman. |
| Serviços existentes | Listmonk e Caddy continuam no ambiente Docker administrado por Rodrigo. |
| Banco do GRADIP | Deve ser próprio e acessível apenas pela rede interna da aplicação, sem publicar porta externa. Motor e migração ainda serão definidos no pacote de homologação. |
| Endereço proposto para homologação | `http://143.107.146.33:8080`, informado pelo administrador; não verificado pelo agente e sem aplicação GRADIP publicada por esta tarefa. |
| Produção futura | Subdomínio em `*.sistemas.ip.usp.br` e HTTPS pelo Caddy, a combinar. Não há subdomínio definitivo registrado neste guia. |

A separação rootless reduz privilégios, mas não equivale a outra máquina: kernel, hardware e disponibilidade do host são compartilhados. Não acessar ou administrar o Docker, os arquivos ou os serviços do Listmonk/Caddy usando a conta GRADIP.

## 4. Conferência inicial sem implantar nada

Depois de entrar por SSH, estes comandos consultam a identidade e o ambiente:

```bash
whoami
hostname
podman --version
podman-compose --version
podman ps
```

Esperado para identidade: `gradip` e `ipcomunica`. Registrar as versões efetivas quando começar a homologação. Uma lista vazia em `podman ps` pode ser normal antes da implantação.

Se um comando não estiver disponível ou houver erro de permissão, registrar a saída e alinhar com Rodrigo; não instalar pacotes nem usar `sudo` por inferência. O teste de SSH de Caio não confirmou as versões, o isolamento ou o funcionamento dos containers.

## 5. Como enviar um pacote quando chegar a etapa

O envio usa `scp` no **PowerShell do Windows**, fora da sessão SSH ou em outra janela. Exemplo com caminho a substituir pelo pacote aprovado:

```powershell
scp -i "$env:USERPROFILE\.ssh\gradip_ipusp" "C:\caminho\pacote-homologacao.zip" gradip@143.107.146.33:~/
```

Isso copia o arquivo para a pasta do usuário no servidor; não instala nem inicia o portal. Preferir um nome de pacote que identifique a versão/commit, conferindo o destino antes de sobrescrever arquivos.

O comando sugerido pelo administrador para subir a futura aplicação é `podman-compose up -d`. **Ainda não há um Compose de implantação validado por este registro:** antes de executá-lo, preparar e revisar o pacote, o diretório de trabalho, as configurações e as dependências dos Workers/D1. Copiar o repositório sozinho não conclui essa adaptação.

## 6. Ponto de partida da futura homologação

1. Concluir e validar o portal no ambiente atual e fixar a versão de referência.
2. Retomar por este guia, conferir as versões do Podman/Compose e preparar o pacote de implantação em trabalho próprio. Não presumir compatibilidade integral entre Docker Compose e podman-compose.
3. Começar com dados fictícios, banco separado e configurações/segredos fora do Git. Preparar backup do banco e dos arquivos do GRADIP e testar a restauração antes de usar dados reais.
4. Definir com Rodrigo o acesso protegido. Para testes iniciais individuais, avaliar túnel SSH com a aplicação vinculada ao loopback. Para validar login Google e fluxos completos, combinar subdomínio e HTTPS **ainda na homologação**, com origens/retornos cadastrados e cookies de sessão preservados. A porta pública HTTP não é o endereço final desses testes.
5. Comparar os fluxos com a versão de referência, incluindo acesso, permissões, banco, anexos, e-mails, persistência, reinício e recuperação. Registrar revisão, resultados e pendências antes da virada.

O backup diário existente cobre **somente o Listmonk**. A cópia e recuperação de dados/arquivos do GRADIP na homologação ficam sob responsabilidade da equipe GRADIP, conforme informado por Rodrigo.

O administrador informou como pendências de continuidade nobreak, religamento pela BIOS, teste de restauração e firewall. A proteção de um acesso que venha a ser exposto deve ser tratada antes dessa exposição, mesmo em homologação. Caio também recebeu no login o aviso de reinicialização necessária; a manutenção do host deve ser coordenada com Rodrigo, considerando os serviços existentes.

## 7. Fontes técnicas e eventual publicação do repositório

- [Docker — execução rootless](https://docs.docker.com/engine/security/rootless/).
- [Podman — Compose e provedores](https://docs.podman.io/en/stable/markdown/podman-compose.1.html) e [diferenças de compatibilidade do podman-compose](https://github.com/containers/podman-compose/blob/main/docs/Extensions.md).
- [Google — regras de validação dos endereços de retorno OAuth](https://developers.google.com/identity/protocols/oauth2/web-server#uri-validation).

O responsável autorizou registrar os dados de conexão no repositório privado para facilitar a retomada. Antes de tornar o repositório público, revisar endereço, usuário, fingerprint, nomes internos e referências operacionais, incluindo o histórico Git: remover um dado apenas da versão atual não o remove dos commits anteriores.
