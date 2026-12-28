"""Verify byte identity of all playable payloads after packaging."""
from pathlib import Path
from zipfile import ZipFile
import sys,json,re
r=Path(__file__).parent.resolve()
out=Path(sys.argv[1])
stem='SrimpViet-3.3.0'
for end,prefix in [('-Android.apk','assets/'),('-Windows-x64.zip','SrimpViet/resources/app/web/'),('-WebApp.zip','farm/')]:
 with ZipFile(out/(stem+end)) as z:
  assert z.testzip() is None
  assert len(z.namelist())==len(set(z.namelist()))
  files=[f for f in (r/'web').rglob('*') if f.is_file()]
  for f in files:
   assert f.read_bytes()==z.read(prefix+f.relative_to(r/'web').as_posix()),(end,f)
  if 'Windows' in end:
   assert z.read('SrimpViet/SrimpViet.exe')[:2]==b'MZ'
   assert json.loads(z.read('SrimpViet/resources/app/package.json'))['version']=='3.3.0'
  if 'Android' in end:assert z.read('classes.dex')[:3]==b'dex'
  print('OK',end,len(files),'web files')
html=(out/(stem+'.html')).read_bytes()
assert b'<script src=' not in html and b'data:application/wasm' in html
with ZipFile(out/(stem+'-iOS-Xcode.zip')) as z:
 assert z.testzip() is None and z.read('SrimpViet-iOS/Game.html')==html
 assert b'3.3.0' in z.read('SrimpViet-iOS/SrimpViet.xcodeproj/project.pbxproj')
 print('OK iOS HTML and source')
with ZipFile(out/(stem+'-Source.zip')) as z:
 assert z.testzip() is None
 assert not any(re.search(r'(\.jks|\.password|\.key|\.pem|\.p12|\.dat)$',n) for n in z.namelist())
 assert z.read('SrimpViet33/web/reef.js')==(r/'web/reef.js').read_bytes()
 print('OK project sources')
