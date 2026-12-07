# B10 — Estrutura Curricular no portal

Implementação candidata para revisão, sobre a branch de B7. A publicação dos dois portais e a aplicação da migration 0064 são feitas pelo operador depois do aceite. Este pacote não altera o Web App do Apps Script.

A equipe usa **Planejamento acadêmico → Estrutura Curricular** para configurar a referência, importar o Júpiter, conferir dados, corrigir fichas e preparar as disciplinas da próxima grade. CSV define a estrutura; PDF complementa versão, extensão, requisitos alternativos e informações do currículo. As correções da equipe ficam separadas da origem.

- [Contrato e operação](CONTRATO.md)
- [Correspondência com o legado](MATRIZ_PARIDADE.md)
- [Validação e limites da prova](VALIDACAO.md)
- [Proveniência das fontes, modelo e fixtures](PROVENIENCIA.json)

## Como usar

1. Entre com uma conta pessoal que tenha edição no menu **Estrutura Curricular**. Contas de consulta não importam nem alteram; a conta de setor continua somente leitura.
2. Em **Configurações**, salve ano e semestre da preparação. Essa referência não abre formulários de alunos nem muda o currículo vigente.
3. Em **Importar Júpiter**, escolha o CSV original da **Grade Curricular** e, se disponível, seu PDF. Se escolher vários arquivos, o portal lê os CSV antes dos PDF e pede confirmação de cada arquivo separadamente.
4. Confira contagens, currículos, alterações, divergências e bloqueios. Para OCR, abra todas as páginas dos valores exclusivos do PDF, confira-as no original e marque a confirmação. Só então aplique a importação.
5. Em **Disciplinas**, use a busca/filtros, abra a ficha e salve os ajustes necessários. O dado original permanece consultável. A CH não muda automaticamente quando os créditos mudam: o aviso informa a conta de referência.
6. Para outras unidades/cursos, importe o CSV da **Lista de disciplinas por unidade**, confira as linhas recusadas e escolha as disciplinas a incluir, ou cadastre manualmente. Defina o semestre de oferecimento na ficha.
7. As caixas da lista apenas escolhem linhas. **Adicionar à grade** persiste a seleção. Se faltar semestre, o resultado identifica os códigos não adicionados e conserva sua escolha na tela. A ficha também permite salvar e adicionar num único batch.
8. Confira **Preparação da grade**. Ela mostra os seis grupos, o semestre escolhido, ofertas efetivas, períodos por habilitação e observações destinadas à grade. A observação interna não entra nessa saída.

Excluir retira da preparação e preserva o cadastro/histórico. Para restaurar, filtre a situação correspondente. Troca de código distingue a mesma disciplina, com alias e ID preservado, de uma disciplina distinta, com novo ID e preservação do registro anterior.

Se a confirmação da gravação não chegar, use **Confirmar mesma operação**. O portal conserva a execução e impede sair pela navegação do app enquanto a gravação estiver incerta. Não é necessário reenviar uma importação já confirmada.

## Publicação e conferência

O caminho de publicação continua `laboratorio/pessoas-reais/ImportarPessoas.ps1 -AtualizarPortais`, a partir da revisão aceita. A migration 0064 está na lista de expansões aditivas com backup. O modelo de português e suas licenças acompanham o código; `npm ci` e o construtor preparam os recursos locais do OCR sem download de modelos durante o build.

Depois de publicar, conferir com a conta da equipe: acesso ao menu, configuração que persiste após recarregar, CSV real do Júpiter, complemento PDF no navegador usado pela equipe e prévia do semestre. A primeira importação real deve ser conferida antes de confirmar. Não se executou essa homologação nem migração das planilhas reais nesta entrega.

O **B11 permanece adiado**: áreas de secretarias/docentes, permissões por departamento, conexão de Drive por setor, preenchimento, conferência, publicação e passagem de semestre da grade aguardam a especificação do responsável. O botão de envio da antiga planilha e sua limpeza destrutiva não são acionados pelo B10.
