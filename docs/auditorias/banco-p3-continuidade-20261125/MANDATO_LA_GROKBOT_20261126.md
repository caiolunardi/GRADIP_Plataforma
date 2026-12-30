# Continuidade P3 — LA agrupado, contas e medições

26/11/2026, America/Sao_Paulo. Destinatário: Grokbot, executor no PC do trabalho. Autorização: responsável pelo GRADIP, que aceitou prosseguir com este preparo após o fecho H31 e autorizou anteriormente a automação em Docker e os ensaios sintéticos auditados no mesmo ambiente de homologação. Não pedir outra confirmação genérica para cada comando dentro deste escopo. Uma dependência realmente ausente deve ser documentada e agrupada com as demais, enquanto os trabalhos independentes continuam.

## 1. Leia e fixe a revisão

Leia `Contexto/README.md`, o corte atual de `ATUAL.md`, `PENDENCIAS.md`, `DECISOES.md`, o [relatório desta preparação](LA_PREPARO_20261126.md), [manual LA](../../banco/historico/laboratorio-p3-externo/lotes/LA.md) e [organização das contas/medições](CONTAS_E_MEDICOES_20261126.md). Fixe o SHA deste PR em clone/worktree separado, sem alterar seu checkout de trabalho ou os planos antigos.

A base documental é o PR #31 em `7ead9e74c96450ca6c0c723cad62886845f9c7e2`. Os executores incorporam os gates já revistos do PR #25 em `fd1a872df0932017103ec79a2cb865e209d473aa` e acrescentam LA. Não usar a cópia antiga `f3eff30` para esta rodada.

Produto de referência, somente leitura: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Runtime de homologação relatado na campanha: `06949b7beeba4d1d2211ad755722e541b3b74e52` (GRA-2-A1). Reconfirme a prova privada de publicação e que ACE/PES/INS/API usados continuam equivalentes à referência. Divergência desconhecida exige diagnóstico, não um novo deploy.

## 2. Gate local e Docker, sem interação humana

Confira os arquivos e execute a suíte completa no Windows nativo e na imagem existente do laboratório. Resultado de referência desta preparação: **53/53 no Linux nativo**, 40 testes anteriores + 13 de LA. Não é prova Docker nem prova remota.

No contêiner, reutilize `testes/Rodar-Testes.ps1` com `-Imagem gradip-p3-lab-ad812324:1`, ou o ID completo da mesma imagem conferido contra a prova local. Registre tag, ID completo, origem da imagem e `base_digest` real; se continuar indisponível, mantenha `null` com a limitação, sem inventar digest.

```powershell
# O agente resolve os caminhos existentes; o responsável não precisa colar isto.
& (Join-Path $lab 'laboratorio/p3-externo/testes/Rodar-Testes.ps1') `
  -Laboratorio $lab -Produto $produtoOriginal -Saida $saidaGate `
  -Imagem 'gradip-p3-lab-ad812324:1'
```

Manter `--network none`, filesystem raiz somente leitura, produto/lab montados somente leitura, temporários em tmpfs e saída específica gravável; sem perfil de navegador, preparos privados, credenciais ou socket Docker no contêiner. Nenhuma dependência nova é necessária. Falha local fica FAIL: preservar a tentativa e corrigir apenas o laboratório em commit próprio antes de repetir o gate. Não fazer merge nem editar produto para forçar PASS.

## 3. Uma rodada LA no host de homologação

Depois do gate, usar a configuração/provas que já estão no PC. Criar apenas uma cópia privada para LA, fora do Git, com `lotes_autorizados: ["LA"]` e pasta de saídas nova. Não modificar a config nem os recursos de B4/B5. Os campos antigos de `identidade_teste` continuam no schema por compatibilidade e **não serão usados nem alterados** pelo LA.

Conferir conta Cloudflare e UUID contra P2, perfil `gradip-institucional`, nome `gradip-homologacao`, origem/Worker de homologação e catálogo 5/5, 14 migrations, FK zero. Nome do banco isolado não basta. O CLI exige preflight original, autorização de leitura/escrita ligada ao mesmo alvo, backup e bookmark antes da carga, configuração Wrangler exclusiva e plano/jornal privado.

Rodar primeiro o PLANO. Conferido o plano, executar **uma vez**:

