"""Refresh the pinned regional inputs. Build and validation work offline."""
import concurrent.futures, json, os, urllib.request
from pathlib import Path
import numpy as np
import shapefile
import shapely as g
from PIL import Image

out=Path(__file__).resolve().parent
cache=Path(os.getenv('TEMP','/tmp'))/'sf-geo'
cache.mkdir(exist_ok=True)
extent=(-6,41,11,55)
frame=g.box(*extent)

def fetch(url):
    dest=cache/url.split('/')[-1]
    if not dest.exists():
        urllib.request.urlretrieve(url,dest)
    return dest

def grid(key):
    base='https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/'
    a=np.asarray(Image.open(fetch(base+'ETOPO_2022_v1_15s_'+key+'_surface.tif')))
    assert a.shape==(3600,3600)
    return a

def records(layer):
    kind='physical' if layer.startswith('rivers') else 'cultural'
    path=fetch(f'https://naturalearth.s3.amazonaws.com/10m_{kind}/ne_10m_{layer}.zip')
    with shapefile.Reader(str(path)) as src:
        for rec in src.iterShapeRecords(bbox=extent):
            shape=g.geometry.shape(rec.shape.__geo_interface__)
            if not shape.intersects(frame):continue
            if not shape.is_valid:shape=g.make_valid(shape)
            yield rec.record,shape.intersection(frame)

def coords(shape):
    return g.geometry.mapping(g.set_precision(shape,.00001))

if __name__=='__main__':
    data={'countries':{},'places':[],'rivers':{},'rails':[]}
    for r,p in records('admin_0_countries'):
        data['countries'][r.ADM0_A3]=coords(p.simplify(.004))
    for r,p in records('populated_places'):
        data['places'].append([r.NAME,round(p.x,5),round(p.y,5),r.POP_MAX])
    for r,p in records('railroads'):
        data['rails'].append(coords(p.simplify(.025)))
    for layer in ['rivers_lake_centerlines','rivers_europe']:
        for r,p in records(layer):
            if r.name not in ['Thames','Seine','Loire','Rhine','Rhin','Main','Allier','Marne','Maas','Mosel','Somme','Yonne','Ruhr','Neckar','Cher','Schelde','Great Ouse','Garonne','Rhône']:continue
            for l in g.get_parts(p):
                if l.length>.15:
                    data['rivers'].setdefault(r.name,[]).append(coords(l)['coordinates'])
    (out/'source.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        a,b,c,d=pool.map(grid,['N60W015','N60E000','N45W015','N45E000'])
    # 1 arc-minute mean height in metres, offset for unsigned PNG.
    heights=np.block([[a,b],[c,d]])[1200:4560,2160:6240].reshape(840,4,1020,4).mean(axis=(1,3))
    Image.fromarray((heights+12000).round().astype('uint16')).save(out/'elevation.png')
