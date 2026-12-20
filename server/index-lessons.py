from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[2] / 'books')
import sqlite3,re
os.umask(0o077)
source=sqlite3.connect('file:read.db?mode=ro',uri=True)
dest=sqlite3.connect('lessons.tmp')
dest.execute("create virtual table lessons using fts5(body,title unindexed,page unindexed,section unindexed)")
for f, in source.execute('select distinct file from pages'):
 cover=' '.join(t for t, in source.execute('select txt from pages where file=? and i<=3 order by i',(f,)))
 subj=re.search(r'алгебра|геометрия|физика|математика|информатика|биология|химия|география|история Казахстана|Қазақстан тарихы|всемирная история|дүниежүзі тарихы|основы права|құқық негіздері|русский язык|русская литература|қазақ тілі|қазақ әдебиеті|естествознание|жаратылыстану|english',cover,re.I)
 grade=re.search(r'(?<!\d)([1-9]|1[01])\s*[-– ]?\s*(класс|сынып)',cover,re.I)
 title=(subj[0].capitalize() if subj else 'PDF '+f[:-4])+((' · '+grade[1]+' '+grade[2]) if grade else '')
 for i,t in source.execute('select i,txt from pages where file=? order by i',(f,)):
  t=' '.join(t.replace('­','').split())
  section=re.findall(r'§\s*(\d{1,3})\b',t[:250])
  dest.execute('insert into lessons values(?,?,?,?)',(t,title,i,'§'+section[0] if len(section)==1 else ''))
dest.commit()
dest.close()
os.replace('lessons.tmp','lessons.db')
