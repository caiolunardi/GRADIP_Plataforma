# Gerenciador de Pessoas

Cadastro único de alunos, servidores e docentes. Implementação sobre a arquitetura de cadastro, contatos, vínculos, pastas e autorização existente. A migration 0048 acrescenta cargo no vínculo, contatos atuais, escopo individual de setor e a âncora administrativa. Preserva as 15 migrations anteriores e os dados existentes.

**Atualização em 29/11/2026:** a base real foi importada e os portais publicados pelo responsável (624 pessoas, 625 vínculos e 17 migrations). Ver [resultado informado](real/OPERACAO_INFORMADA_20261129.json). A [conferência do cadastro](CONFERENCIA.md) é o novo incremento desta branch, ainda sem publicação.

## Dados e edição

| Dado | Registro | Comportamento |
|---|---|---|
| Número USP | pes_pessoas.numero_usp | Texto único; conserva zeros à esquerda. |
| Nome completo | pes_pessoas.nome | Editável, normalizado para pesquisa. |
| E-mail USP e alternativo | pes_emails + pes_contatos | Endereços únicos por pessoa. Os contatos atuais são explícitos; endereços anteriores ficam no histórico. |
| Ano/semestre de ingresso | pes_vinculos_aluno | Vinculado ao vínculo de aluno ativo. |
| Aluno, servidor, docente | pes_vinculos | Vínculos simultâneos permitidos; retirada encerra o vínculo, sem apagar o histórico. |
| Cargo / função | pes_vinculos.cargo | Pode diferir entre os vínculos. Valores ausentes na importação podem ser completados depois; não concedem acesso. |
| Setor / departamento | pes_vinculos.unidade_id | Selecionado do cadastro institucional. Administração mestre cadastra/edita setores. |
| ID da pasta Drive | doc_pastas.drive_pasta_id | Referência à pasta existente. Não cria nem compartilha pastas e não altera permissões do Google. |

Uma ficha existente pode ficar sem vínculo ativo para preservar cadastros históricos ou de pessoas que saíram. Um cadastro novo exige vínculo. A ficha grava todos os campos no mesmo batch do D1. Usa versão para recusar edição concorrente, UUID de execução para confirmar a mesma gravação após resposta perdida e valida duplicidades antes de modificar dados. Nomes e contatos não são copiados para valores de auditoria. O acesso autenticado à referência da pasta pela ficha é uma ampliação operacional explícita solicitada pelo responsável; não é publicado nas páginas públicas ou na ficha de aluno do TRT.

## Acesso

Cadastro, vínculo funcional e permissão são coisas distintas. Cargo ou setor não concedem perfil automaticamente. Aluno sem vínculo ativo de servidor/docente não entra no portal da equipe. Pode continuar usando o portal do aluno com seu próprio vínculo.

| Configuração | Efeito |
|---|---|
| Administração mestre | Identidade Google conferida, vinculada à pessoa pelo preparo privado. Recebe atribuições explícitas de administração e acesso à configuração individual. |
| Pessoas — Administração | Consulta e edição das fichas; escopo global obrigatório. |
| Pessoas — Consulta | Consulta; pode ser limitada ao setor. O servidor confere o escopo também em acesso direto por UUID. |
| Trancamento total | Atendimento da equipe conforme os perfis existentes; acesso global ao serviço. |
| Grade — Departamento / Docente | Perfil individual com setor obrigatório, compatível com vínculo da pessoa. Fluxos ainda são prévias; não há edição acadêmica liberada por este pacote. |
| Aproveitamento / Financeiro | Configuração guardada para implementação futura. Não existem operações de negócio para executar nesses módulos. |
| Sem perfil | Nenhum módulo liberado por essa configuração. |

Para admitir um colaborador: cadastre a pessoa e seu vínculo; conceda os módulos desejados; peça o primeiro login Google institucional; abra a ficha e confirme a conta Google encontrada. O primeiro vínculo automático não basta para executar operações de perfil. As decisões são verificadas no servidor; esconder menus é apenas apresentação.

Alterar perfil encerra as sessões EQUIPE da pessoa, exceto da administração mestre. Retirar o último vínculo funcional revoga suas atribuições e encerra as sessões da equipe. Alterar o e-mail institucional bloqueia as identidades anteriores com outro endereço e encerra suas sessões; trocar ou retirar o contato alternativo também revoga as identidades anteriores desse contato. Não há transferência automática de autorização para uma nova conta. A identidade mestre, seu e-mail e seu último vínculo funcional são protegidos contra remoção acidental.

## Publicação beta e dados reais

O publicador reutiliza somente a instância beta identificada pela prova privada. Confere conta e UUID, exporta o D1 antes da expansão e preserva as versões dos dois Workers. Não toca no D1 da auditoria P3/B5, em Apps Script, em arquivos do Drive ou em mensagens de e-mail. O preparo da administração usa a conta do arquivo privado já conferido e uma identidade produzida pelo login Google; não grava conta pessoal ou credencial no repositório. A ação de manutenção é registrada em demo_pessoas_preparos e no pacote privado do operador; não é apresentada como operação de usuário da API.

O Gerenciador de Pessoas continua ativo na equipe após o prazo do piloto TRT. O prazo do trancamento permanece em 02/12/2026 às 00h BRT. A instância atual conserva os URLs beta, mas o cadastro de Pessoas já contém dados reais e não deve ser reinicializado como demonstração.

**Importação concluída, conforme o JSON do operador fornecido pelo responsável em 29/11/2026.** As planilhas e o backup continuam privados. Não repetir a carga: edições e permissões posteriores precisam ser preservadas. Para manutenção, usar [o operador de Pessoas reais](../../laboratorio/pessoas-reais/README.md); para localizar campos ausentes e escolhas pendentes, usar [a conferência do cadastro](CONFERENCIA.md).

## Validação e proporcionalidade

Interface e ficha: N2-C2. Autorização, sessões e alterações de banco: N3-C2. A validação é automatizada em D1 local e Chromium, com casos negativos de autorização, escopo, duplicidades, concorrência e ausência de efeitos Google. Os fluxos futuros não recebem fecho por possuírem apenas configuração de perfil. O novo namespace da simulação de extensibilidade é sap: apr passou a representar um módulo planejado real.
