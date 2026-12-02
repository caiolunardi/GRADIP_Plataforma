# Reteste das passadas anteriores

Comando executado localmente em Node v24.22.3, com o mesmo modelo D1 e ferramentas registrados em COMANDOS.md:

```sh
node --test --test-concurrency=2 docs/auditorias/seguranca-20261202/testes/adversarial.test.mjs docs/auditorias/seguranca-20261202/testes/passada2.test.mjs
```

Resultado: 19 testes, 18 passaram, 1 falhou ao executar `sqlite3` (`ENOENT`). O executável não existe neste ambiente. A falha é da infraestrutura do teste SQLite mínimo de S-06; não é demonstração de defeito no produto. O teste do esquema D1 completo passou, assim como o conferidor de migrations. Nenhum código original ou teste anterior foi alterado para este reteste.

Os logs originais de execução da passagem anterior estão descritos em testes/SAIDA.md; suas versões são diferentes das usadas nesta consolidação. Os arquivos anteriores da branch no commit 621fd5f898fb02076c073a97dc4d8fe7f70913bd foram preservados.
