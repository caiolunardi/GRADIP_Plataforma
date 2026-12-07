# Instruções para agentes — Sistemas GRADIP

## Retomada

Antes de trabalhar, leia [Contexto/README.md](Contexto/README.md), o estado vigente em [Contexto/ATUAL.md](Contexto/ATUAL.md), as [decisões do responsável](Contexto/DECISOES.md) e as [pendências](Contexto/PENDENCIAS.md). Estado histórico, código candidato e versão publicada são coisas diferentes.

## Premissa obrigatória: preservar as regras e funcionalidades do legado

As implementações novas devem seguir os contratos, as regras de negócio e as funcionalidades estabelecidas em [Sistemas_IPUSP_GoogleScript](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript), respeitando as mudanças já autorizadas pelo responsável neste projeto.

Leia a [premissa de paridade com o legado](docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md) antes de implementar ou revisar um serviço. Use a [matriz de regras](docs/portal/MATRIZ_REGRAS_MIGRACAO.md) como ponto de partida e consulte as fontes do sistema correspondente. O inventário não substitui a leitura dos campos, contratos, funções e fluxo efetivamente envolvidos na mudança.

Para cada entrega funcional:

1. Identifique a versão/commit e os arquivos do legado consultados; confronte contratos, documentação e comportamento do código.
2. Registre a correspondência entre regra/funcionalidade antiga, implementação nova e evidência de verificação. Mudanças de comportamento precisam ter a decisão aplicável identificada; não invente regra acadêmica nem altere responsabilidades para facilitar a implementação.
3. Preserve as decisões já tomadas neste projeto. Isso inclui login alternativo autorizado, política atual de contatos, conferência humana e a responsabilidade da equipe pelos históricos escolares da Colação.
4. Entregue o circuito completo: configurações aplicáveis no app → envio do aluno → protocolo/anexos → aviso, selo e rota corretos → localização e atendimento pela equipe → acompanhamento e histórico. Teste também pedido pendente que ainda não tem processo, quando esse estado existir no serviço.
5. Valide por comportamento e pela jornada integrada. Suíte unitária verde ou formulário que grava não comprovam, sozinhos, paridade nem funcionamento do gerenciador. Separe prova local, inferência e homologação real.

Tecnologia, persistência e apresentação podem ser adaptadas mantendo o contrato funcional. Defeitos antigos não viram requisitos de reprodução. Divergências sem decisão são registradas no item afetado; decisões já aprovadas não devem ser reabertas.

## Ordem vigente dos próximos pacotes

Decisão do responsável em 04/12/2026: **B10 → B8 → B9**. **B11 fica para depois de B8/B9 e da especificação própria que o responsável enviará.** Os identificadores dos pacotes não definem sua prioridade numérica.

B10 cobre a Estrutura Curricular e os dados necessários para preparar a grade. Não antecipar nele o fluxo de preenchimento, as áreas de secretarias/docentes, suas permissões, etapas ou ratificações. As duas áreas próprias fazem parte do futuro B11; o protótipo atual não é contrato aprovado para esse novo fluxo. A configuração de Drive por setor permanece prevista para B11.

## Acervo histórico e publicação

A possível transferência das fontes do repositório antigo para este é uma intenção futura de acervo histórico, sem execução como parte da plataforma. Não mover, copiar em massa, arquivar ou desativar o repositório antigo por inferência desta premissa. Arquivamento das fontes e migração de dados operacionais são trabalhos distintos.

Siga a política Git/publicação vigente em [Contexto/DECISOES.md](Contexto/DECISOES.md). Esta orientação não amplia autorização de merge, deploy, envio de mensagens ou operação remota. Verificações devem ser proporcionais ao que mudou; documentação isolada não exige repetir suítes de aplicação.
