# Importar o pacote completo na branch documental (opcional)

O PR #11 já existe como **rascunho**, mas só os arquivos resumidos foram publicados pelo conector. Para completar com o material literal desta entrega, extraia o arquivo ZIP entregue no chat **na raiz do repositório**. Não extraia na `main` e não faça deploy.

Exemplo **PowerShell** (troque somente o caminho do ZIP que você baixar):

```powershell
cd D:\Projetos\GRADIP_Plataforma
git fetch origin
git switch chatgpt/arquitetura-banco-independente-20261114
Expand-Archive -LiteralPath 'C:\CAMINHO\gradip-banco-chatgpt-completo.zip' -DestinationPath . -Force
python docs\banco-chatgpt\tests\run_sqlite.py
python docs\banco-chatgpt\tests\test_hardening_post_comparison.py
git status --short
git add docs/banco-chatgpt
git commit -m "docs(gradip): publish complete independent database package and local evidence"
git push origin chatgpt/arquitetura-banco-independente-20261114
```

A branch já contém versão abreviada do `README.md`: a extração substituirá **apenas esse arquivo na pasta autorizada** pela versão completa do ZIP e acrescentará os demais. Antes do `git add`, confira `git status --short`; se mostrar alterações fora de `docs/banco-chatgpt/`, **interrompa** e investigue, sem fazer o commit.

### Validar o congelamento

O manifesto guarda 28 caminhos + SHA-256 individuais e digest global. Basta recalcular os arquivos pré-confronto com `Get-FileHash -Algorithm SHA256` ou script Python de sua preferência e comparar. Não alterar esses 28 arquivos; qualquer refinamento será um arquivo/commit posterior e documentado.

**A extração não executa SQL contra Cloudflare.** Ela apenas copia documentos e testes. O PR permanece em draft e o merge exige decisão humana.
