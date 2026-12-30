#!/usr/bin/env python3
"""Fictitious local-only regression, SQLite; does not claim D1 validation."""
from pathlib import Path
import tempfile, sqlite3, json, hashlib, datetime, os, threading, time
ROOT=Path(__file__).resolve().parents[1]
SQL=ROOT/'sql'
results=[]
def check(name, fn):
 try:
  fn();results.append({'test':name,'status':'PASS'})
 except Exception as e:
  results.append({'test':name,'status':'FAIL','error':str(e)})

def conn(path):
 c=sqlite3.connect(path,timeout=2,isolation_level=None,check_same_thread=False)
 c.execute('PRAGMA foreign_keys=ON');c.execute('PRAGMA busy_timeout=2000');return c

def fail_integrity(fn):
 try: fn()
 except sqlite3.IntegrityError: return
 raise AssertionError('expected integrity error')

def seed(c):
 c.execute("INSERT INTO org_unit(id,code,name) VALUES('IP','IP','Instituto Fictício')")
 c.executemany("INSERT INTO person(id,display_name) VALUES(?,?)", [('p1','Aluna Fictícia'),('p2','Servidor Fictício')])
 c.execute("INSERT INTO auth_account(id,issuer,subject,person_id) VALUES('a1','https://issuer.example.invalid','sub001','p1')")
 c.execute("INSERT INTO auth_account(id,issuer,subject,person_id) VALUES('a2','https://issuer.example.invalid','sub002','p2')")
 c.executemany("INSERT INTO auth_grant(id,account_id,unit_id,capability) VALUES(?,?,?,?)", [('g1','a1','IP','request.submit'),('g2','a2','IP','request.manage')])
 c.execute("INSERT INTO academic_term(id,year,semester) VALUES('2027-1',2027,1)")
 c.execute("INSERT INTO discipline(id,code,title) VALUES('d1','X0001','Disciplina sintética')")

def insert_req(c,req='r1',grant='g1',actor='a1',corr='corr-1',kind='HABILITATION',person='p1',protocol=None):
 c.execute('''INSERT INTO academic_request(id,unit_id,person_id,term_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id)
 VALUES(?,?,?,?,?,?,?,?,?)''', (req,'IP',person,'2027-1',kind,protocol or 'SYN-'+req,actor,grant,corr))

