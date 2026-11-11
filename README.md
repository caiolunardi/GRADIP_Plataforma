# GRADIP Plataforma

**Laboratório beta da futura plataforma integrada do Serviço de Graduação do IPUSP.**

Este repositório é independente dos aplicativos Google Apps Script em uso. Seu propósito imediato é experimentar **identidade visual, navegação e componentes de interface**, com dados **100% fictícios**, antes de decidir o esquema relacional e as integrações.

## Estado atual

- **V1 — Visual:** estrutura e demonstrações de Painel, Pessoas e Diplomas.
- **Não há** banco D1, login, OAuth, acesso a planilhas, documentos ou aplicativos em produção.
- **Não há** publicação institucional nem compromisso de migração.
- Google Sites é uma possibilidade para o portal de entrada, não uma dependência do frontend.

## Executar localmente

Requer Node.js e npm.

```bash
npm install
npm run dev
```

Abra o endereço local informado pelo Vite. Para conferir o build: `npm run build`.

### Publicação experimental (futura)

Há um `wrangler.jsonc` para servir os arquivos estáticos compilados na Cloudflare Workers. **Não execute deploy sem antes configurar a conta de teste desejada.** O comando, quando apropriado, será:

```bash
npm run build
npx wrangler deploy
```

O deploy não é automático e não há GitHub Actions.

## Organização

- `src/` — interface experimental HTML/CSS/JavaScript, sem framework e sem dados reais;
- `docs/ARQUITETURA.md` — proposta, alternativas e limites conhecidos;
- `Contexto/` — decisões, estado atual, pendências e registros concisos das rodadas;
- `wrangler.jsonc` — configuração inicial de publicação de arquivos estáticos.

## Fluxo leve de desenvolvimento

1. Trabalhar **diretamente na `main`**, sem PR ou CI obrigatórios neste beta.
2. Verificar visualmente a interface após mudanças.
3. Registrar em `Contexto/ATUAL.md` o que está implementado; em `DECISOES.md` o motivo de escolhas importantes; em `PENDENCIAS.md` a próxima ação.
4. Não levar dados reais, identificadores, segredos ou credenciais institucionais para a demonstração.

**Fontes de referência:** [sistemas Apps Script atuais](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript) e [contexto histórico GRADIP](https://github.com/caiolunardi/Context/tree/main/gradip). Nenhum deles é modificado por este laboratório.
