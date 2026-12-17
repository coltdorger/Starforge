"""Offline topology proof. Coordinates stay in a shared integer grid until export."""
from pathlib import Path
from collections import defaultdict,Counter
import json,math,time,sys
import numpy as np
import shapely as g
from shapely.ops import nearest_points
from pyproj import Geod
from PIL import Image

root=Path(__file__).resolve().parent
def read(name):
    return json.loads((root/name).read_text(encoding='utf8'))

data=read('source.json')
over=read('overrides.json')
scale=np.array([74000,111000])
def project(p):
    return g.set_precision(g.transform(p,lambda a:a*scale),1)
def ll(p):
    return g.transform(p,lambda a:(a/scale).round(8))
def geom(p):
    return g.geometry.mapping(ll(p))
def parts(p,dim):
    for q in g.get_parts(p):
        if q.geom_type.startswith('Multi') or q.geom_type=='GeometryCollection':
            yield from parts(q,dim)
        elif g.get_dimensions(q)==dim and not q.is_empty:yield q

countries={k:project(g.geometry.shape(v)) for k,v in data['countries'].items()}
def box(*a):return project(g.box(*a))
# Keep metropolitan France (including Corsica), Benelux, western Germany
# and the English approach. Avoid a land link across the Channel.
land=g.union_all([countries[k] for k in ['FRA','BEL','NLD','LUX','MCO']]+[
    countries['DEU']&box(5,47,10.55,55),countries['GBR']&box(-2.68,49,1.9,52.48)])
land=g.union_all([p for p in parts(land,2) if p.area>20e6])
water=box(-6,41,11,55)-g.union_all(list(countries.values()))-box(-6,51,-2.68,55)-box(-3,52.48,1.55,55)
sea=g.union_all([p for p in parts(water,2) if p.area>100e9])
# Small islands remain geometry of a nearby province, not isolated vertices.
regions={'eu_lon':'London','eu_kent':'Kent','eu_ang':'East Anglia','eu_west':'Severn Valley',
 'eu_par':'Paris','eu_bri':'Brittany','eu_ibe':'Pyrenees','eu_alp':'Alps','eu_low':'Low Countries',
 'eu_calais':'Strait of Dover','eu_ber':'Berlin','eu_rhine':'Upper Rhine','eu_rom':'Rome',
 'sz_channel':'English Channel','sz_med':'Mediterranean','sz_biscay':'Bay of Biscay',
 'sz_celtic':'Celtic Sea','sz_nsea':'North Sea'}
atlas=[(f['id'],project(g.geometry.shape(f['geometry']))) for f in read('../../../public/earth/territories.geojson')['features'] if f['id'] in regions and f['id'].startswith('eu_')]
geod=Geod(ellps='WGS84')
major=['Thames','Loire','Seine','Rhine']
aliases={'Rhin':'Rhine','Mosel':'Moselle','Maas':'Meuse','Schelde':'Scheldt'}
points={n:g.Point(round(x*scale[0]),round(y*scale[1])) for n,x,y,*_ in data['places']+over['seeds']}
points.update({n:project(g.Point(x,y)) for n,x,y in over['gazetteer']})
# Route very short missing mouth segments to the coast.
courses=defaultdict(list)
for k,lines in (data['rivers']|{k:[l] for k,l in over['extraRivers'].items()}).items():
    for line in lines:
        p=project(g.LineString(line)).simplify(420)
        if k=='Rhin':
            # Clip the reach along the Swiss boundary at Basel.
            p=max(parts(p&box(6,47.6,9,51),1),key=lambda l:l.length)
        if k=='Schelde':p=max(parts(p&box(2,50.043,6,55),1),key=lambda l:l.length)
        if k=='Allier' and ll(p).bounds[1]<44.7:p=max(parts(p&box(2,44.62,5,50),1),key=lambda l:l.length)
        if k=='Lea':p=p&box(-1,51.52,1,53)
        if k=='Loire':
            p=g.set_precision(p,100)
        courses[aliases.get(k,k)].append(p)