def all_tests():
 tmp=tempfile.TemporaryDirectory(prefix='gradip_sqlite_'); db=Path(tmp.name)/'lab.sqlite3'
 c=conn(db);c.executescript((SQL/'001_baseline.sql').read_text());seed(c)
 check('01 baseline DDL 37 tabelas',lambda: assert_eq(c.execute("SELECT count(*) FROM sqlite_master WHERE type='table'").fetchone()[0],37))
 check('02 FK pessoa inexistente',lambda: fail_integrity(lambda: c.execute("INSERT INTO person_identifier VALUES('x','NOT_EXISTS','USP_NUMBER','0000001',1)")))
 c.execute("INSERT INTO person_identifier VALUES('pid1','p1','USP_NUMBER','0000001',1)")
 check('03 UNIQUE número USP',lambda: fail_integrity(lambda: c.execute("INSERT INTO person_identifier VALUES('pid2','p2','USP_NUMBER','0000001',1)")))
 check('04 CHECK semestre',lambda: fail_integrity(lambda: c.execute("INSERT INTO academic_term(id,year,semester) VALUES('bad',2027,3)")))
 check('05 bloqueio de inserção sem grant',lambda: fail_integrity(lambda: insert_req(c,'rBad','g1','a2')))
 insert_req(c)
 check('06 gravação gera auditoria + histórico',lambda: assert_eq(c.execute("SELECT (SELECT count(*) FROM security_audit_event),(SELECT count(*) FROM request_history)").fetchone(),(1,1)))
 check('07 controle de versão obrigatório',lambda: fail_integrity(lambda: c.execute("UPDATE academic_request SET status='COMPLETED',last_grant_id='g2',last_actor_account_id='a2' WHERE id='r1'")))
 check('08 update indevido por outro grant',lambda: fail_integrity(lambda: c.execute("UPDATE academic_request SET version=2,status='COMPLETED',completed_at=CURRENT_TIMESTAMP,last_grant_id='g1',last_actor_account_id='a1' WHERE id='r1'")))
 c.execute("UPDATE academic_request SET version=2,status='COMPLETED',completed_at=CURRENT_TIMESTAMP,last_grant_id='g2',last_actor_account_id='a2',last_correlation_id='corr-2' WHERE id='r1' AND version=1")
 check('09 update autorizado audita status antes/depois',lambda: assert_eq(json.loads(c.execute("SELECT before_json FROM security_audit_event WHERE operation='UPDATE'").fetchone()[0])['status'],'PENDING'))
 check('10 update stale version não grava',lambda: assert_eq(c.execute("UPDATE academic_request SET version=2,status='COMPLETED',last_grant_id='g2',last_actor_account_id='a2' WHERE id='r1' AND version=1").rowcount,0))
 c.execute("UPDATE auth_grant SET revoked_at=CURRENT_TIMESTAMP WHERE id='g2'")
 check('11 revogação TOCTOU no instante do UPDATE',lambda: fail_integrity(lambda: c.execute("UPDATE academic_request SET version=3,status='REOPENED',last_grant_id='g2',last_actor_account_id='a2' WHERE id='r1' AND version=2")))
 check('12 auditoria sem evento em rejeição',lambda: assert_eq(c.execute("SELECT count(*) FROM security_audit_event").fetchone()[0],2))
 check('13 auditoria append-only update',lambda: fail_integrity(lambda: c.execute("UPDATE security_audit_event SET reason='tamper' WHERE id=1")))
 check('14 auditoria append-only delete',lambda: fail_integrity(lambda: c.execute("DELETE FROM security_audit_event WHERE id=1")))
 check('15 pedido não é apagado',lambda: fail_integrity(lambda: c.execute("DELETE FROM academic_request WHERE id='r1'")))
 check('16 rollback com trigger de auditoria falhando',lambda: test_atomicity(c))
 c.execute("INSERT INTO idempotency_record(id,account_id,operation,idempotency_key,payload_sha256,status) VALUES('i1','a1','create','key1','HASH1','RESERVED')")
 check('17 idempotência UNIQUE',lambda: fail_integrity(lambda: c.execute("INSERT INTO idempotency_record(id,account_id,operation,idempotency_key,payload_sha256,status) VALUES('i2','a1','create','key1','HASH2','RESERVED')")))
 check('18 payload diferente detectável',lambda: assert_eq(c.execute("SELECT payload_sha256 FROM idempotency_record WHERE account_id='a1' AND operation='create' AND idempotency_key='key1'").fetchone()[0],'HASH1'))
 c.execute("INSERT INTO person_folder(id,person_id,provider,external_ref,state) VALUES('f1','p1','GOOGLE_DRIVE','fake-folder','ACTIVE')")
 c.execute("INSERT INTO document_object(id,owner_person_id,folder_id,provider,external_ref,category,state) VALUES('doc1','p1','f1','GOOGLE_DRIVE','fake-file-1','IDENTITY','ACTIVE')")
 c.execute("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('dr1','doc1','r1','IDENTITY')")
 check('19 pasta preservada e vinculada',lambda: assert_eq(c.execute('SELECT count(*) FROM person_folder').fetchone()[0],1))
 c.execute("INSERT INTO integration_job(id,kind,document_id,state,external_idempotency_key) VALUES('j1','COPY','doc1','PENDING','ext-1')")
 check('20 fila com idempotência externa UNIQUE',lambda: fail_integrity(lambda: c.execute("INSERT INTO integration_job(id,kind,document_id,state,external_idempotency_key) VALUES('j2','COPY','doc1','PENDING','ext-1')")))
 check('21 leasing concorrente condicional',lambda: test_lease(c))
 c.execute("INSERT INTO grade_cycle(id,term_id,unit_id,state) VALUES('cy1','2027-1','IP','DRAFT')")
 c.execute("INSERT INTO grade_submission(id,cycle_id,department_id,state) VALUES('sub1','cy1','IP','DRAFT')")
 c.execute("INSERT INTO grade_offer(id,submission_id,discipline_id,kind,weekday,start_minute,end_minute) VALUES('o1','sub1','d1','THEORY',1,480,540)")
 check('22 CHECK grade início < fim',lambda: fail_integrity(lambda:c.execute("INSERT INTO grade_offer(id,submission_id,discipline_id,kind,weekday,start_minute,end_minute) VALUES('o2','sub1','d1','THEORY',1,600,540)")))
 c.executescript((SQL/'002_schema_evolution.sql').read_text())
 check('23 schema expand dados preservados',lambda: assert_eq(c.execute("SELECT display_label FROM academic_term WHERE id='2027-1'").fetchone()[0],'2027/1'))
 check('24 FK existente após migration',lambda: assert_eq(c.execute("PRAGMA foreign_key_check").fetchall(),[]))
 c.executescript((SQL/'003_extension_spacestudy.sql').read_text())
 c.execute("INSERT INTO auth_grant(id,account_id,unit_id,capability) VALUES('g3','a1','IP','study.reserve')")
 c.execute("INSERT INTO study_space(id,unit_id,label,seats) VALUES('s1','IP','Sala experimental',4)")
 c.execute("INSERT INTO study_reservation(id,space_id,requester_person_id,starts_at,ends_at,state,actor_account_id,grant_id,correlation_id) VALUES('b1','s1','p1','2027-05-01T10:00:00Z','2027-05-01T11:00:00Z','BOOKED','a1','g3','corr-b1')")
 check('25 extensão sem alteração das tabelas base',lambda: assert_eq(c.execute("SELECT count(*) FROM academic_request").fetchone()[0],1))
 check('26 bloqueia sobreposição de reservas',lambda: fail_integrity(lambda: c.execute("INSERT INTO study_reservation(id,space_id,requester_person_id,starts_at,ends_at,state,actor_account_id,grant_id,correlation_id) VALUES('b2','s1','p1','2027-05-01T10:30:00Z','2027-05-01T11:30:00Z','BOOKED','a1','g3','corr-b2')")))
 check('27 auditoria módulo novo',lambda: assert_eq(c.execute("SELECT count(*) FROM security_audit_event WHERE entity_type='study_reservation'").fetchone()[0],1))
 check('28 extensão FK e CHECK',lambda: assert_eq(c.execute("PRAGMA foreign_key_check").fetchall(),[]))
 check('29 índices presentes',lambda: assert_true(c.execute("SELECT count(*) FROM sqlite_master WHERE type='index'").fetchone()[0]>10))
 check('30 plano EXPLAIN sem varredura requests',lambda: assert_true(any('request_unit_status' in str(x) for x in c.execute("EXPLAIN QUERY PLAN SELECT * FROM academic_request WHERE unit_id='IP' AND status='PENDING'").fetchall())))
 check('31 transação explícita reverte job em falha',lambda: test_rollback(c))
 check('32 disputa por mesma versão entre conexões',lambda: test_concurrency(db,c))
 check('33 migração detecta mesmo source key',lambda: test_lineage(c))
 c.execute("INSERT INTO person_email(id,person_id,email,kind,valid_from) VALUES('e1','p1','fake@example.invalid','CONTACT','2026-11-14')")
 c.executescript((SQL/'004_rebuild_schema.sql').read_text())
 check('34 rebuild tabela-folha preserva dados',lambda: assert_eq(c.execute("SELECT is_primary FROM person_email WHERE id='e1'").fetchone()[0],0))
 check('35 integridade FK após rebuild',lambda: assert_eq(c.execute('PRAGMA foreign_key_check').fetchall(),[]))
 check('36 linhagem não afetada',lambda: assert_eq(c.execute("SELECT count(*) FROM migration_lineage WHERE batch_id='m1'").fetchone()[0],1))
 info={'sqlite_version':sqlite3.sqlite_version,'python_version':__import__('sys').version.split()[0], 'baseline_sha256':hashlib.sha256((SQL/'001_baseline.sql').read_bytes()).hexdigest(),'tests':results,'summary':{'passed':sum(r['status']=='PASS' for r in results),'failed':sum(r['status']=='FAIL' for r in results)},'runtime':'SQLite local python sqlite3; NÃO D1 local/remoto','synthetic':True}
 evidence=ROOT/'evidencias'/'sqlite-results.json';evidence.write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(info['summary']));
 for r in results:
  if r['status']=='FAIL': print('FAIL',r)
 tmp.cleanup();return info

