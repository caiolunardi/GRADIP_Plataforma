# Contrato B10

## Fonte e alcance

Fonte fixada: [`Sistemas_IPUSP_GoogleScript@01f944dd429880365e681a8cfb2c3746f5243930`](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/estrutura-curricular). As páginas antigas registram versões históricas diferentes; a matriz identifica as funções efetivamente utilizadas. As decisões posteriores da plataforma sobre identidade permanente, histórico, autenticação e permissões continuam valendo.

A entrada operacional é a Estrutura Curricular do portal da equipe. Não há formulário de aluno nem solicitação acadêmica neste pacote. Importação, edição e preparação não criam protocolo, e-mail, tarefa Google ou notificação de atendimento. Mensagens de sucesso/recusa pertencem à tela da operação; Diplomas e os pedidos existentes mantêm suas próprias rotas e notificações.

## Importação e integridade

- CSV original por posição: 18 colunas; zeros à esquerda e códigos de currículo de 12 dígitos são texto. UTF-8 e Windows-1252; notação científica que perdeu dígitos é recusada.
- CSV redefine as ofertas das habilitações presentes. PDF do mesmo currículo é complemento; PDF de currículo novo pode definir a estrutura quando os números estão conferidos. Nome existente não é substituído por nome cortado do PDF. Divergência do complemento é apresentada e não aplicada ao campo que o CSV definiu.
- O servidor repete a validação e o planejamento. Informações básicas do currículo passam novamente pelas contas; ausência não vira zero. Requisitos alternativos do PDF são preservados ao reimportar o CSV.
- Currículo anterior não substitui um mais novo. Sucessor mantém currículo e ofertas históricos. Habilitação fora do arquivo permanece com seus dados. O catálogo manual alheio à importação é preservado.
- Prévia não altera o catálogo. SHA-256 vincula pacote, revisão da base e resultado calculado. A aplicação exige a mesma assinatura e a mesma revisão no instante do batch, com autorização novamente conferida.
- Dados, currículos, ofertas, requisitos, histórico e livro da importação são confirmados juntos. Uma falha desfaz o batch inteiro. Repetição da mesma execução confirma o mesmo resultado.
- OCR: valores exclusivos do PDF são servidos em páginas de 100, até 7.000 valores. A aplicação exige confirmação explícita e recibos de todas as páginas, da mesma conta e assinatura, válidos por seis horas. A lista completa fica no livro confirmado, inclusive acima de mil valores.
- Os livros grandes são armazenados em partes ordenadas. A prévia limita a exibição a 400 registros por categoria e informa o corte; o livro confirmado pode ser consultado em páginas de 100 alterações.

Limites de transporte declarados: arquivo local até 30 MiB e PDF até 300 páginas; limite de 16.777.216 caracteres na requisição JSON extraída. Os limites de quantidades do planejador permanecem 30 currículos, 3.000 disciplinas, 30.000 ofertas e 60.000 requisitos. Para arquivo que exceda a capacidade, dividir o relatório por habilitação; não há truncamento de dados para fazê-lo caber. Lista por unidade: apenas CSV, até 5.000 linhas e dois milhões de caracteres, com motivos das linhas ignoradas.

## Ficha, identidade e oferta efetiva

Origem oficial e correção operacional são camadas distintas. Campo ajustável vazio usa o Júpiter; zero é um valor. Observação interna, observação para a grade, curso/unidade atendidos, modalidade e seleção são campos próprios. Créditos não forçam uma CH diferente da que a equipe informou.

A oferta ajustada substitui a lista inteira: `[]` retira todas as ofertas. O serviço comum resolve vínculos antigos pelo sucessor do mesmo curso/habilitação sem reescrever a lista guardada. Ciclo, sucessor ausente/incompatível e conflito deixam o vínculo a revisar, sem adotar a oferta oficial como reserva. Salvar outro campo conserva os vínculos; alterar/restaurar uma oferta com pendências exige descarte explícito. Voltar ao Júpiter é uma intenção explícita, preservando as observações.

Ficha, filtros, semestre de oferecimento, catálogo e preparação usam os mesmos valores efetivos. Habilitação, tipo e período dos filtros precisam coincidir na mesma oferta. A oferta principal segue Psicólogo, Bacharelado e Licenciatura. Oferecimento automático considera a paridade das ofertas efetivas; escolha manual prevalece.

Troca da mesma disciplina conserva `disc_UUID` e guarda código anterior. Disciplina distinta recebe outro identificador; o anterior fica substituído e não tem seus pedidos reescritos. Código já usado ou alias de outra identidade não é adotado silenciosamente.

Versão e revisão recusam gravações obsoletas. O novo banco usa transações em lugar dos diários de recuperação entre abas do Sheets; as garantias de atomicidade e retomada são exercitadas no D1 local.

## Seleção e preparação

Escolher linhas e adicioná-las à grade são estados diferentes. A seleção fica persistida e sobrevive à importação. Excluir não apaga: tira a seleção, mantém histórico e permite restauração. Leitor não recebe ficha de disciplina excluída ou substituída pela consulta da Estrutura.

Só entram na preparação disciplinas selecionadas, não excluídas/substituídas, com semestre compatível. A resposta informa as selecionadas de outro semestre que ficaram de fora e pendências de oferta. Grupos são definidos pelo código em uso: PSA, PSC, PSE, PST, prefixo 470 (Interdepartamentais) e demais códigos (Outras Unidades). Disciplinas para outros cursos não ganham tipo/período de Psicologia artificialmente.

Configurar outro semestre preserva a base e as escolhas. Limpar abas, enviar planilha às secretarias, encerrar semestre e arquivar/publicar grade são funções do fluxo B11, cuja definição foi adiada. Não se transporta a ação antiga `APAGAR` para um catálogo compartilhado permanentemente por pedidos acadêmicos.

## Acesso, implantação e prova

Onze operações novas de perfil: consulta/edição da estrutura, prévia/revisão/aplicação de importação, prévia/inclusão da lista por unidade, marcação em lote, troca de código, prévia da preparação e configuração. Administrador e perfil gerenciado dependem também da permissão do menu Estrutura; conta pessoal é obrigatória para escrever. Leitor recebe apenas a consulta nova; importação e etapas de preparação ficam ocultas para ele. O catálogo B3 conserva seu próprio menu e a consulta mínima dos formulários.

A migration 0064 expande o esquema sem editar migrations publicadas. Não modifica Apps Script, Gmail ou Drive. Aprovação local não atesta o estado publicado nem a leitura do PDF real no computador da equipe.