courses={k:g.line_merge(g.union_all(v,grid_size=1)) for k,v in courses.items()}
# Join generalized tributary endpoints to the parent before planarization.
for k,parent in {'Wey':'Thames','Lea':'Thames','Marne':'Seine','Yonne':'Seine','Cher':'Loire',
    'Allier':'Loire','Ruhr':'Rhine','Moselle':'Rhine','Neckar':'Rhine','Main':'Rhine'}.items():
    lines=list(parts(courses[k],1))
    a,b=nearest_points(g.union_all([l.boundary for l in lines]),courses[parent])
    if 0<a.distance(b)<4500:
        courses[k]=g.union_all([*lines,g.LineString([a,b])],grid_size=1)
for k in ['Thames','Seine','Loire','Somme','Scheldt']:
    a,b=nearest_points(courses[k].boundary,sea)
    if 0<a.distance(b)<22000:
        courses[k]=g.union_all([courses[k],g.LineString([a,b])],grid_size=1)
rails=g.union_all([project(g.geometry.shape(p)) for p in data['rails']])
heights=np.array(Image.open(root/'elevation.png'),dtype=float)-12000

def terrain(name,p):
    if name in over['urban']:return 'urban'
    if name in over['marsh']:return 'marsh'
    q=ll(p)
    x,y,u,v=q.bounds
    j,i=np.mgrid[max(0,int((55-v)*60)):min(840,int((55-y)*60)+1),max(0,int((6+x)*60)):min(1020,int((6+u)*60)+1)]
    z=heights[j,i][g.contains_xy(q,(i+.5)/60-6,55-(j+.5)/60)]
    if len(z):
        med=np.median(z)
        relief=np.percentile(z,90)-np.percentile(z,10)
        if med>950 or relief>960:return 'mountains'
        if name in over['forest']:return 'forest'
        if relief>320 or med>360:return 'hills'
    return 'plains'

def state(name,p):
    x,y=ll(p).centroid.coords[0]
    if countries['GBR'].covers(p):
        if x>.35 and y<51.48:return 'eu_kent'
        if y>52.1 or (x>.52 and y>51.5):return 'eu_ang'
        if x<-1.4:return 'eu_west'
        return 'eu_lon'
    if any(countries[k].covers(p) for k in ['NLD','BEL','LUX']):return 'eu_low'
    if countries['DEU'].covers(p):return 'eu_ber' if x>9 or y>52.5 else 'eu_rhine'
    if x>8 and y<44:return 'eu_rom'
    permitted=['eu_par','eu_bri','eu_ibe','eu_alp','eu_calais','eu_rhine']
    return min((p.distance(poly),k) for k,poly in atlas if k in permitted)[1]

def cells(region,seeds):
    return g.voronoi_polygons(g.MultiPoint(seeds),extend_to=region,only_edges=True)&region

def edges(polys):
    # Shared atom table also includes hole rings. No point-only adjacency.
    table=defaultdict(list)
    for i,p in enumerate(polys):
        for q in parts(p,2):
            for ring in [q.exterior,*q.interiors]:
                pts=list(ring.coords)
                for a,b in zip(pts,pts[1:]):table[tuple(sorted((a,b)))].append(i)
    return table