def assert_eq(actual,expected):
 if actual!=expected: raise AssertionError(f'{actual!r} != {expected!r}')
def assert_true(a):
 if not a: raise AssertionError('false')
def test_atomicity(c):
 c.execute("INSERT INTO auth_grant(id,account_id,unit_id,capability) VALUES('gt','a2','IP','request.manage')")
 c.execute('''CREATE TRIGGER synthetic_audit_failure BEFORE INSERT ON security_audit_event
 WHEN NEW.correlation_id='corr-fail' BEGIN SELECT RAISE(ABORT,'AUDIT_FAIL'); END''')
 fail_integrity(lambda: c.execute("UPDATE academic_request SET version=3,status='REOPENED',last_grant_id='gt',last_actor_account_id='a2',last_correlation_id='corr-fail' WHERE id='r1' AND version=2"))
 assert_eq(c.execute("SELECT version,status FROM academic_request WHERE id='r1'").fetchone(),(2,'COMPLETED'))
 c.execute('DROP TRIGGER synthetic_audit_failure')
def test_lease(c):
 a=c.execute("UPDATE integration_job SET state='LEASED',lease_token='token1',lease_until='2027-01-01' WHERE id='j1' AND state='PENDING'").rowcount
 b=c.execute("UPDATE integration_job SET state='LEASED',lease_token='token2' WHERE id='j1' AND state='PENDING'").rowcount
 assert_eq((a,b),(1,0))
