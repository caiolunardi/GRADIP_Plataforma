"""Camada de serviço de referência (emula o Worker). Cada comando monta UM batch atômico:
asserções -> negócio -> auditoria -> jobs -> idempotência."""
import json
from lib import batch, agora, novo_id, sha256, canon, ErroBanco, ZERO

SQL_AUTORIZADO = """INSERT INTO sys_assercao(ok, codigo) SELECT EXISTS (
  SELECT 1 FROM ace_permissao_efetiva p WHERE p.pessoa_id = ? AND p.permissao_codigo = ?
     AND p.valido_desde <= ? AND (p.valido_ate IS NULL OR p.valido_ate > ?)
     AND (p.escopo_tipo = 'GLOBAL' OR (p.escopo_tipo = 'SOL_TIPO' AND p.escopo_ref = ?) OR (p.escopo_tipo = 'UNIDADE' AND p.escopo_ref = ?))), 'NAO_AUTORIZADO'"""

def pode(c, pessoa_id, permissao, quando=None, escopo=None):
    """Autorização no backend: negação por padrão (ACE-06 proposto)."""
    quando = quando or agora()
    r = c.execute("""SELECT 1 FROM ace_permissao_efetiva p WHERE p.pessoa_id = ? AND p.permissao_codigo = ?
        AND p.valido_desde <= ? AND (p.valido_ate IS NULL OR p.valido_ate > ?)
        AND (p.escopo_tipo = 'GLOBAL' OR p.escopo_ref = ?) LIMIT 1""", (pessoa_id, permissao, quando, quando, escopo)).fetchone()
    return r is not None

def _evento(ev_id, codigo, pessoa_id, entidade_tipo, entidade_id, correlacao, t, permissao=None, contexto=None, ator_tipo="PESSOA", origem="API"):
    return ("""INSERT INTO aud_evento (id, codigo, ator_tipo, ator_pessoa_id, permissao_codigo, entidade_tipo, entidade_id, resultado,
               correlacao_id, origem, contexto_json, ocorrido_em, criado_em) VALUES (?,?,?,?,?,?,?,'OK',?,?,?,?,?)""",
            (ev_id, codigo, ator_tipo, pessoa_id, permissao, entidade_tipo, entidade_id, correlacao, origem,
             canon(contexto) if contexto else None, t, t))

def _idem_pre(c, escopo, chave, corpo):
    h = sha256(canon(corpo))
    r = c.execute("SELECT hash_requisicao, resposta_json FROM sys_idempotencia WHERE escopo = ? AND chave = ?", (escopo, chave)).fetchone()
    if r:
        if r[0] != h:
            raise ErroBanco("IDEMPOTENCIA_CORPO_DIFERENTE")
        return h, json.loads(r[1])
    return h, None

