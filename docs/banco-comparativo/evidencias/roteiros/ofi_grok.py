"""Confronto do mandato 03, caso CC-E1 (extensão por módulo): o módulo
sintético de ofícios aplicado à proposta Grok (PR #1, 1e6297b).
Usa lib.py, dados_sinteticos.py e servico.py da cópia intacta e o arquivo
oficios_ensaio.sql escrito para o ensaio. Dados fictícios, SQLite em memória.
Uso: python3 ofi_grok.py <G_verificacao intacto> <oficios_ensaio.sql>"""
import sys, os, json
G, MOD = sys.argv[1], sys.argv[2]
sys.path.insert(0, G)
from lib import criar_banco, batch, agora, novo_id, canon, ErroBanco, contagem_linhas, hash_esquema
from dados_sinteticos import semear, T0
import servico as S

PROPOSTA, SHA = "Grok", "1e6297bf4290071979ab0407c38d3e238af6b0c3"
saida = []
def registrar(caso, exercido, esperado, observado, passou):
    r = {"proposta": PROPOSTA, "sha": SHA, "caso": caso, "exercido": exercido, "esperado": esperado, "observado": observado, "veredito": "CONFORME" if passou else "NAO_CONFORME"}
    saida.append(r); print(json.dumps(r, ensure_ascii=False))
n = lambda c, sql, p=(): c.execute(sql, p).fetchone()[0]

