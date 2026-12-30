#!/usr/bin/env python3
"""Gera ../E_DICIONARIO_DADOS.md e os diagramas mermaid por domínio (DIAGRAMAS.md)
diretamente do DDL carregado em SQLite em memória — o dicionário nunca diverge do DDL."""
import sqlite3, glob, os, re
AQUI = os.path.dirname(os.path.abspath(__file__))
c = sqlite3.connect(":memory:"); c.execute("PRAGMA foreign_keys=ON")
comentarios = {}
for f in sorted(glob.glob(os.path.join(AQUI, "[0-3][0-9]_*.sql"))):
    sql = open(f, encoding="utf-8").read(); c.executescript(sql)
    for m in re.finditer(r"CREATE TABLE (\w+) \((.*?)\n\);", sql, re.S):
        for linha in m.group(2).splitlines():
            mm = re.match(r"\s+(\w+)\s+(TEXT|INTEGER|REAL)\b.*?--\s*(.+)$", linha)
            if mm: comentarios[(m.group(1), mm.group(1))] = mm.group(3).strip()
# Classificação 0–4 (docs/CLASSIFICACAO_DE_DADOS.md do legado): 0 público, 1 interno, 2 pessoal, 3 pessoal sensível/alto impacto, 4 segredo
N3 = {"justificativa","observacoes","observacoes_aluno","resumo_json","conteudo_json","motivo_cadastro","documento_sha256","decisao_historico","cumpre_requisitos"}
N2 = {"nome_civil","nome_social","tratamento","valor_normalizado","pessoa_id","solicitante_id","ator_pessoa_id","autor_id","texto","motivo",
      "ano_ingresso","email_contato_id","destinatario_pessoa_id","destinatario_identificador_id","antes","depois","nome_arquivo","creditos_matriculados",
      "ficara_abaixo_minimo","concluira_no_semestre","enviado_por","decidido_por","concedido_por","revogado_por","atualizado_por","analisado_por",
      "preparada_por","iniciado_por","resolvido_por","removido_por","criado_por","solicitado_por","conferido_por","ratificado_por","encerrado_por",
      "identificador_anterior_id","identificador_novo_id","motivo_transicao","motivo_encerramento","motivo_remocao","protocolo","chave_envio"}
N4 = {"sessao_hash"}
N1 = {"referencia","referencia_externa","payload_json","resultado_json","ultimo_erro","contexto_json","hash_legado","lease_dono","linha_sha256","chave_origem"}
def nivel(t, col):
    if col in N4: return 4
    if t.startswith("sol_det_") and col not in ("solicitacao_id",): return 3 if col in N3 else 2
    if col in N3: return 3
    if col in N2: return 2
    if col in N1: return 1
    if t.startswith(("aud_","mig_","int_","ace_sessao")): return 1
    return 0
tabelas = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
DOM = {"sys":"Sistema","org":"Pessoas e unidades","pes":"Pessoas e unidades","ace":"Acesso","aca":"Acadêmico","reg":"Regras curriculares",
       "per":"Períodos e solicitações","sol":"Períodos e solicitações","doc":"Documentos","col":"Colação e diplomas","grd":"Grade horária",
       "aud":"Auditoria","int":"Integração e notificação","ntf":"Integração e notificação","mig":"Migração"}
out = ["# E — Dicionário de dados", "", "> **Gerado** por `F_DDL/gerar_dicionario.py` a partir do DDL carregado em SQLite 3.46.1 — não editar à mão.",
       "> Nível = classificação 0 público · 1 interno · 2 pessoal · 3 pessoal de alto impacto/sensível · 4 segredo (critério de `docs/CLASSIFICACAO_DE_DADOS.md` do legado).",
       "> Instantes `*_em` são UTC ISO 8601; `versao` é a versão otimista (INV-10).", ""]
resumo = {}
for t in tabelas:
    cols = c.execute(f"PRAGMA table_info({t})").fetchall()
    fks = {r[3]: f"{r[2]}.{r[4]}" for r in c.execute(f"PRAGMA foreign_key_list({t})")}
    d = DOM[t.split("_")[0]]; resumo.setdefault(d, []).append((t, len(cols)))
    out += [f"## `{t}`", "", f"Domínio: {d}.", "", "| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |", "|---|---|---|---|---|---|---|---|"]
    for cid, nome, tipo, notnull, dflt, pk in cols:
        out.append(f"| `{nome}` | {tipo} | {'não' if notnull or pk else 'sim'} | {'✓' if pk else ''} | {fks.get(nome,'')} | {'' if dflt is None else dflt} | {nivel(t,nome)} | {comentarios.get((t,nome),'').replace('|','/')} |")
    out.append("")
cab = ["", "## Resumo por domínio", "", "| Domínio | Tabelas | Colunas |", "|---|---|---|"]
for d, ts in resumo.items(): cab.append(f"| {d} | {len(ts)} | {sum(n for _, n in ts)} |")
cab.append(f"| **Total** | **{len(tabelas)}** | **{sum(n for ts in resumo.values() for _, n in ts)}** |"); cab.append("")
out = out[:5] + cab + out[5:]
open(os.path.join(AQUI, "..", "E_DICIONARIO_DADOS.md"), "w", encoding="utf-8").write("\n".join(out))
# Diagramas por domínio
dg = ["# Diagramas ER por domínio (gerados do DDL)", "", "> Gerado por `gerar_dicionario.py`. Tabelas de outros domínios aparecem só como destino de FK.", ""]
por_dom = {}
for t in tabelas: por_dom.setdefault(DOM[t.split("_")[0]], []).append(t)
for d, ts in por_dom.items():
    dg += [f"## {d}", "", "```mermaid", "erDiagram"]
    for t in ts:
        cols = c.execute(f"PRAGMA table_info({t})").fetchall()
        dg.append(f"  {t} {{")
        for _, nome, tipo, _, _, pk in cols[:8]:
            dg.append(f"    {tipo or 'TEXT'} {nome}{' PK' if pk else ''}")
        if len(cols) > 8: dg.append(f"    TEXT mais_{len(cols)-8}_colunas")
        dg.append("  }")
    vistos = set()
    for t in ts:
        for r in c.execute(f"PRAGMA foreign_key_list({t})"):
            k = (r[2], t, r[3])
            if k in vistos or r[2] == t: continue
            vistos.add(k); dg.append(f"  {r[2]} ||--o{{ {t} : {r[3]}")
    dg += ["```", ""]
open(os.path.join(AQUI, "DIAGRAMAS.md"), "w", encoding="utf-8").write("\n".join(dg))
print("tabelas", len(tabelas), "colunas", sum(n for ts in resumo.values() for _, n in ts))