def generate(density=1):
    seeds=[]
    for name in ['London','Paris','Calais','Rotterdam','Frankfurt','Lyon','Brest','Bordeaux','Hamburg','Strasbourg','Nantes','Orléans','Rouen','Ajaccio','Brussels','Luxembourg']+[n for n,*_ in over['seeds']]+[n for n,*_ in data['places'][::-1]]:
        p=points[name]
        if not land.covers(p):continue
        d=(16000 if p.distance(points['London'])<98000 else 43500 if p.y>48*111000 else 59000)/density
        if all(p.distance(s)>d for s in seeds):seeds.append(p)
    ocean={n:(k,project(g.Point(x,y))) for k,n,x,y in over['sea']}
    # Cut a single planar arrangement. Extend dangling headwaters to the next
    # cell edge with a dry seam so no river terminates inside a face.
    grid=cells(land,seeds)
    network=[land.boundary,sea.boundary,grid,cells(sea,[p for k,p in ocean.values()])]
    cuts=[]
    for k,p in courses.items():
        for l in parts(p&land,1):
            if l.length<600:continue
            cuts.append(l)
            for end in [0,-1]:
                pt=g.Point(l.coords[end])
                if pt.distance(land.boundary)<2:continue
                target=nearest_points(pt,grid)[1]
                if pt.distance(target)>1:network.append(g.LineString([pt,target]))
    network=g.union_all(network+cuts,grid_size=1)
    faces=list(g.get_parts(g.polygonize(g.get_parts(network))))
    faces=[p for p in faces if (land.covers(p.representative_point()) or sea.covers(p.representative_point()))]
    wet=[not land.covers(p.representative_point()) for p in faces]
    pairs=defaultdict(list)
    for edge,adj in edges(faces).items():
        if len(adj)==2:pairs[tuple(sorted(adj))].append(edge)
    # Grid rounding moves a noded vertex by at most a metre.
    river={}
    shared={}
    for pair,segments in pairs.items():
        a,b=pair
        l=g.MultiLineString(segments)
        shared[pair]=l.length
        if wet[a] or wet[b]:continue
        for name,r in courses.items():
            if not g.dwithin(r,l,2):continue
            for seg in segments:
                if all(g.dwithin(r,g.Point(v),2) for v in seg) and g.dwithin(r,g.LineString(seg).centroid,2):
                    river[seg]=name
    # Merge tiny cut faces by longest eligible edge, never across a river.
    parent=list(range(len(faces)))
    area=[p.area for p in faces]
    def find(i):
        while parent[i]!=i:i=parent[i]
        return i
    barriers={pair for pair,ss in pairs.items() if any(e in river for e in ss)}
    for _ in range(12):
        links=defaultdict(Counter)
        blocked={tuple(sorted(map(find,p))) for p in barriers}
        for (i,j),w in shared.items():
            a,b=sorted([find(i),find(j)])
            if a!=b and wet[a]==wet[b] and (a,b) not in blocked:
                links[a][b]+=w
                links[b][a]+=w
        changed=False
        for i in sorted(links,key=area.__getitem__):
            fine=faces[i].distance(points['London'])<99000
            minimum=1e9 if wet[i] else 100e6 if fine else 740e6
            if area[i]>=minimum:continue
            for j,_ in links[i].most_common():
                j=find(j)
                if find(i)!=i or i==j:continue
                if any({find(a),find(b)}=={i,j} for a,b in barriers):continue
                parent[i]=j
                area[j]+=area[i]
                changed=True
                break
        if not changed:break
    # A sub-resolution sliver trapped against a coast or a confluence
    # takes its longest neighbor. Suppress only the absorbed micro-segment.
    for i in range(len(faces)):
        if i!=find(i) or area[i]>=80e6:continue
        links=Counter()
        for (a,b),w in shared.items():
            if wet[a]!=wet[b]:continue
            a,b=find(a),find(b)
            if i in [a,b] and a!=b:links[b if i==a else a]+=w
        if links:
            j=links.most_common(1)[0][0]
            parent[i]=j
            area[j]+=area[i]
    groups=defaultdict(list)
    main=[i for i in range(len(faces)) if find(i)==i and area[i]>80e6]
    for i,p in enumerate(faces):
        j=find(i)
        if area[j]<80e6:
            j=min((k for k in main if wet[k]==wet[j]),key=lambda k:faces[k].distance(faces[j]))
        groups[j].append(p)
    polys=[g.coverage_union_all(group) for group in groups.values()]
    return finish(polys,[wet[i] for i in groups],ocean,river)