def submeter(c, pessoa_id, tipo, semestre, conteudo, chave, itens=(), detalhe=None, confirmado=False, t=None, habilitacoes=()):
    t = t or agora()
    escopo = "sol.submeter"
    corpo = {"tipo": tipo, "semestre": semestre, "conteudo": conteudo, "itens": list(itens), "detalhe": detalhe, "hab": list(habilitacoes)}
    h, previa = _idem_pre(c, escopo, chave, corpo)
    if previa is not None:
        return previa | {"repetida": True}
    sid, vid, ev = novo_id(), novo_id(), novo_id()
    cmds = [
        (SQL_AUTORIZADO, (pessoa_id, "solicitacao.submeter", t, t, tipo, None)),
        ("""INSERT INTO sys_assercao(ok, codigo) SELECT EXISTS (SELECT 1 FROM sol_tipo st WHERE st.codigo = ? AND (st.modo_abertura = 'CONTINUO'
              OR EXISTS (SELECT 1 FROM per_janela j WHERE j.tipo_codigo = st.codigo AND j.finalidade = 'SUBMISSAO' AND j.ativa = 1
                         AND j.semestre_id = ? AND j.abre_em <= ? AND j.fecha_em > ?))), 'JANELA_FECHADA'""", (tipo, semestre, t, t)),
        ("""INSERT INTO sys_assercao(ok, codigo) SELECT
              CASE (SELECT politica_duplicidade FROM sol_tipo WHERE codigo = ?)
                WHEN 'PERMITIR' THEN 1
                WHEN 'CONFIRMAR' THEN (? = 1) OR NOT EXISTS (SELECT 1 FROM sol_solicitacao s JOIN sol_estado e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
                                       WHERE s.tipo_codigo = ? AND s.solicitante_id = ? AND e.terminal = 0)
                ELSE NOT EXISTS (SELECT 1 FROM sol_solicitacao s JOIN sol_estado e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
                                 WHERE s.tipo_codigo = ? AND s.solicitante_id = ? AND e.terminal = 0) END, 'DUPLICIDADE'""",
         (tipo, 1 if confirmado else 0, tipo, pessoa_id, tipo, pessoa_id)),
        ("""INSERT INTO sol_protocolo_seq (tipo_codigo, semestre_id, ultimo) VALUES (?, ?, 1)
              ON CONFLICT (tipo_codigo, semestre_id) DO UPDATE SET ultimo = ultimo + 1""", (tipo, semestre)),
        ("""INSERT INTO sol_solicitacao (id, tipo_codigo, solicitante_id, semestre_id, protocolo, estado_codigo, submetida_em, atualizado_por, criado_em, atualizado_em)
              SELECT ?, st.codigo, ?, ?, st.prefixo_protocolo || '-' || replace(?, '-', '') || '-' || printf('%05d', q.ultimo), st.estado_inicial, ?, ?, ?, ?
                FROM sol_tipo st JOIN sol_protocolo_seq q ON q.tipo_codigo = st.codigo AND q.semestre_id = ? WHERE st.codigo = ?""",
         (sid, pessoa_id, semestre, semestre, t, pessoa_id, t, t, semestre, tipo)),
        ("""INSERT INTO sol_versao (id, solicitacao_id, numero, conteudo_json, conteudo_sha256, autor_id, criado_em) VALUES (?,?,1,?,?,?,?)""",
         (vid, sid, canon(conteudo), sha256(canon(conteudo)), pessoa_id, t)),
    ]
    for i, it in enumerate(itens, 1):
        cmds.append(("""INSERT INTO sol_item_disciplina (id, solicitacao_id, versao_numero, ordem, disciplina_id, codigo_informado, nome_informado, turma)
                        VALUES (?,?,1,?,?,?,?,?)""", (novo_id(), sid, i, it.get("disciplina_id"), it.get("codigo"), it.get("nome"), it.get("turma"))))
    for hab in habilitacoes:
        cmds.append(("INSERT INTO sol_habilitacao_pedida (solicitacao_id, habilitacao_id) VALUES (?,?)", (sid, hab)))
    if detalhe:
        tabela, campos = detalhe
        cols = ["solicitacao_id"] + list(campos)
        cmds.append((f"INSERT INTO {tabela} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", (sid, *campos.values())))
    cmds += [
        _evento(ev, "SOLICITACAO.CRIAR", pessoa_id, "sol_solicitacao", sid, chave, t, "solicitacao.submeter", {"tipo": tipo}),
        ("""INSERT INTO int_job (id, tipo, chave_idempotencia, payload_json, entidade_tipo, entidade_id, estado, disponivel_em, criado_em, atualizado_em)
              VALUES (?, 'EMAIL_RECIBO', ?, ?, 'sol_solicitacao', ?, 'PENDENTE', ?, ?, ?)""",
         (novo_id(), "recibo:" + sid, canon({"solicitacao_id": sid, "modelo": "RECIBO_SOLICITACAO"}), sid, t, t, t)),
        ("""INSERT INTO sys_idempotencia (escopo, chave, hash_requisicao, resposta_json, pessoa_id, criado_em, expira_em)
              SELECT ?, ?, ?, json_object('id', s.id, 'protocolo', s.protocolo, 'estado', s.estado_codigo), ?, ?, ? FROM sol_solicitacao s WHERE s.id = ?""",
         (escopo, chave, h, pessoa_id, t, agora(604800), sid)),
    ]
    batch(c, cmds)
    r = c.execute("SELECT resposta_json FROM sys_idempotencia WHERE escopo = ? AND chave = ?", (escopo, chave)).fetchone()
    return json.loads(r[0]) | {"repetida": False}

