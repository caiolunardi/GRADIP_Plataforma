# Refaz o check documental P5 (G07). Requer clones locais em repos/context e repos/gradip com os SHAs auditados.
import re,os,glob,subprocess,json
res={}
def files(repo,sha,paths):
    out={}
    for p in paths:
        out[p]=subprocess.run(['git','-C',repo,'show',f'{sha}:{p}'],capture_output=True,text=True).stdout
    return out
def names(repo,base,head):
    return subprocess.run(['git','-C',repo,'diff','--name-only',f'{base}...{head}'],capture_output=True,text=True).stdout.split()
ctx=names('repos/context','1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c','f47a6c372808fb2e41d14458f6cb364b7a699a9e')
grd=names('repos/gradip','c337c65addbc0295c8cc09d0a6617023f114c6c7','d7c3b130698ce6349de1aa737918c4ea36dc6241')
for repo,sha,lst in [('repos/context','f47a6c372808fb2e41d14458f6cb364b7a699a9e',ctx),('repos/gradip','d7c3b130698ce6349de1aa737918c4ea36dc6241',grd)]:
    tree=set(subprocess.run(['git','-C',repo,'ls-tree','-r','--name-only',sha],capture_output=True,text=True).stdout.split('\n'))
    for p,t in files(repo,sha,lst).items():
        lines=t.split('\n')
        fences=[i+1 for i,l in enumerate(lines) if re.match(r'^\s*(```|~~~)',l)]
        mal=[(i+1,m.group(0)) for i,l in enumerate(lines) for m in re.finditer(r'(?<!`)``(?!`)[^`\s][^`]*?`(?!`)',l)]
        # odd single backtick count per line (outside fences)
        infence=False; odd=[]
        for i,l in enumerate(lines):
            if re.match(r'^\s*(```|~~~)',l): infence=not infence; continue
            if infence: continue
            s=re.sub(r'```','',l)
            if s.count('`')%2: odd.append(i+1)
        links=re.findall(r'\]\(([^)]+)\)',t)
        rel=[l for l in links if not l.startswith(('http','#','mailto'))]
        broken=[]
        for l in rel:
            target=os.path.normpath(os.path.join(os.path.dirname(p),l.split('#')[0]))
            if target not in tree and not any(x.startswith(target+'/') for x in tree): broken.append(l)
        branch=[l for l in links if re.search(r'github\.com/.+/(blob|tree)/(?![0-9a-f]{7,40}/)',l)]
        trail=[i+1 for i,l in enumerate(lines) if l.rstrip()!=l]
        res[f'{repo.split("/")[1]}:{p}']=dict(linhas=len(lines),cercas=len(fences),crasesMalformadas=mal,linhasCraseImpar=odd,linksRel=len(rel),relQuebrados=broken,linksBranch=len(branch),espacoFinal=trail,primeiraLinhaVazia=lines[0]=='' )
print(json.dumps(res,ensure_ascii=False,indent=0))
