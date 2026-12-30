#!/usr/bin/env python3
"""Post-freeze hardening regressions; local-only invented identity/IDs."""
import sys,sqlite3,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path(__file__).parent))
import run_sqlite as legacy
rs=[]
def check(name,fn):
 try:fn();rs.append({'test':name,'status':'PASS'})
 except Exception as exc:rs.append({'test':name,'status':'FAIL','error':str(exc)})
def eq(a,b):assert a==b,(a,b)
c=sqlite3.connect(':memory:');c.execute('PRAGMA foreign_keys=ON')
c.executescript((ROOT/'sql/001_baseline.sql').read_text());legacy.seed(c)
c.executescript((ROOT/'sql/005_hardening_post_comparison.sql').read_text())
legacy.insert_req(c,'r1')
c.execute("INSERT INTO person_folder(id,person_id,provider,external_ref,state) VALUES('f1','p1','GOOGLE_DRIVE','fake-folder','ACTIVE')")
c.execute("INSERT INTO program(id,code,name,unit_id) VALUES('prog','PRG','Curso Fictício','IP')")
c.execute("INSERT INTO student_program(id,student_person_id,program_id,status) VALUES('sp1','p1','prog','OPEN')")
c.execute("INSERT INTO document_object(id,owner_person_id,folder_id,provider,external_ref,category,state) VALUES('doc1','p1','f1','GOOGLE_DRIVE','file1','IDENTITY','ACTIVE')")
c.execute("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('link1','doc1','r1','ID')")
check('P01 duplicate same target rejected even with NULL sibling',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('link2','doc1','r1','ID')")))
check('P02 cross-person folder rejected',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO document_object(id,owner_person_id,folder_id,provider,external_ref,category,state) VALUES('dwrong','p2','f1','GOOGLE_DRIVE','file2','IDENTITY','ACTIVE')")))
c.execute("INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('r2','IP','p2','DEGREE','SYN-r2','a2','g2','p03')")
check('P03 cross-person request attachment rejected',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('linkWrong','doc1','r2','ID')")))
check('P04 degree case on HABILITATION denied',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO degree_case(id,request_id,student_program_id,status) VALUES('casebad','r1','sp1','DOCUMENTS')")))
check('P05 habilitation child on DEGREE denied',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO habilitation_request(request_id,program_id) VALUES('r2','prog')")))
c.execute("INSERT INTO request_window(id,unit_id,term_id,request_type,opens_at,closes_at,status) VALUES('wbad','IP','2027-1','EXCLUSION','2000-01-01 00:00:00','2100-01-01 00:00:00','ACTIVE')")
check('P06 mismatch window kind rejected',lambda:legacy.fail_integrity(lambda:c.execute("INSERT INTO academic_request(id,unit_id,person_id,term_id,window_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('r3','IP','p1','2027-1','wbad','HABILITATION','SYN-r3','a1','g1','p06')")))
c.execute("INSERT INTO request_window(id,unit_id,term_id,request_type,opens_at,closes_at,status) VALUES('wgood','IP','2027-1','HABILITATION','2000-01-01 00:00:00','2100-01-01 00:00:00','ACTIVE')")
def insert_with_window():
 c.execute("INSERT INTO academic_request(id,unit_id,person_id,term_id,window_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('wreq','IP','p1','2027-1','wgood','HABILITATION','SYN-wreq','a1','g1','p07')")
 eq(c.execute("SELECT window_id FROM academic_request WHERE id='wreq'").fetchone()[0],'wgood')
check('P07 aligned window permits insertion',insert_with_window)
check('P08 cannot update history',lambda:legacy.fail_integrity(lambda:c.execute("UPDATE request_history SET to_status='TAMPER' WHERE request_id='r1'")))
check('P09 cannot delete history',lambda:legacy.fail_integrity(lambda:c.execute("DELETE FROM request_history WHERE request_id='r1'")))
check('P10 FK health after all negative tests',lambda:eq(c.execute('PRAGMA foreign_key_check').fetchall(),[]))
for r in rs:print(r['status'],r['test'],r.get('error',''))
result={'passed':sum(x['status']=='PASS' for x in rs),'failed':sum(x['status']=='FAIL' for x in rs),'cases':rs,'scope':'post-freeze SQLite-only hardening'}
(ROOT/'evidencias/sqlite-hardening-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:result[k] for k in ['passed','failed']}))
sys.exit(1 if result['failed'] else 0)
