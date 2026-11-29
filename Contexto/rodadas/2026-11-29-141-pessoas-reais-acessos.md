# Rodada 141 — Pessoas reais e acessos por seção/menu

O responsável autorizou expressamente converter o D1 beta atual em base efetiva, remover os cadastros fictícios e importar as três planilhas. Pediu acesso configurável por pessoa e setor, distinguindo visibilidade, consulta e edição. Seu usuário mestre deve permanecer e a apresentação usará somente sua identificação.

Implementação em branch própria sobre o roadmap do PR #41, sem merge. Interface N2-C2; importação, identidade e autorização N3-C2. Sem nova campanha geral de auditoria. As 16 migrations anteriores permanecem; 0049 é expansão.

A carga reúne 624 pessoas e 625 vínculos, 7 unidades, 5 contatos de setor e 168 referências de pastas. Dados, backups, hashes das fontes e plano nominal ficam no pacote privado e no PC do responsável, fora do Git. Duplicidades por número USP foram consolidadas; conflitos de pasta/e-mail ficam disponíveis para decisão na ficha. Cargo/departamento ausentes não são presumidos.

A matriz individual substitui a herdada do setor. Seção limita os menus. Ausência nega. A conta de setor é somente para consulta; quem altera usa identidade nominal. Aluno sem vínculo funcional não recebe acesso à equipe. Somente o mestre configura/confirmar contas; o próprio mestre é protegido contra perda do acesso. API e batch conferem a matriz, além das guardas existentes.

O operador reutiliza o preparo institucional do piloto, confere conta/UUID/vínculos dos Workers, guarda exportação e versões, fecha a API durante a carga e permite retomada. Repetição de carga concluída preserva edições posteriores. O nome técnico do D1 e os URLs continuam os atuais. P3/B5 e Google não são alterados. TRT permanece ensaio exclusivo do mestre, sem inventar vínculo de aluno ou emitir e-mails.

A carga completa foi conferida em D1 temporário local, com os 624 registros e zero FK. Resumo final das verificações em [validação](../../docs/pessoas/real/validacao/RESUMO.json). A importação/publicação remota ainda será executada pelo responsável no Windows já autenticado; não declarar base remota convertida apenas com os resultados locais.

## Correção após a primeira tentativa no Windows

O responsável informou falha repetida em `node -p` com Windows PowerShell 5.1 e Node 24.18.0. O erro foi do escape de aspas do bootstrap, antes do operador remoto. A consulta agora usa `node --version` e compara a versão no PowerShell. O mesmo pacote de dados continua válido. Testes locais do operador foram repetidos; não houve execução do PowerShell 5.1 neste ambiente Linux nem nova operação remota.
