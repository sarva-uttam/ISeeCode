"""Check authoring structure and execute teacher examples, never app code."""
import collections, csv, hashlib, io, json, pathlib, shutil, subprocess, sys, tempfile
ROOT=pathlib.Path(__file__).parent
OUT=ROOT/'package'
BASE='kid-mode/catalogue/course-v1'
source=json.loads((OUT/BASE/'authoring-source.json').read_text())
seen=set();checks=[];failures=[]
def unique(s):
 if s in seen:failures.append('Duplicate ID: '+s)
 seen.add(s)
for ch in source['chapters']:
 unique(ch['id'])
 for m in ch['opening']+ch['closing']:unique(m['id'])
 assert len(ch['microLessons'])==5
 for ml in ch['microLessons']:
  unique(ml['id']);assert len(ml['subsections'])==3
  for s in ml['subsections']:unique(s['id'])
  for m in ml['messages']:unique(m['id']);assert m['audioStatus']=='pending'
  for w in ml['wordCards']:unique(w['id'])
  unique(ml['resultEcho']['recordingId'])
  for m in ml['recoveryMessages']:unique(m['id'])
  ex=ml['example'];code=ex['code'];lang=ch['languageId']
  result=dict(id=ex['id'],language=lang,sourceSha256=hashlib.sha256(code.encode()).hexdigest(),stdin=ex['stdin'],expectedStdout=ex['expectedStdout'])
  if lang=='csharp':result.update(status='not-executed',reason='No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.')
  elif ch['id']=='JS.C12':result.update(status='not-executed',reason='External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.')
  else:
   with tempfile.TemporaryDirectory() as tmp:
    tmp=pathlib.Path(tmp)
    if lang=='python':cmd=[sys.executable,'-c',code]
    elif lang=='javascript':cmd=['node','-e',code]
    else:
     f=tmp/'example.cpp';f.write_text(code);exe=tmp/'example'
     c=subprocess.run(['g++','-std=c++17','-Wall','-Wextra',str(f),'-o',str(exe)],capture_output=True,text=True,timeout=20)
     if c.returncode:
      failures.append(ex['id']+' compile: '+c.stderr);result.update(status='failed',stderr=c.stderr);checks.append(result);continue
     cmd=[str(exe)]
    r=subprocess.run(cmd,input=ex['stdin'],capture_output=True,text=True,timeout=5)
    ok=r.returncode==0 and r.stdout==ex['expectedStdout']
    result.update(status='passed' if ok else 'failed',actualStdout=r.stdout,stderr=r.stderr,exitCode=r.returncode)
    if not ok:failures.append(ex['id']+': '+repr(r.stdout)+' expected '+repr(ex['expectedStdout'])+' '+r.stderr)
  checks.append(result)
  ex['verification']=result['status']+': '+('Native teacher verification; this is not app/browser evidence. Actual stdout '+repr(result['actualStdout']) if result['status']=='passed' else result.get('reason','See verification report.'))
  if ml['brokenPractice']:
   br=ml['brokenPractice'];bc=br['code'];breport=dict(id=br['id'],language=lang,sourceSha256=hashlib.sha256(bc.encode()).hexdigest(),expectedFailure=True)
   if lang=='csharp':breport.update(status='not-executed',reason='No .NET SDK; compile-error fixture remains unverified.')
   else:
    with tempfile.TemporaryDirectory() as td:
     if lang=='cpp':
      f=pathlib.Path(td)/'broken.cpp';f.write_text(bc);cmd=['g++','-std=c++17','-fsyntax-only',str(f)]
     elif lang=='python':cmd=[sys.executable,'-c',bc]
     else:cmd=['node','-e',bc]
     brresult=subprocess.run(cmd,capture_output=True,text=True,timeout=10)
     breport.update(status='passed' if brresult.returncode!=0 else 'failed',actualStdout=brresult.stdout,stderr=brresult.stderr,exitCode=brresult.returncode)
     if brresult.returncode==0:failures.append(br['id']+' unexpectedly succeeded')
   checks.append(breport)

report=dict(baseline=source['baseline'],scope='Teacher sample execution and content structural checks. No browser integration or family evidence.',tools={},counts=dict(collections.Counter(x['status'] for x in checks)),examples=checks,failures=failures)
for exe,flags in [('python',['--version']),('node',['--version']),('g++',['--version'])]:
 r=subprocess.run([exe]+flags,capture_output=True,text=True);report['tools'][exe]=(r.stdout or r.stderr).splitlines()[0]
(OUT/BASE/'VERIFICATION.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
# Persist verified annotations and regenerate documents from the same structured source.
sys.path.insert(0,str(ROOT));from build_catalogue import render, CHAPTERS, EXTRAS
for ch in source['chapters']:
 slug=next(c[0] for c in CHAPTERS+EXTRAS[ch['languageId']] if c[1]==ch['title'])
 path=OUT/BASE/ch['languageId']/(ch['id'].split('.')[1]+'-'+slug)
 path.with_suffix('.json').write_text(json.dumps(ch,ensure_ascii=False,indent=2)+'\n')
 path.with_suffix('.md').write_text(render(ch))
(OUT/BASE/'authoring-source.json').write_text(json.dumps(source,ensure_ascii=False,indent=2)+'\n')
# Recording rows must be an exact one-to-one match to dialogue and word-card recordings.
for lang in ['python','javascript','csharp','cpp']:
 expected={}
 for ch in source['chapters']:
  if ch['languageId']!=lang:continue
  for m in ch['opening']+ch['closing']:expected[m['recordingId']]=(m['speaker'],m['caption'])
  for ml in ch['microLessons']:
   for m in ml['messages']:expected[m['recordingId']]=(m['speaker'],m['caption'])
   e=ml['resultEcho'];expected[e['recordingId']]=(e['speaker'],e['caption'])
   for m in ml['recoveryMessages']:expected[m['recordingId']]=(m['speaker'],m['caption'])
   for w in ml['wordCards']:expected[w['recordingId']]=('Bwoo',w['term']+'. '+w['definition'])
 rows=list(csv.DictReader((OUT/BASE/lang/'RECORDINGS.csv').open()))
 actual={r['recording_id']:(r['speaker'],r['caption']) for r in rows}
 if len(actual)!=len(rows) or actual!=expected:failures.append('Recording inventory drift: '+lang)
print(json.dumps(dict(chapters=len(source['chapters']),microLessons=sum(len(c['microLessons']) for c in source['chapters']),uniqueIds=len(seen),counts=report['counts'],failures=failures),indent=2))
sys.exit(bool(failures))