```powershell
node (Join-Path $lab 'laboratorio/p3-externo/executar.mjs') --config $configLA --lote LA
node (Join-Path $lab 'laboratorio/p3-externo/executar.mjs') --config $configLA --lote LA --executar
```

Esta autorização cobre somente as quatro identidades fictícias próprias e seus recursos descritos no manual LA, com limpeza automática. Não usar contas do responsável, identidade de B1, Gmail real, perfis reais, filas ou recursos B4/B5 como alvo. Coordenar para não haver outra rodada de escrita em paralelo; LA pode ocupar a espera do B5, sem mexer em seu calendário.

Preservar o resultado esperado: **H-12 PARCIAL**, pois falta novo login Google real; H-23/H-24/H-04e, se conformes, apenas propostas de fecho sintéticas; resultado geral **FAIL/exit 2** enquanto H-12 estiver parcial. Isso não manda repetir, não significa falha da limpeza e não autoriza retirar H-12 da lista para fabricar PASS. Analisar `erro_original`, `erro_limpeza`, cada prova e a confirmação de limpeza separadamente.

Ao final, reconferir catálogo/14 migrations/FK zero por leitura e comparar o estado externo final com o retrato privado anterior. A comparação de digests feita pelo driver cobre os casos; a leitura posterior confirma também a preservação durante a limpeza. Nenhum dado desse retrato entra no extrato público.

Se uma execução anterior tiver começado, preservar o plano. Carga parcial reconhecida ou provas já registradas levam a limpeza e FAIL sem repetir HTTP. Colisão/propriedade divergente bloqueia a limpeza da linha externa. Não resolver com restauração, exclusão ampla, novo plano ou edição da auditoria. Diagnosticar apenas o que restou, mantendo o erro inicial.

## 4. Trabalhos paralelos já concretos

- Reconciliar os aliases de contas do documento de organização com as provas privadas existentes, por leitura. Não criar conta Google, segundo cliente OAuth ou mudar admissão/perfil real nesta fase. Preencher somente o que for comprovado e juntar as lacunas numa lista única para a futura rodada de login.
- Preparar as coletas E-1/E-2/E-7/H-38/H-39 aproveitando B5 e a futura sessão Google; registrar campos e janelas conforme o documento, sem instalar gatilhos ou esgotar cotas.
- Continuar o B5 já autorizado na janela prevista. Os cinco critérios são H-35/H-36/H-40/H-45/E-3. Não repetir H31/S1/t3, não inserir tarefa dirigida para H41, não alargar o alvo para H30 e não repetir H32. O teto anterior de dois e-mails está esgotado. E-5 permanece pendente porque esta rodada não inclui novos envios.
- Anexar a prova real de expiração da sessão administrativa perdida, quando coletada como já previsto. A hora de expiração calculada não basta; não criar novo login para substituir a sessão perdida.

## 5. Entrega única e sanitizada

Entregar em branch e PR de evidências próprios, sem merge:

1. SHA do código executado e diferenças em relação a esta preparação, se houver.
2. Gate nativo/Docker: JUnit, log sanitizado, contagens, duração, exit e hashes. Declarar testes locais como locais.
3. LA: resultado por critério, provas HTTP/D1 e limpeza; janela e versão; como foi conferida a preservação das contas/perfis/admissões externos. Não substituir FAIL por uma frase de PASS.
4. Inventário de contas e plano de medições: estado comprovado, dependências reais e lacunas, sem exigir que o responsável redescubra o que já existe nas provas.
5. B5 e sessão administrativa em anexos separados, apenas se surgirem provas novas. Preservar rodadas anteriores e a autoria real de cada passo.

Publicar somente o material sanitizado. Plano com tokens, SQL operacional, backup, IDs Google, e-mails, sujeitos, UUIDs privados, caminhos pessoais e logs brutos permanecem fora do Git. O relatório deve declarar autor/finalidade/alvo/versão/recursos/efeitos/limpeza/método/limites; não omitir os efeitos reais do D1.

**O saldo permanece em 31 itens não condicionais abertos até revisão das provas remotas.** Não declarar P3 integral ou passagem a P4 por este gate local. Produção, merge, deploy, H37/restauração e novos e-mails não fazem parte deste encaminhamento.