def transicionar(c, pessoa_id, sid, para, versao_esperada, chave, motivo=None, t=None, falhar_auditoria=False):
    t = t or agora()
    escopo = "sol.transicionar"
    corpo = {"sid": sid, "para": para, "versao": versao_esperada, "motivo": motivo}
    h, previa = _idem_pre(c, escopo, chave, corpo)
    if previa is not None:
        return previa | {"repetida": True}
    ev = novo_id()
    cmds = [
        # 1º a versão: quem perde a corrida recebe CONFLITO_VERSAO (e não um falso NAO_AUTORIZADO)
        ("INSERT INTO sys_assercao(ok, codigo) SELECT (SELECT count(*) FROM sol_solicitacao WHERE id = ? AND versao = ?) = 1, 'CONFLITO_VERSAO'",
         (sid, versao_esperada)),
        ("""INSERT INTO sys_assercao(ok, codigo) SELECT EXISTS (
              SELECT 1 FROM sol_solicitacao s
                JOIN sol_transicao tr ON tr.tipo_codigo = s.tipo_codigo AND tr.de_codigo = s.estado_codigo AND tr.para_codigo = ?
                JOIN ace_permissao_efetiva p ON p.permissao_codigo = tr.permissao_codigo AND p.pessoa_id = ?
                     AND p.valido_desde <= ? AND (p.valido_ate IS NULL OR p.valido_ate > ?)
                     AND (p.escopo_tipo = 'GLOBAL' OR (p.escopo_tipo = 'SOL_TIPO' AND p.escopo_ref = s.tipo_codigo))
               WHERE s.id = ? AND (tr.permissao_codigo NOT LIKE '%\\_propria' ESCAPE '\\' OR s.solicitante_id = ?)), 'NAO_AUTORIZADO'""",
         (para, pessoa_id, t, t, sid, pessoa_id)),
        (_evento(ev, "SOLICITACAO.TRANSICIONAR" if not falhar_auditoria else "CODIGO.INEXISTENTE", pessoa_id, "sol_solicitacao", sid, chave, t,
                 None, {"para": para})),
        ("""INSERT INTO aud_alteracao (id, evento_id, campo, antes, depois) SELECT ?, ?, 'estado_codigo', estado_codigo, ? FROM sol_solicitacao WHERE id = ?""",
         (novo_id(), ev, para, sid)),
        ("""UPDATE sol_solicitacao SET estado_codigo = ?, motivo_transicao = ?, atualizado_por = ?, atualizado_em = ?, versao = versao + 1,
              concluido_em = CASE WHEN (SELECT terminal FROM sol_estado WHERE tipo_codigo = sol_solicitacao.tipo_codigo AND codigo = ?) = 1 THEN ? ELSE NULL END
            WHERE id = ? AND versao = ?""", (para, motivo, pessoa_id, t, para, t, sid, versao_esperada)),
        ("""INSERT INTO int_job (id, tipo, chave_idempotencia, payload_json, entidade_tipo, entidade_id, estado, disponivel_em, criado_em, atualizado_em)
              SELECT ?, 'EMAIL_TRANSICAO', ?, ?, 'sol_solicitacao', ?, 'PENDENTE', ?, ?, ? FROM sol_estado e JOIN sol_solicitacao s
               ON s.tipo_codigo = e.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.id = ? AND e.terminal = 1""",
         (novo_id(), f"transicao:{sid}:{versao_esperada + 1}", canon({"solicitacao_id": sid, "para": para}), sid, t, t, t, sid)),
        ("""INSERT INTO sys_idempotencia (escopo, chave, hash_requisicao, resposta_json, pessoa_id, criado_em, expira_em)
              SELECT ?, ?, ?, json_object('id', id, 'estado', estado_codigo, 'versao', versao), ?, ?, ? FROM sol_solicitacao WHERE id = ?""",
         (escopo, chave, h, pessoa_id, t, agora(604800), sid)),
    ]
    batch(c, cmds)
    r = c.execute("SELECT resposta_json FROM sys_idempotencia WHERE escopo = ? AND chave = ?", (escopo, chave)).fetchone()
    return json.loads(r[0]) | {"repetida": False}

# ----------------------------- executor de integração -----------------------------
def reservar_jobs(c, executor, maximo=10, lease_s=300, t=None):
    t = t or agora()
    candidatos = c.execute("SELECT id, versao, tentativas FROM int_job WHERE estado = 'PENDENTE' AND disponivel_em <= ? ORDER BY disponivel_em, id LIMIT ?",
                           (t, maximo)).fetchall()
    obtidos = []
    for jid, v, n in candidatos:
        try:
            batch(c, [
                ("INSERT INTO sys_assercao(ok, codigo) SELECT (SELECT count(*) FROM int_job WHERE id = ? AND versao = ? AND estado = 'PENDENTE') = 1, 'CONFLITO_VERSAO'", (jid, v)),
                ("""UPDATE int_job SET estado = 'EM_EXECUCAO', lease_dono = ?, lease_ate = ?, tentativas = tentativas + 1, versao = versao + 1, atualizado_em = ?
                     WHERE id = ? AND versao = ?""", (executor, agora(lease_s), t, jid, v)),
                ("INSERT INTO int_tentativa (id, job_id, numero, executor, iniciado_em) VALUES (?,?,?,?,?)", (novo_id(), jid, n + 1, executor, t)),
            ])
            obtidos.append(jid)
        except ErroBanco as e:
            if e.codigo != "CONFLITO_VERSAO":
                raise
    return obtidos

