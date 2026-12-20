"""Build the private search catalogue from reviewed covers and the section index."""
import json,os,re,sqlite3
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[2]/'books')
os.umask(0o077)
subjects={}
for group in [
 'Алгебра|Алгебра және анализ бастамалары|Алгебра и начала анализа|Algebra',
 'Геометрия|Geometry','Информатика|Informatics','Химия|Chemistry','Физика|Physics','Биология|Biology',
 'География|Қазақстан географиясы|География Казахстана','История Казахстана|Қазақстан тарихы',
 'Всемирная история|Дүниежүзі тарихы','Основы права|Құқық негіздері','Естествознание|Жаратылыстану',
 'Графика и проектирование|Графика және жобалау','Основы предпринимательства и бизнеса|Кәсіпкерлік және бизнес негіздері',
 'English|Excel|Excel for Kazakhstan|English Plus|Action for Kazakhstan|Aspect for Kazakhstan|Full Blast']:
 for label in group.split('|'):subjects[label]=group.split('|')[0]
notes={s.split('|')[0]:s.split('|')[1].strip() for s in open('notes')}
languages=dict(s.split() for s in open('lang') if s.strip())
books={}
for filename,size in json.load(open('inventory.json')):
 key=re.split('[.-]',filename)[0]
 label,year,*extra=notes[key].split(' · ')
 subject=subjects.get(label,label)
 grades=re.findall(r'\d+',year.split(' (')[0])
 lang={'eng':'en','rus':'ru'}.get(languages.get(key),'kk')
 suffix={'en':'Grade ','ru':' класс','kk':' сынып'}[lang]
 grade=(suffix+year if lang=='en' else year+suffix) if grades else year
 title=' · '.join([label,grade,*extra])
 books[filename]=dict(subject=subject,grades=grades,lang=lang,title=title)
db=sqlite3.connect('file:sections.db?mode=ro',uri=True)
db.row_factory=sqlite3.Row
rows=[dict(r) for r in db.execute('select rowid,file,heading,first,last from sections order by file,first')]
assert all(r['file'] in books for r in rows)
out=Path('search-catalog.tmp')
out.write_text(json.dumps(dict(books=books,rows=rows),ensure_ascii=False))
os.replace(out,'search-catalog.json')
print(len(books),len(rows),len({r['file'] for r in rows}),[v['title'] for v in books.values() if not v['grades']])
