"""Build a real photographic reference library. No generated/eyepiece imagery."""
import concurrent.futures, hashlib, json, pathlib, re, struct, subprocess, time, urllib.parse, urllib.request

ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/reference'
NASA={'Sun':'PIA03149','Moon':'PIA00405','Mercury':'PIA15162','Venus':'PIA00271','Mars':'PIA00407','Jupiter':'PIA22946','Saturn':'PIA21046','Uranus':'PIA18182','Neptune':'PIA01492'}
catalogue=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {catalogue} from './prototype/catalogue.js';process.stdout.write(JSON.stringify(catalogue));"],cwd=ROOT,text=True))
OUT.mkdir(parents=True,exist_ok=True)
try:previous=json.loads((ROOT/'docs/reference-photos.json').read_text())
except (FileNotFoundError,ValueError):previous={}
def cached(obj):
    item=previous.get('photos',{}).get(obj['id']);path=ROOT/('assets/reference/'+obj['id']+'.jpg')
    if not item or not path.is_file():return None
    if obj['id']=='ISS' and previous.get('libraryRevision')!=4:return None
    if obj['id'] in ('Sun','Saturn') and previous.get('libraryRevision',0)<2:return None
    if hashlib.sha256(path.read_bytes()).hexdigest()!=item.get('sha256'):return None
    item=dict(item)
    if obj['id']=='Sun':item['credit']='NASA / SDO / GSFC'
    if obj['id']=='ISS':item['credit']='NASA'
    return obj['id'],item
def fetch(url):
    for attempt in range(4):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'BarkerAfterDark/1.0 (educational astronomical reference library)'})
            with urllib.request.urlopen(req,timeout=40) as response:
                data=response.read(4*1024*1024+1)
                if len(data)>4*1024*1024: raise ValueError('Response exceeds 4 MB')
                return data
        except Exception:
            if attempt==3: raise
            time.sleep(2**attempt)
def dimensions(data):
    if not data.startswith(b'\xff\xd8') or len(data)<1000: raise ValueError('Not a photographic JPEG')
    p=2
    while p<len(data):
        if data[p]!=255: p+=1;continue
        while p<len(data) and data[p]==255:p+=1
        marker=data[p];p+=1
        if marker in (1,216,217) or 208<=marker<=215:continue
        length=int.from_bytes(data[p:p+2],'big')
        if marker in (192,193,194,195,197,198,199,201,202,203,205,206,207):
            height,width=struct.unpack('>HH',data[p+3:p+7]);return width,height
        if length<2:break
        p+=length
    raise ValueError('JPEG dimensions missing')
def write(obj,data,**metadata):
    width,height=dimensions(data)
    if min(width,height)<96 or max(width,height)>4096:raise ValueError('Unexpected photo dimensions')
    key=obj['id'];assert re.fullmatch(r'[A-Za-z0-9_-]+',key)
    path='assets/reference/'+key+'.jpg';(ROOT/path).write_bytes(data)
    return key,dict(path=path,width=width,height=height,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),**metadata)