def concluir_job(c, executor, jid, resultado, executor_pessoa_id, t=None):
    t = t or agora()
    tent = c.execute("SELECT max(numero) FROM int_tentativa WHERE job_id = ?", (jid,)).fetchone()[0]
    chave = f"{jid}:{tent}"
    h, previa = _idem_pre(c, "int.job.concluir", chave, {"jid": jid, "resultado": resultado})
    if previa is not None:
        return previa | {"repetida": True}
    ev = novo_id()
    batch(c, [
        ("INSERT INTO sys_assercao(ok, codigo) SELECT (SELECT count(*) FROM int_job WHERE id = ? AND estado = 'EM_EXECUCAO' AND lease_dono = ?) = 1, 'CONFLITO_VERSAO'", (jid, executor)),
        ("""UPDATE int_job SET estado = 'CONCLUIDO', lease_dono = NULL, lease_ate = NULL, resultado_json = ?, versao = versao + 1, atualizado_em = ? WHERE id = ?""",
         (canon(resultado), t, jid)),
        ("UPDATE int_tentativa SET terminado_em = ?, resultado = 'OK' WHERE job_id = ? AND numero = ?", (t, jid, tent)),
        _evento(ev, "INTEGRACAO.JOB_CONCLUIR", executor_pessoa_id, "int_job", jid, chave, t, "integracao.executar", None, "INTEGRACAO", "EXECUTOR_INTEGRACAO"),
        ("""INSERT INTO sys_idempotencia (escopo, chave, hash_requisicao, resposta_json, pessoa_id, criado_em, expira_em) VALUES ('int.job.concluir', ?, ?, ?, ?, ?, ?)""",
         (chave, h, canon({"job": jid, "estado": "CONCLUIDO"}), executor_pessoa_id, t, agora(604800))),
    ])
    return {"job": jid, "estado": "CONCLUIDO", "repetida": False}

# ----------------------------- selagem da auditoria -----------------------------
def _hash_evento(c, ev_id, anterior):
    e = c.execute("SELECT id, codigo, ator_tipo, ator_pessoa_id, entidade_tipo, entidade_id, resultado, correlacao_id, origem, contexto_json, ocorrido_em, criado_em FROM aud_evento WHERE id = ?", (ev_id,)).fetchone()
    alts = c.execute("SELECT campo, antes, depois, mascarado FROM aud_alteracao WHERE evento_id = ? ORDER BY campo, id", (ev_id,)).fetchall()
    return sha256(anterior + canon({"e": list(e), "a": [list(a) for a in alts]}))

def selar(c, limite=500, t=None):
    t = t or agora()
    ult = c.execute("SELECT seq, hash FROM aud_selo ORDER BY seq DESC LIMIT 1").fetchone()
    seq, anterior = (ult[0], ult[1]) if ult else (0, ZERO)
    pend = [r[0] for r in c.execute("""SELECT e.id FROM aud_evento e LEFT JOIN aud_selo s ON s.evento_id = e.id WHERE s.evento_id IS NULL
                                        ORDER BY e.criado_em, e.id LIMIT ?""", (limite,))]
    cmds = []
    for ev in pend:
        seq += 1; h = _hash_evento(c, ev, anterior)
        cmds.append(("INSERT INTO aud_selo (seq, evento_id, hash_anterior, hash, selado_em) VALUES (?,?,?,?,?)", (seq, ev, anterior, h, t)))
        anterior = h
    if cmds:
        batch(c, cmds)
    return len(cmds)

def verificar_cadeia(c):
    anterior = ZERO; problemas = []
    for seq, ev, ha, h in c.execute("SELECT seq, evento_id, hash_anterior, hash FROM aud_selo ORDER BY seq").fetchall():
        if ha != anterior or _hash_evento(c, ev, anterior) != h:
            problemas.append(seq)
        anterior = h
    return problemas