def test_rollback(c):
 c.execute('BEGIN IMMEDIATE')
 try:
  c.execute("UPDATE integration_job SET state='DONE' WHERE id='j1'")
  fail_integrity(lambda: c.execute("INSERT INTO integration_job(id,kind,document_id,state,external_idempotency_key) VALUES('j3','COPY','doc1','PENDING','ext-1')"))
  c.execute('ROLLBACK')
 except: c.execute('ROLLBACK');raise
 assert_eq(c.execute("SELECT state FROM integration_job WHERE id='j1'").fetchone()[0],'LEASED')
def test_concurrency(db,c):
 c.execute("INSERT INTO auth_grant(id,account_id,unit_id,capability) VALUES('gc','a2','IP','request.manage')")
 a=conn(db);b=conn(db);out=[]
 try:
  for c2 in (a,b): c2.execute('PRAGMA busy_timeout=2000')
  def op(x):
   try:
    n=x.execute("UPDATE academic_request SET version=version+1,status='REOPENED',last_grant_id='gc',last_actor_account_id='a2',last_correlation_id='race' WHERE id='r1' AND version=2").rowcount
    out.append(n)
   except Exception as e: out.append(type(e).__name__)
  ts=[threading.Thread(target=op,args=(x,)) for x in (a,b)]
  for t in ts:t.start()
  for t in ts:t.join()
  assert_eq(sorted(out),[0,1])
 finally:a.close();b.close()
def test_lineage(c):
 c.execute("INSERT INTO migration_batch(id,source_key,source_snapshot_sha256,state) VALUES('m1','FICTITIOUS_SOURCE','ABC','STAGED')")
 c.execute("INSERT INTO migration_lineage(batch_id,source_tab,source_row_key,source_row_digest,outcome) VALUES('m1','Tab','row:1','HASH','READY')")
 fail_integrity(lambda:c.execute("INSERT INTO migration_lineage(batch_id,source_tab,source_row_key,source_row_digest,outcome) VALUES('m1','Tab','row:1','HASH2','CONFLICT')"))
if __name__=='__main__':
 info=all_tests()
 raise SystemExit(0 if info['summary']['failed']==0 else 1)
