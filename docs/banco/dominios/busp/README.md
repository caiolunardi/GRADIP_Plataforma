# 2ª via do BUSP

Pedido de segunda via do Bilhete Único USP. O aluno registra roubo/furto (com boletim) ou perda/extravio. A Contabilidade confirma o recolhimento da perda. O Serviço de Graduação registra a emissão feita no Júpiter e avisa a retirada. Defeito no cartão não gera pedido: o atendimento é no balcão.

As regras estão em [REGRAS_DE_NEGOCIO.md](../../REGRAS_DE_NEGOCIO.md), seção do módulo `busp`. O contrato lido do legado está fora deste repositório (`docs/sistemas/segunda-via-busp` do repositório dos sistemas em Apps Script, commit `c06c569`).

A Contabilidade entra com a mesma conta Google do portal. A permissão é o menu **Painel do BUSP (Contabilidade)**, concedido só pelo administrador. Outras funcionalidades do mesmo usuário entram como novos menus, sem mudar o esquema.
