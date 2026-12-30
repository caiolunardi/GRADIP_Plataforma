# Rodada 071 — Projeto Google criado e preferência por suporte institucional

**Data:** 18/11/2026 (São Paulo).
**Fonte:** relato do responsável e captura da tela Google Auth Platform / Branding.

## Estado observado

O responsável informou que o projeto foi criado. A captura mostra o projeto de homologação selecionado, Branding com o nome do aplicativo preenchido e status de publicação **Teste**. O campo de suporte ainda exibe o endereço pessoal da conta usada na configuração; o responsável quer usar o contato institucional do Serviço de Graduação.

Os endereços concretos e o ID do projeto não foram transcritos no Git. Não há evidência de cliente OAuth Web criado, escopos básicos confirmados ou suporte alterado. O tipo de público não aparece na captura; Externo segue sendo o encaminhamento da D-047.

## Orientação

A documentação Google permite o e-mail da conta Google atualmente logada ou de grupo que ela gerencia. Para a conta institucional com login próprio, o caminho documentado é acesso Editor/Owner ao projeto e seleção do suporte logado por essa conta. Grupo e alias exigem verificar elegibilidade; não se deve presumir que o endereço tenha login próprio.

Adicionar uma conta institucional ao IAM do projeto existente não equivale a criar projeto na raiz da organização. Não foi realizado nenhum convite, concessão IAM, login ou alteração de Branding pelo agente.

Foi explicada a diferença entre público OAuth Interno (membros da organização associada ao projeto) e Externo (contas Google de fora também podem autenticar). O estado Teste é uma dimensão separada. A autorização no GRADIP permanece no Worker, conforme D-047; o backend de homologação ainda não foi publicado.

Referências:
- https://support.google.com/cloud/answer/15549049
- https://support.google.com/cloud/answer/15549945

## Continuidade

Concluir o suporte com o contato institucional elegível, confirmar Externo/Teste e escopos básicos e criar o cliente Web com as origens do ensaio. Adaptador e arquivos institucionais permanecem separados do projeto pessoal. O D1 segue com 13 migrations, catálogo 5/5 e FK zero da rodada 068.

D-040, D-042, D-046 e D-047 preservadas. Nenhuma decisão de propriedade de produção, publicação, código, migration ou política IAM foi alterada nesta rodada.
