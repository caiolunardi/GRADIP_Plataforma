# GRADIP — terceira arquitetura independente de banco (pesquisa; 14/11/2026)

**NÃO É AUTORIZAÇÃO DE PRODUÇÃO.** Proposta experimental com fontes Git autorizadas e SQL SQLite local, sem dados reais. A plataforma GRADIP continua com frontend demonstrativo. Os serviços atuais do Google permanecem intactos.

## Estado e níveis de certeza

- **PROPOSTO:** desenho de 10 domínios e 37 tabelas-base; extensão fictícia adiciona três tabelas.
- **IMPLEMENTADO_LOCALMENTE_PARA_TESTE:** SQL `001`–`004` e suíte Python; SQLite 3.46.1.
- **TESTADO_COM_SUCESSO:** resultados exatos em `evidencias/sqlite-results.json`.
- **NÃO_VERIFICADO:** Cloudflare D1 local/remoto, operação sob Workers, isolamento HTTP e carga real, planilhas reais e processos institucionais.
- **PENDENTE_DE_AUDITORIA_INDEPENDENTE:** revisão aprofundada do código de todos os sistemas, dicionário 100% exaustivo das planilhas, auditoria da proposta, confronto com Claude/Grok.
- **PENDENTE_DE_DECISÃO_HUMANA/INSTITUCIONAL:** localização de dados, retenção, arquitetura de identidade, provedor, custo, operação/backup e normas acadêmicas.

## Navegação pelos entregáveis A–V

A `A_RECONHECIMENTO.md` · B `B_PLANILHAS.md` · C `C_REGRAS.md` · D `D_ARQUITETURA.md` · E `E_CONCEITUAL.md` · F `F_LOGICO.md` · G `sql/` · H `H_DICIONARIO.md` · I `I_SEGURANCA.md` · J `J_TRANSACOES.md` · K `K_AUDITORIA.md` · L `L_GOOGLE.md` · M `M_MIGRACAO.md` · N `N_SCHEMA.md` · O `O_EXTENSAO.md` · P `P_CUSTOS.md` · Q `Q_TESTES.md` · R `R_COMPARATIVO.md` · S `S_RISCOS.md` · T `T_FASES.md` · U `U_PARECER.md` · V `CHECKPOINTS.md`.

## Reproduzir localmente

Na raiz desta pasta: `python tests/run_sqlite.py`. O teste cria um banco SQLite descartável apenas em diretório temporário, com nomes e IDs fictícios, imprime o número real de sucessos/falhas e regrava `evidencias/sqlite-results.json`. Não faz requisições à internet nem toca Cloudflare, Google ou repositórios. Migrations SQL não devem ser executadas diretamente contra qualquer banco da USP.

## Proveniência Git

- Legado: `caiolunardi/Sistemas_IPUSP_GoogleScript`, branch `main`; commit de referência fornecido `a08959c...`; arquivos de documentação e funções específicas consultados.
- Plataforma: `caiolunardi/GRADIP_Plataforma`, `main` no SHA confirmado `c337c65addbc0295c8cc09d0a6617023f114c6c7`.
- Método: `caiolunardi/Context`, árvore `lunaris-dev/` identificada; incorporação normativa integral não verificada.
- **Período I:** nenhuma proposta concorrente consultada na criação dos SQL e documentos.

**Não inventar homologação:** software publicado no Google não equivale automaticamente ao Git. Referências e limitações em cada arquivo.
