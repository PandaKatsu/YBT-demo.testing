import json
from pathlib import Path
import os,re,sqlite3
os.chdir(Path(__file__).resolve().parents[2]/'books')
os.umask(0o077)
src=sqlite3.connect('file:read.db?mode=ro',uri=True)
tmp=Path(f'sections-{os.getpid()}.tmp')
db=sqlite3.connect(tmp)
db.execute('CREATE VIRTUAL TABLE sections USING fts5(body, title, heading, file UNINDEXED, first UNINDEXED, last UNINDEXED)')
manual=json.loads(Path('section-map.json').read_text()) if Path('section-map.json').exists() else {}
db.execute('create virtual table pending using fts5(body,file unindexed)')
for f, in src.execute('select distinct file from pages'):
 pages=dict(src.execute('select i,txt from pages where file=? order by i',(f,)))
 cover=' '.join(list(pages.values())[:3])
 subj=re.search(r'алгебра|геометрия|физика|математика|информатика|биология|химия|география|история Казахстана|Қазақстан тарихы|всемирная история|дүниежүзі тарихы|основы права|құқық негіздері|русский язык|русская литература|қазақ тілі|қазақ әдебиеті|естествознание|жаратылыстану|english',cover,re.I)
 grade=re.search(r'(?<!\d)([1-9]|1[01])\s*[-– ]?\s*(класс|сынып)',cover,re.I)
 title=(subj[0].capitalize() if subj else 'PDF '+f[:-4])+((' · '+grade[1]+' '+grade[2]) if grade else '')
 title,known=manual.get(f[:-4],(title,[]))
 covered=set()
 def emit(a,b,h):
  covered.update(range(a,b+1))
  text=' '.join(pages.get(i,'') for i in range(a,b+1))
  db.execute('insert into sections values(?,?,?,?,?,?)',(text.replace('­','').replace('- ',''),title,h,f,a,b))
 for row in known:emit(*row)
 starts={}
 for i,t in pages.items():
  if i<3 or i>len(pages)*.96: continue
  m=re.search(r'(?:[§$]\s*\d{1,3}[.,]?\s*|\b\d{1,2}\.\d{1,2}\.?\s+|(?:ГЛАВА|ТАРАУ|БӨЛІМ)\s*\d+[. ]+)[А-ЯӘІҢҒҮҰҚӨҺ][А-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё ,–-]{9,85}',t[:190])
  if m and not re.search('найдите|решите|есептең|шығар|докажите|укажите|выполните|берілген|табыңдар',m[0],re.I):starts[i]=m[0].strip().replace('$','§')
  if i not in starts:
   m=re.search(r'(?:Тема\s*\d+|Урок\s*\d+|\d+[- ]сабақ|Lesson\s*\d+|UNIT\s*\d+|\d+[.]\d+\s+)[. :–-]*[A-ZА-ЯӘІҢҒҮҰҚӨҺ][A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё ,–-]{9,72}|[А-ЯӘІҢҒҮҰҚӨҺ]{4,}(?: [А-ЯӘІҢҒҮҰҚӨҺ-]{2,}){2,8}',t[:150])
   if m and not re.search('КІТАП|МАЗМҰНЫ|ЗАДАНИЯ|ОГЛАВЛЕНИЕ|ЖАТТЫҒУ|СОДЕРЖАНИЕ|ҚАЙТАЛАУ|СПИСОК|ВОПРОСЫ',m[0]):starts[i]=m[0].strip()
 keys=sorted(starts)
 for a,b in zip(keys,keys[1:]):
  if b-a<=22 and not (f=='778.pdf' and a>=130) and not any(a<=end and b>start for start,end,_ in known):emit(a,b-1,starts[a])
 for i,t in pages.items():
  if i not in covered:db.execute('insert into pending values(?,?)',(t,f))
db.commit()
print(db.execute('select count(*),count(distinct file) from sections').fetchone())
db.close()
os.replace(tmp,'sections.db')
if Path('notes').exists() and Path('lang').exists():
 import runpy
 runpy.run_path(str(Path(__file__).resolve().with_name('index-catalog.py')))
