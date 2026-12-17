"""Regenerate both maps from the pre-expansion coastline. Requires Shapely 2.1 and GEOS 3.12."""
import ast
import json
import re
import subprocess
from pathlib import Path
import shapely as geo

path = Path('public/earth/territories.geojson')
original = json.loads(subprocess.check_output(['git', 'show', 'd9bacec:' + path.as_posix()]))
rows = [ast.literal_eval(r) for r in re.findall(r"^  (\['.*?\]),", Path('src/data/map.ts').read_text(encoding='utf8'), re.M)]
for line in Path('src/data/atlas.ts').read_text(encoding='utf8').split(chr(96))[1].strip().splitlines():
    key, x, y, terrain, _, _, name = line.split(maxsplit=6)
    rows.append([key, name, float(x), float(y), terrain, 'sea' if terrain == 'ocean' else 'region'])

def polygons(g):
    if g.geom_type == 'Polygon':
        if g.area > 0:
            yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from polygons(part)

def clean(g):
    return geo.set_precision(geo.union_all(list(polygons(geo.make_valid(g)))), 0.00001)

world = geo.box(-180,-90,180,90)
land = geo.union_all([clean(geo.geometry.shape(f['geometry'])) for f in original['features'] if f['properties']['kind'] != 'sea'])
features = []
water = {}
for sea, mask in [(False,land),(True,world.difference(land))]:
    sites = [(k,x+dx,y,kind) for dx in [0,360,-360] for k,_,x,y,_,kind in rows if (kind=='sea')==sea]
    cells = geo.voronoi_polygons(geo.MultiPoint([(x,y) for _,x,y,_ in sites]), extend_to=world, ordered=True)
    count = len(sites)//3
    for i,(key,x,y,kind) in enumerate(sites[:count]):
        cell = geo.union_all([cells.geoms[j] for j in range(i,len(sites),count)])
        shape = geo.MultiPolygon(list(polygons(clean(cell.intersection(mask)))))
        assert shape.area, key
        if not shape.covers(geo.Point(x,y)):
            print('Offshore or inland anchor',key)
        geometry = json.loads(geo.to_geojson(shape))
        features.append(dict(type='Feature',id=key,properties=dict(id=key,kind=kind),geometry=geometry))
        if sea:
            water[key] = geometry['coordinates']
for file,data in [(path,dict(type='FeatureCollection',features=features)),(Path('src/data/water.json'),water)]:
    file.write_text(json.dumps(data,separators=(',',':')),encoding='utf8')

