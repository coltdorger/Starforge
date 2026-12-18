"""Refresh the compact Natural Earth and ETOPO inputs. Not needed for rebuilds."""
import json, os, urllib.request, gzip
from pathlib import Path
import shapefile
import shapely as g
import numpy as np
from PIL import Image

here=Path(__file__).resolve().parent
cache=Path(os.getenv('TEMP','/tmp'))/'sf-geo'
cache.mkdir(exist_ok=True)
def fetch(url,name):
    path=cache/name
    if not path.exists():
        urllib.request.urlretrieve(url,path)
    return path

def source(layer):
    kind='cultural' if layer in ['populated_places','railroads','roads'] else 'physical'
    name=f'ne_10m_{layer}.zip'
    with shapefile.Reader(str(fetch(f'https://naturalearth.s3.amazonaws.com/10m_{kind}/{name}',name))) as src:
        for f in src.iterShapeRecords():
            yield f.record,f.shape

def geom(s):
    return g.geometry.shape(s.__geo_interface__)

def encoded(p):
    return json.loads(g.to_geojson(g.set_precision(p,.0001)))

major='Mississippi|Missouri|Ohio|St. Lawrence|Columbia|Grande|Amazon|Paraná River|Orinoco|Thames|Seine|Loire|Rhine|Elbe|Oder|Vistula|Danube|Po|Dnieper|Don|Volga|Niger|Congo|Nile|Zambezi|Tigris|Euphrates|Indus|Ganges|Brahmaputra|Irrawaddy|Mekong|Yangtze|Yellow|Amur|Murray'.split('|')
minor='Hudson|Delaware|Tietê|Paraiba|Ogun|Yamuna|Tone|Marne|Somme|Meuse|Scheldt|Moselle|Main|Garonne|Rhône|Severn|Trent|Lena|Ob|Yenisei|Darling|Blue Nile|White Nile|Madeira|Paraguay|Mackenzie|Yukon|Godavari|Krishna|Fraser|Irtysh|Tagus|Ebro|Dniester|Orange|Limpopo|Senegal|Colorado|Arkansas|Tennessee|Red|Tocantins'.split('|')
if __name__=='__main__':
    land=g.union_all([p.simplify(.032) for _,s in source('land') for p in g.get_parts(geom(s)) if p.area>.013 and p.bounds[3]>-60])
    lakes=g.union_all([geom(s).simplify(.04) for _,s in source('lakes') if s.bbox[2]-s.bbox[0]>1.8 and geom(s).area>1])
    # Lakes are holes in the playable surface, never ocean transit.
    data=dict(land=encoded(land),lakes=encoded(lakes),major=major,rivers={},places=[],roads=[],rails=[])
    for r,s in source('rivers_lake_centerlines'):
        n=r.name_en
        if n not in major+minor: continue
        if n=='Grande' and not (-110<s.bbox[0]<-93 and s.bbox[1]>24):continue
        if n=='Don' and s.bbox[0]<30:continue
        if n=='Red' and s.bbox[0]>-80:continue
        if n=='Thames' and s.bbox[0]<-10:continue
        data['rivers'].setdefault(n,[]).append(encoded(geom(s).simplify(.019)))
    print('Missing',set(major)-set(data['rivers']))
    for r,s in source('populated_places'):
        data['places'].append([r.NAME,*np.round(s.points[0],5),r.POP_MAX])
    for key,layer in [('roads','roads'),('rails','railroads')]:
        lines=[geom(s) for r,s in source(layer) if layer=='railroads' or r.scalerank<=6]
        data[key]=encoded(g.line_merge(g.multilinestrings([l for p in lines for l in g.get_parts(p)])).simplify(.07))
    data['zones']=[[r.FEATURECLA,encoded(geom(s).simplify(.08))] for r,s in source('geography_regions_polys') if r.FEATURECLA in ('Desert','Tundra','Wetlands','Delta')]
    (here/'earth.json.gz').write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
    Image.MAX_IMAGE_PIXELS=None
    grid=fetch('https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif','global.tif')
    heights=np.asarray(Image.open(grid)).reshape(1800,6,3600,6)
    Image.fromarray(np.clip(heights.mean(axis=(1,3)),0,65535).astype('uint16')).save(here/'height.png')