def planet(obj):
    key=obj['id'];nasa=NASA.get(key,'')
    saved=cached(obj)
    if saved:return saved
    if key=='ISS':
        for url in ['https://www.nasa.gov/wp-content/uploads/2023/03/iss056e201248.jpg?w=640','https://images-assets.nasa.gov/image/iss056e201248/iss056e201248~small.jpg','https://commons.wikimedia.org/wiki/Special:FilePath/ISS-56_International_Space_Station_fly-around_(01).jpg?width=640']:
            try:return write(obj,fetch(url),kind='spacecraft-photo',source=url,credit='NASA',creditUrl='https://www.nasa.gov/international-space-station/',title='International Space Station photographed from Soyuz, Expedition 56',nasaId='iss056e201248')
            except Exception as error:print('ISS source unavailable:',str(error),flush=True)
    queries=[{'nasa_id':nasa,'media_type':'image'}]
    if key=='Sun':queries=[{'q':'Sun full disk SDO','media_type':'image','page_size':100}]
    if key=='ISS':queries=[{'nasa_id':image,'media_type':'image'} for image in ['iss056e201248','s132e012208']]
    if key=='Venus':queries=[{'q':'Venus Mariner 10','media_type':'image','page_size':100}]
    rejected=[]
    for query in queries:
        items=json.loads(fetch('https://images-api.nasa.gov/search?'+urllib.parse.urlencode(query)))['collection']['items']
        items.sort(key=lambda item:('venus' in item.get('data',[{}])[0].get('title','').lower(), 'mariner' in item.get('data',[{}])[0].get('title','').lower()),reverse=True)
        for found in items:
            info=found.get('data',[{}])[0];title=info.get('title','');description=info.get('description','');text=title+' '+description
            if key=='ISS':
                if not re.match(r'^(?:the )?international space station',title,re.I) or re.search(r'crew|astronaut|experiment|module|spacewalk|mockup|training|model',title,re.I):continue
            elif key.lower() not in text.lower() and not(key=='Sun' and 'solar' in text.lower()):continue
            if re.search(r'artist.s (?:concept|impression|illustration)|computer.simulated|computer.generated|illustration of|rendering of',text,re.I):
                rejected.append(title);continue
            nasa=info.get('nasa_id','')
            if not nasa:continue
            url=f'https://images-assets.nasa.gov/image/{urllib.parse.quote(nasa)}/{urllib.parse.quote(nasa)}~small.jpg'
            print(json.dumps({'object':key,'nasa_id':nasa,'title':title}),flush=True)
            try:return write(obj,fetch(url),kind='spacecraft-photo',source=url,credit='NASA' if key=='ISS' else 'NASA / SDO / GSFC' if key=='Sun' else 'NASA / JPL-Caltech',creditUrl='https://images.nasa.gov/details/'+urllib.parse.quote(nasa),title=title,nasaId=nasa)
            except Exception as error:rejected.append(title+': '+str(error))
    raise ValueError('No photographic source for '+key+': '+str(rejected))

def survey(obj):
    saved=cached(obj)
    if saved:return saved
    key=obj['id'];size=obj.get('sizeArcmin',0)
    fov=min(14,max(.08 if obj['type']=='Double star' else .18,(size or (6 if obj['type']=='Double star' else 12))/60*1.6))
    if key=='NGC869':fov=1.6
    params={'hips':'CDS/P/DSS2/color','width':384,'height':384,'fov':round(fov,5),'projection':'TAN','coordsys':'icrs','ra':round(obj['ra']*15,7),'dec':obj['dec'],'format':'jpg'}
    failure=None
    for host in ['alasky.cds.unistra.fr','alaskybis.cds.unistra.fr']:
        url='https://'+host+'/hips-image-services/hips2fits?'+urllib.parse.urlencode(params)
        try:
            return write(obj,fetch(url),kind='survey-photo',source=url,credit='DSS2 / STScI-AURA / CDS',creditUrl='https://archive.stsci.edu/dss/acknowledging.html',title=obj['name']+' photographic sky-survey reference',raDeg=params['ra'],decDeg=params['dec'],fieldDegrees=params['fov'])
        except Exception as error:failure=error
    raise RuntimeError(key+': '+str(failure))
photos={}
for obj in catalogue:
    if obj.get('body'):
        key,photo=planet(obj);photos[key]=photo
key,photo=planet({'id':'ISS','name':'International Space Station'});photos[key]=photo
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    futures={pool.submit(survey,obj):obj['id'] for obj in catalogue if not obj.get('body')}
    for future in concurrent.futures.as_completed(futures):
        key,photo=future.result();photos[key]=photo;print(f'{len(photos)}/{len(catalogue)} {key} {photo["bytes"]} bytes',flush=True)
assert set(photos)==({o['id'] for o in catalogue}|{'ISS'})
ordered={key:photos[key] for key in sorted(photos)}
(ROOT/'prototype/object-photos-data.js').write_text('// Real reference photographs; provenance: ../docs/reference-photos.json\nexport const objectPhotos='+json.dumps(ordered,ensure_ascii=False,separators=(',',':'))+';\n')
(ROOT/'docs/reference-photos.json').write_text(json.dumps({'format':'barker-reference-photos','libraryRevision':4,'count':len(ordered),'totalBytes':sum(p['bytes'] for p in ordered.values()),'photos':ordered},ensure_ascii=False,indent=2)+'\n')
print('Complete:',len(ordered),'photos;',sum(p['bytes'] for p in ordered.values()),'bytes',flush=True)
