import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const base=import.meta.dirname,rows=[];
for(const [rotulo,repo] of [['base',resolve(base,'../auditoria-p3-m11/codigo')],['head',join(base,'codigo')]]){
 for(let n=1;n<=2;n++){
  const r=spawnSync(process.execPath,['--no-warnings','--experimental-vm-modules',join(base,'observar_c13g.mjs'),repo],{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
  writeFileSync(join(base,`clock-${rotulo}-${n}.log`),(r.stdout||'')+'\n'+(r.stderr||''));
  const linha=(r.stdout||'').split(/\r?\n/).find(l=>l.includes('"observador_c13g":true'));
  const row={rotulo,n,status:r.status,medicao:linha?JSON.parse(linha):null,stderr:(r.stderr||'').slice(0,1500)};
  rows.push(row);console.log(JSON.stringify(row));
 }
}
writeFileSync(join(base,'DIAGNOSTICO_C13G.json'),JSON.stringify(rows,null,2));
