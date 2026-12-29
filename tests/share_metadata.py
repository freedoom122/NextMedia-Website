from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import struct

ROOT=Path(__file__).resolve().parents[1]
BASE='https://freedoom122.github.io/NextMedia-Website/'
PAGES=['index.html','team.html','about.html','work.html','blog.html','contact.html']
class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta={}
        self.canonical=[]
        self.in_head=False
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=='head': self.in_head=True
        if not self.in_head: return
        if tag=='meta':
            key=attrs.get('property',attrs.get('name'))
            if key:
                assert key not in self.meta, key
                self.meta[key]=attrs.get('content')
        if tag=='link' and attrs.get('rel')=='canonical':
            self.canonical.append(attrs.get('href'))
    def handle_endtag(self,tag):
        if tag=='head': self.in_head=False

def parse(path):
    head=Head()
    head.feed((ROOT/path).read_text(encoding='utf-8'))
    return head

def jpeg_dimensions(data):
    assert data.startswith(b'\xff\xd8')
    i=2
    while i<len(data):
        assert data[i]==255
        marker=data[i+1];i+=2
        n=struct.unpack_from('>H',data,i)[0]
        if marker in (0xc0,0xc1,0xc2,0xc3):
            height,width=struct.unpack_from('>HH',data,i+3)
            return width,height
        i+=n
    raise AssertionError('No JPEG size marker')
titles=set(); descriptions=set()
for page in PAGES:
    head=parse(page)
    m=head.meta
    url=BASE+('' if page=='index.html' else page)
    assert head.canonical==[url]
    assert m['og:url']==url and m['og:type']=='website' and m['og:locale']=='ro_RO'
    assert m['og:site_name']=='NEXT MEDIA'
    assert m['og:title'] and m['og:description'] and m['og:image:alt']
    assert m['description']==m['og:description']==m['twitter:description']
    assert m['twitter:card']=='summary_large_image'
    assert m['twitter:title']==m['og:title']
    assert m['twitter:image']==m['og:image']==m['og:image:secure_url']==BASE+'assets/nextmedia-logo.jpg'
    assert urlparse(m['og:image']).scheme=='https' and m['og:image:type']=='image/jpeg'
    image=ROOT/m['og:image'].removeprefix(BASE)
    assert jpeg_dimensions(image.read_bytes())==(int(m['og:image:width']),int(m['og:image:height']))==(1600,900)
    titles.add(m['og:title']); descriptions.add(m['og:description'])
assert len(titles)==len(descriptions)==len(PAGES)
for page in ['admin.html','article.html','404.html']:
    head=parse(page)
    assert head.meta['robots']=='noindex'
    assert not head.canonical and not any(k.startswith('twitter:') or k in ('og:url','og:image','og:type') for k in head.meta)
print('PASS: six public-page social cards, absolute canonical and image paths, correct JPEG metadata, unique descriptions, internal shells excluded.')