# 1. Estrutura (como o V-EXT-01 do autor): hash dos objetos que já existiam e linhas fora do módulo.
c = criar_banco(); ids = semear(c, n_alunos=4)
h0, nomes = hash_esquema(c); linhas0 = contagem_linhas(c)
mestre0 = {(t, nm): s for t, nm, s in c.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL")}
erro = None
try: c.executescript(open(MOD, encoding="utf-8").read())
except Exception as e: erro = str(e)
h1, _ = hash_esquema(c, nomes); _, todos = hash_esquema(c); linhas1 = contagem_linhas(c)
mestre1 = {(t, nm): s for t, nm, s in c.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL")}
alterados = sorted(f"{t}:{nm}" for (t, nm), s in mestre0.items() if mestre1.get((t, nm)) != s)
novos = sorted(f"{t}:{nm}" for (t, nm) in mestre1 if (t, nm) not in mestre0)
fora = sorted(f"{t} +{linhas1[t] - linhas0.get(t, 0)}" for t in linhas1 if not t.startswith("ofi_") and linhas1[t] != linhas0.get(t))
registrar("CC-E1a", "aplicar oficios_ensaio.sql sobre o banco do autor com semear(n_alunos=4); comparar sqlite_master objeto a objeto e as linhas por tabela",
          "nenhum objeto existente alterado; objetos novos só ofi_; fora do módulo, só linhas de catálogo",
          {"erro": erro, "hash_nucleo_igual": h0 == h1, "alterados": alterados, "novos": {"tabelas": sum(x.startswith("table:") for x in novos), "indices": sum(x.startswith("index:") for x in novos),
           "gatilhos": sum(x.startswith("trigger:") for x in novos), "nomes": novos}, "linhasForaDoModulo": fora},
          erro is None and h0 == h1 and not alterados and all(x.split(":")[1].startswith(("ofi_", "ix_ofi_", "trg_ofi_", "sqlite_autoindex_ofi_")) for x in novos))

# 2. Dados do ambiente: órgão emissor, destinatários e papéis.
CG = novo_id(); P_A, P_B = novo_id(), novo_id()
batch(c, [
    ("INSERT INTO org_unidade (id, sigla, nome, tipo, unidade_pai_id, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?)", (CG, "CG", "Comissao Ficticia", "COMISSAO", ids["ip"], T0, T0)),
    ("INSERT INTO pes_pessoa (id, nome_civil, criado_em, atualizado_em) VALUES (?,?,?,?)", (P_A, "Chefia Ficticia A", T0, T0)),
    ("INSERT INTO pes_pessoa (id, nome_civil, criado_em, atualizado_em) VALUES (?,?,?,?)", (P_B, "Chefia Ficticia B", T0, T0)),
    ("INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,escopo_ref,valido_desde,motivo,concedido_por,concedido_em) VALUES (?,?,?,?,?,?,?,?,?)",
     (novo_id(), ids["sem_papel"], "EMISSOR_OFICIOS", "UNIDADE", CG, T0, "ensaio", ids["admin"], T0)),
    ("INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,escopo_ref,valido_desde,motivo,concedido_por,concedido_em) VALUES (?,?,?,?,?,?,?,?,?)",
     (novo_id(), ids["leitor"], "LEITOR_OFICIOS", "GLOBAL", None, T0, "ensaio", ids["admin"], T0)),
])
EMISSOR = ids["sem_papel"]

# 3. Serviço do módulo, no molde de servico.submeter (um batch: asserção, negócio, auditoria, jobs, idempotência).
def emitir_lote(c, pessoa_id, orgao, ano, destinos, chave, t=None, email_invalido_no=None):
    t = t or agora(); escopo = "ofi.emitir"
    corpo = {"orgao": orgao, "ano": ano, "destinos": [d["unidade"] for d in destinos]}
    h, previa = S._idem_pre(c, escopo, chave, corpo)
    if previa is not None:
        return previa | {"repetida": True}
    lote, ev, k = novo_id(), novo_id(), len(destinos)
    cmds = [
        (S.SQL_AUTORIZADO, (pessoa_id, "oficio.emitir", t, t, None, orgao)),
        ("INSERT INTO ofi_contador (orgao_id, ano, ultimo) VALUES (?,?,?) ON CONFLICT (orgao_id, ano) DO UPDATE SET ultimo = ultimo + excluded.ultimo", (orgao, ano, k)),
        ("INSERT INTO ofi_lote (id, orgao_id, assunto, emitido_por, emitido_em, correlacao_id) VALUES (?,?,?,?,?,?)", (lote, orgao, "Grade horaria ficticia", pessoa_id, t, chave)),
        S._evento(ev, "OFICIO.LOTE_EMITIR", pessoa_id, "ofi_lote", lote, chave, t, "oficio.emitir", {"destinos": k}),
    ]
    for i, d in enumerate(destinos, 1):
        email = "Fora@Do.Padrao" if (i - 1) == email_invalido_no else d["email"]
        cmds += [
            ("""INSERT INTO ofi_oficio (id, lote_id, orgao_id, ano, sequencial, numero_formal, assunto, destino_unidade_id, destinatario_pessoa_id, destinatario_email, situacao, criado_em, atualizado_em)
                SELECT ?, ?, q.orgao_id, q.ano, q.ultimo - ? + ?, 'Of.' || u.sigla || '/' || printf('%03d', q.ultimo - ? + ?) || '/IP/' || strftime('%d%m%Y', ?), ?, ?, ?, ?, 'RASCUNHO', ?, ?
                  FROM ofi_contador q JOIN org_unidade u ON u.id = q.orgao_id WHERE q.orgao_id = ? AND q.ano = ?""",
             (d["oficio"], lote, k, i, k, i, t, "Grade horaria ficticia", d["unidade"], d["pessoa"], email, t, t, orgao, ano)),
            ("""INSERT INTO int_job (id, tipo, chave_idempotencia, payload_json, entidade_tipo, entidade_id, estado, disponivel_em, criado_em, atualizado_em)
                VALUES (?, 'GMAIL_RASCUNHO', ?, ?, 'ofi_oficio', ?, 'PENDENTE', ?, ?, ?)""", (d["job"], "ofi-rascunho:" + d["oficio"], canon({"oficio_id": d["oficio"]}), d["oficio"], t, t, t)),
            ("INSERT INTO ofi_expedicao (oficio_id, job_id, situacao, atualizado_em) VALUES (?, ?, 'PEDIDA', ?)", (d["oficio"], d["job"], t)),
            ("INSERT INTO ofi_tramite (id, oficio_id, evento, situacao_nova, ator_pessoa_id, aud_evento_id, ocorrido_em) VALUES (?, ?, 'EMITIDO', 'RASCUNHO', ?, ?, ?)", (novo_id(), d["oficio"], pessoa_id, ev, t)),
        ]
    cmds.append(("""INSERT INTO sys_idempotencia (escopo, chave, hash_requisicao, resposta_json, pessoa_id, criado_em, expira_em)
                    SELECT ?, ?, ?, json_object('lote', ?, 'ultimo', ultimo), ?, ?, ? FROM ofi_contador WHERE orgao_id = ? AND ano = ?""",
                 (escopo, chave, h, lote, pessoa_id, t, agora(604800), orgao, ano)))
    batch(c, cmds)
    return json.loads(c.execute("SELECT resposta_json FROM sys_idempotencia WHERE escopo = ? AND chave = ?", (escopo, chave)).fetchone()[0]) | {"repetida": False}

# Conclusão do job com a reação do módulo no mesmo batch. servico.concluir_job
# monta e executa o próprio batch e só conhece o sucesso: para o módulo reagir
# no mesmo batch é preciso mudar o serviço do núcleo (gancho), e a falha
# (FALHOU, evento INTEGRACAO.JOB_FALHAR) não tem função no serviço.
def concluir_com_reacao(c, executor, jid, executor_pessoa_id, rascunho=None, erro=None, t=None):
    t = t or agora()
    tent = n(c, "SELECT max(numero) FROM int_tentativa WHERE job_id = ?", (jid,)); chave = f"{jid}:{tent}"
    h, previa = S._idem_pre(c, "int.job.concluir", chave, {"jid": jid, "rascunho": rascunho, "erro": erro})
    if previa is not None:
        return previa | {"repetida": True}
    ev = novo_id(); ok = erro is None
    batch(c, [
        ("INSERT INTO sys_assercao(ok, codigo) SELECT (SELECT count(*) FROM int_job WHERE id = ? AND estado = 'EM_EXECUCAO' AND lease_dono = ?) = 1, 'CONFLITO_VERSAO'", (jid, executor)),
        ("""UPDATE int_job SET estado = ?, lease_dono = NULL, lease_ate = NULL, resultado_json = ?, ultimo_erro = ?, versao = versao + 1, atualizado_em = ? WHERE id = ?""",
         ("CONCLUIDO" if ok else "FALHOU", canon({"rascunho": rascunho}) if ok else None, erro, t, jid)),
        ("UPDATE int_tentativa SET terminado_em = ?, resultado = ?, erro = ? WHERE job_id = ? AND numero = ?", (t, "OK" if ok else "ERRO", erro, jid, tent)),
        S._evento(ev, "INTEGRACAO.JOB_CONCLUIR" if ok else "INTEGRACAO.JOB_FALHAR", executor_pessoa_id, "int_job", jid, chave, t, "integracao.executar", {"erro": erro}, "INTEGRACAO", "EXECUTOR_INTEGRACAO"),
        # reação do módulo ofi
        ("INSERT INTO aud_alteracao (id, evento_id, campo, antes, depois) SELECT ?, ?, 'ofi_expedicao.situacao', situacao, ? FROM ofi_expedicao WHERE job_id = ?",
         (novo_id(), ev, "RASCUNHO_CRIADO" if ok else "FALHOU", jid)),
        ("UPDATE ofi_expedicao SET situacao = ?, rascunho_id = ?, erro = ?, versao = versao + 1, atualizado_em = ? WHERE job_id = ? AND situacao = 'PEDIDA'",
         ("RASCUNHO_CRIADO" if ok else "FALHOU", rascunho, erro, t, jid)),
        ("""INSERT INTO ofi_tramite (id, oficio_id, evento, situacao_nova, ator_pessoa_id, aud_evento_id, ocorrido_em)
            SELECT ?, x.oficio_id, ?, o.situacao, NULL, ?, ? FROM ofi_expedicao x JOIN ofi_oficio o ON o.id = x.oficio_id WHERE x.job_id = ?""",
         (novo_id(), "RASCUNHO_CRIADO" if ok else "EXPEDICAO_FALHOU", ev, t, jid)),
        ("""INSERT INTO sys_idempotencia (escopo, chave, hash_requisicao, resposta_json, pessoa_id, criado_em, expira_em) VALUES ('int.job.concluir', ?, ?, ?, ?, ?, ?)""",
         (chave, h, canon({"job": jid, "estado": "CONCLUIDO" if ok else "FALHOU"}), executor_pessoa_id, t, agora(604800))),
    ])
    return {"job": jid, "estado": "CONCLUIDO" if ok else "FALHOU", "repetida": False}

def foto():
    return {"contador": (c.execute("SELECT ultimo FROM ofi_contador WHERE orgao_id = ? AND ano = 2027", (CG,)).fetchone() or [None])[0],
            "lotes": n(c, "SELECT count(*) FROM ofi_lote"), "oficios": n(c, "SELECT count(*) FROM ofi_oficio"),
            "semDocumento": n(c, "SELECT count(*) FROM ofi_oficio WHERE arquivo_id IS NULL"), "jobs": n(c, "SELECT count(*) FROM int_job WHERE entidade_tipo = 'ofi_oficio'"),
            "expedicoes": n(c, "SELECT count(*) FROM ofi_expedicao"), "tramites": n(c, "SELECT count(*) FROM ofi_tramite"),
            "eventosOfi": n(c, "SELECT count(*) FROM aud_evento WHERE codigo = 'OFICIO.LOTE_EMITIR'")}
def tentar(fn, *a, **k):
    try: return fn(*a, **k)
    except ErroBanco as e: return {"erro": e.codigo}
destinos = [{"oficio": novo_id(), "job": novo_id(), "unidade": ids["dep_a"], "pessoa": P_A, "email": "chefia-a@exemplo.invalid"},
            {"oficio": novo_id(), "job": novo_id(), "unidade": ids["dep_b"], "pessoa": P_B, "email": "chefia-b@exemplo.invalid"}]

a = foto(); r = tentar(emitir_lote, c, EMISSOR, CG, 2027, destinos, "k-" + novo_id(), email_invalido_no=1); d = foto()
registrar("CC-E1b", "emissão de lote com 2 destinos em que a 2ª linha de ofício viola um CHECK, depois de contador, lote, evento, 1º ofício, job, expedição e trâmite",
          "falha; nada fica", {"resposta": r, "antes": a, "depois": d}, "erro" in r and a == d)
a = foto(); r1 = tentar(emitir_lote, c, ids["leitor"], CG, 2027, destinos, "k-" + novo_id()); r2 = tentar(emitir_lote, c, EMISSOR, ids["sg"], 2027, destinos, "k-" + novo_id()); d = foto()
registrar("CC-E1c", "emissão pelo papel LEITOR_OFICIOS (sem oficio.emitir) e pelo EMISSOR_OFICIOS com escopo UNIDADE = CG emitindo pelo órgão SGRAD",
          "NAO_AUTORIZADO nos dois; nenhum número consumido", {"leitor": r1, "outroOrgao": r2, "antes": a, "depois": d},
          r1.get("erro") == "NAO_AUTORIZADO" and r2.get("erro") == "NAO_AUTORIZADO" and a == d)
CHAVE = "k-" + novo_id()
a = foto(); r = tentar(emitir_lote, c, EMISSOR, CG, 2027, destinos, CHAVE); d = foto()
numeros = [x[0] for x in c.execute("SELECT numero_formal FROM ofi_oficio ORDER BY sequencial")]
rr = tentar(emitir_lote, c, EMISSOR, CG, 2027, destinos, CHAVE); d2 = foto()
registrar("CC-E1d", "emissão autorizada (EMISSOR_OFICIOS com escopo UNIDADE = CG) de lote com 2 destinos, sem documento; depois, a mesma chave repetida",
          "contador 2, 2 ofícios RASCUNHO sem documento com números 001 e 002, 2 jobs, 2 expedições, 2 trâmites, 1 evento; repetição devolve a resposta registrada sem mudar nada",
          {"resposta": r, "numeros": numeros, "antes": a, "depois": d, "repeticao": rr, "depoisDaRepeticao": d2},
          "erro" not in r and d["contador"] == 2 and d["oficios"] == 2 and d["semDocumento"] == 2 and d["jobs"] == 2 and d["expedicoes"] == 2 and d["tramites"] == 2 and d["eventosOfi"] == 1
          and [x.split("/")[1] for x in numeros] == ["001", "002"] and rr.get("repetida") is True and d == d2)
reservados = S.reservar_jobs(c, "executor-ficticio")
ok = tentar(concluir_com_reacao, c, "executor-ficticio", destinos[0]["job"], ids["executor"], rascunho="rascunho-ficticio-1")
fa = tentar(concluir_com_reacao, c, "executor-ficticio", destinos[1]["job"], ids["executor"], erro="DESTINATARIO_RECUSADO")
rp = tentar(concluir_com_reacao, c, "executor-ficticio", destinos[1]["job"], ids["executor"], erro="DESTINATARIO_RECUSADO")
estado = [dict(zip(("numero", "situacao", "arquivo", "expedicao", "erro", "job", "tentativas"), x)) for x in c.execute(
    """SELECT o.numero_formal, o.situacao, o.arquivo_id, x.situacao, x.erro, j.estado, (SELECT group_concat(resultado) FROM int_tentativa WHERE job_id = j.id)
       FROM ofi_oficio o JOIN ofi_expedicao x ON x.oficio_id = o.id JOIN int_job j ON j.id = x.job_id ORDER BY o.sequencial""")]
trilha = [dict(zip(("numero", "evento", "situacao_nova", "codigo", "origem", "ator_tipo"), x)) for x in c.execute(
    """SELECT o.numero_formal, t.evento, t.situacao_nova, e.codigo, e.origem, e.ator_tipo FROM ofi_tramite t JOIN ofi_oficio o ON o.id = t.oficio_id
       JOIN aud_evento e ON e.id = t.aud_evento_id ORDER BY o.sequencial, CASE t.evento WHEN 'EMITIDO' THEN 0 ELSE 1 END""")]
fk = c.execute("PRAGMA foreign_key_check").fetchall(); integ = n(c, "PRAGMA integrity_check")
registrar("CC-E1e", "servico.reservar_jobs; conclusão do 1º job com sucesso e do 2º com falha (DESTINATARIO_RECUSADO), com a reação do módulo no mesmo batch; repetir a conclusão com falha",
          "2 jobs reservados; ofício 001 com rascunho criado e 002 com expedição FALHOU, os dois em RASCUNHO; trilha EMITIDO → RASCUNHO_CRIADO / EXPEDICAO_FALHOU ligada aos eventos; repetição devolve a resposta registrada; FK e integridade ok",
          {"reservados": len(reservados), "conclusao": ok, "falha": fa, "repeticao": rp, "estado": estado, "trilha": trilha, "fk": len(fk), "integridade": integ,
           "nota": "a conclusão com reação e a falha foram escritas para o ensaio: servico.concluir_job não tem gancho para o módulo e não trata falha"},
          len(reservados) == 2 and ok.get("estado") == "CONCLUIDO" and fa.get("estado") == "FALHOU" and rp.get("repetida") is True
          and estado[0]["expedicao"] == "RASCUNHO_CRIADO" and estado[1]["expedicao"] == "FALHOU" and all(e["situacao"] == "RASCUNHO" and e["arquivo"] is None for e in estado)
          and len(trilha) == 4 and not fk and integ == "ok")
print(f"{sum(r['veredito'] == 'CONFORME' for r in saida)}/{len(saida)} conformes", file=sys.stderr)
