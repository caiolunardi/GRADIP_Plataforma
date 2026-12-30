# Manifesto dos artefatos

- [Manifesto histórico de 28 entradas](historico/pacote-2026-11-14/MANIFEST_INDEPENDENTE.json). SHA-256 agregado histórico: 88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302.
- [Manifesto das 36 entradas do ZIP](evidencias/r0-pacote-integral.json). SHA-256 do ZIP de origem: c0bc4a56ece53203bc78a9168713daa27a5bc4e5f9a61e75a67cef7e62d1a554.
- [Manifesto da árvore de artefatos da revisão](evidencias/manifesto-revisao.json), com caminhos relativos a esta pasta, bytes e SHA-256 de todos os arquivos versionados aqui, exceto o próprio manifesto JSON. Use o SHA Git do PR para fixar a versão deste manifesto.

O agregado é SHA-256 das linhas ordenadas por caminho, cada uma com o caminho, espaço, hash SHA-256 hexadecimal minúsculo e LF final. As listas preservam bytes UTF-8. A regra .gitattributes conserva bytes e evita transformação de CRLF no checkout. Use `python -X utf8 ferramentas/verify_original.py` para o histórico e `python -X utf8 ferramentas/verify_revision.py` para a revisão. O prefixo historico/pacote-2026-11-14 faz parte do manifesto da revisão, mas não entra no hash recuperado do período I. O SHA Git fixa a proveniência dos blobs e do manifesto, não substitui os hashes de conteúdo.