def finish(polys,wet,ocean,river):
    # Reserve real localities for the containing province before filling gaps.
    from scipy.optimize import linear_sum_assignment
    ids=[i for i,w in enumerate(wet) if not w]
    for k in ['London','Paris']:
        assert any(polys[i].covers(points[k]) for i in ids)
    names=[n for n,p in points.items() if land.distance(p)<2500]
    names=list(dict.fromkeys(names+[n for n,x,y in over['gazetteer']]))
    centers=[p.centroid if p.contains(p.centroid) else p.representative_point() for p in polys]
    from scipy.spatial.distance import cdist
    cost=cdist([centers[i].coords[0] for i in ids],[points[n].coords[0] for n in names])
    for j,n in enumerate(names):
        for a,i in enumerate(ids):
            if cost[a,j]<200000 and polys[i].covers(points[n]):
                cost[a,j]-=1e7 if n in ['Paris','London','Brussels','Luxembourg','Amsterdam','Lyon','Marseille','Bordeaux','Hamburg','Frankfurt','Rotterdam','Strasbourg','Nantes','Orléans','Calais','Rouen'] else 55000
    rows,cols=linear_sum_assignment(cost)
    assert len(rows)==len(ids),'Gazetteer exhausted'
    assigned={ids[a]:names[b] for a,b in zip(rows,cols)}
    serial=Counter()
    provinces=[]
    for i,p in enumerate(polys):
        c=centers[i]
        if wet[i]:
            n=min(ocean,key=lambda n:p.distance(ocean[n][1])+c.distance(ocean[n][1])*.1)
            k=ocean[n][0]
            if n=='Western Channel' and ll(c).x<-4.5:
                n,k='Land’s End','sz_celtic'
            t='sea'
        else:
            n=assigned[i]
            k=state(n,c)
            t=terrain(n,p)
        serial[k]+=1
        provinces.append(dict(id=f'{k}_{serial[k]:02}',state=k,name=n,terrain=t,center=geom(c)['coordinates'],
            objective=0 if wet[i] else 50 if n=='London' else 15 if t=='urban' else 2,
            coastal=False,neighbors=[]))
    borders=[]
    ss=defaultdict(list)
    for edge,adj in edges(polys).items():
        if len(adj)==2:
            i,j=sorted(adj)
            ss[i,j,river.get(edge)].append(edge)
    for (i,j,r),segments in ss.items():
        a,b=provinces[i],provinces[j]
        path=g.line_merge(g.MultiLineString(segments))
        kind='coast' if wet[i]!=wet[j] else 'sea' if wet[i] else 'river_major' if r in major else 'river_minor' if r else 'land'
        if kind=='coast':
            provinces[j if wet[i] else i]['coastal']=True
        rail=int(kind not in ('coast','sea') and path.intersects(rails))
        key=f'b{len(borders):04}'
        length=round(geod.geometry_length(ll(path))/1000,4)
        borders.append(dict(id=key,a=a['id'],b=b['id'],type=kind,widthKm=length,rail=rail,road=0,
            river=r,crossing='bridge' if r and rail else 'none',geometry=geom(path)))
        a['neighbors'].append(key)
        b['neighbors'].append(key)
    # A strait is a logical connection, never a drawn causeway.
    def nearest(x,y):
        p=project(g.Point(x,y))
        return provinces[min(ids,key=lambda i:polys[i].distance(p))]
    a,b=nearest(1.31,51.13),nearest(1.85,50.95)
    key='dover'
    path=g.LineString([(1.31,51.13),(1.85,50.95)])
    borders.append(dict(id=key,a=a['id'],b=b['id'],type='strait',widthKm=round(geod.geometry_length(path)/1000,3),
                        rail=0,road=0,river=None,crossing='none',geometry=g.geometry.mapping(path)))
    for q in [a,b]:q['neighbors'].append(key)
    return dict(type='FeatureCollection',states={k:regions[k] for k in serial},borders=borders,
                features=[dict(type='Feature',id=q['id'],properties=q,geometry=geom(p)) for p,q in zip(polys,provinces)])

if __name__=='__main__':
    start=time.perf_counter()
    result=generate()
    print('Generated in',round(time.perf_counter()-start,2),'s')
    print(Counter(f['properties']['state'] for f in result['features']))
    print(Counter(b['river'] for b in result['borders']))
    (root/'provinces.geojson').write_text(json.dumps(result,separators=(',',':')),encoding='utf8')

