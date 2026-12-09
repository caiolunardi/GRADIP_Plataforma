# Política de segurança — GRADIP Plataforma

O portal guarda dados pessoais de alunos e servidores (nome, nº USP, e-mail, pedidos, anexos). Trate qualquer suspeita como possível incidente.

## Não exponha o dado ao reportar

Se encontrar credencial, token ou chave; dado pessoal real; ID interno (planilha, pasta, projeto Apps Script, conta ou banco da Cloudflare); falha de autorização (alguém vê ou muda o que não deveria); ou outro possível incidente, **não** copie o valor sensível em issue, pull request, comentário, print ou mensagem aberta.

## Como reportar

Escreva para `gradip@usp.br` com o assunto "Segurança — GRADIP Plataforma", dizendo **onde** está o problema (arquivo, portal, tela, rota da API), sem copiar o dado. Enquanto o repositório for privado, o relato privado pela aba Security do GitHub não está disponível.

Preserve o mínimo de evidência e não compartilhe o achado com outras pessoas antes da correção.

## O que acontece depois

O responsável avalia e corrige. Havendo possível incidente com dados pessoais, segue os canais institucionais da USP. As auditorias de segurança e as correções ficam registradas em [`docs/auditorias/`](docs/auditorias/) e [`docs/correcoes/`](docs/correcoes/).

## Proteções automáticas

A cada push e pull request, a [CI](docs/governanca/CI.md) roda a varredura de dados sensíveis (`npm run verificar:dados`) e todas as suítes. Ela também pode ser rodada no computador antes do commit.

Esta política não substitui os procedimentos formais da Universidade de São Paulo.
