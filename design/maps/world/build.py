"""Offline Earth generator. Usage: python design/maps/world/build.py [land count]."""
import ast, gzip, heapq, json, re, sys, struct, time
from pathlib import Path
from collections import defaultdict
import numpy as np
import shapely as g
from scipy.spatial import cKDTree, ConvexHull
from PIL import Image
from pyproj import Geod

here=Path(__file__).resolve().parent
root=here.parents[2]
data=json.loads(gzip.decompress((here/'earth.json.gz').read_bytes()))
fix=json.loads((here/'overrides.json').read_text('utf8'))
shape=g.geometry.shape
domain=g.box(-180,-60,180,85)
land=shape(data['land']).intersection(domain)
lakes=shape(data['lakes'])
water=domain.difference(land).difference(lakes)
# The Caspian is an inland lake. Its disconnected surface cannot host ocean routes.
water=g.union_all([p for p in g.get_parts(water) if not p.contains(g.Point(51,42))])
land=land.difference(lakes)
g.prepare(land)
g.prepare(water)
geod=Geod(ellps='WGS84')
def xyz(ll):
    x,y=np.radians(np.array(ll)).T
    return np.stack([np.cos(x)*np.cos(y),np.sin(x)*np.cos(y),np.sin(y)],axis=-1)

def atlas():
    text=(root/'src/data/map.ts').read_text('utf8')
    rows=[ast.literal_eval(r) for r in re.findall(r"^  (\['.*?'\]),",text,re.M)]
    for row in (root/'src/data/atlas.ts').read_text('utf8').split(chr(96))[1].strip().splitlines():
        if not row.strip():continue
        id,x,y,t,_,_,name=row.split(maxsplit=6)
        rows.append([id,name,float(x),float(y),t,'sea' if t=='ocean' else 'region'])
    result={}
    for id,name,x,y,t,k in rows:
        if k=='city':
            options=[(np.linalg.norm(xyz([u,v])-xyz([x,y])),u,v) for n,u,v,_ in data['places'] if n==name]
            if options and min(options)[0]<.12: _,x,y=min(options)
        result[id]=dict(id=id,name=name,kind=k,center=fix['anchors'].get(id,[x,y]),terrain=t,provinces=[])
    return result

# Take a deterministic, area-weighted sample and distribute extra seats by spherical distance.
def seeds(states,sea,count):
    rng=np.random.default_rng(17+sea)
    n=70000 if sea else 250000
    points=np.column_stack([rng.uniform(-180,180,n),np.degrees(np.arcsin(rng.uniform(-.86,.99,n)))])
    mask=water if sea else land
    pts=points[g.contains_xy(mask,*points.T)]
    if not sea:
        for s in states:
            if s['kind']=='mega':
                x,y=s['center']
                near=rng.normal([x,y],[1.1,.85],(3000,2))
                pts=np.vstack([pts,near[g.contains_xy(mask,*near.T)]])
    vec=xyz(pts)
    grid=cKDTree(vec)
    coords=[]
    parents=[]
    def add(p,s):
        if not g.contains_xy(mask,*p) or min((np.linalg.norm(xyz(p)-xyz(q)) for q in coords),default=1)<.0003:
            for i in grid.query(xyz(p),k=100)[1]:
                if list(pts[i]) not in coords:
                    p=pts[i];break
        coords.append(list(p));parents.append(s)
    for s in states:add(s['center'],s)
    if sea:
        for id,p in [('sz_med',[32.35,31.45]),('sz_red',[32.6,29.75]),('sz_carib',[-79.93,9.5]),('sz_epac',[-79.52,8.8])]:
            add(p,next(s for s in states if s['id']==id))
    if not sea:
        for p in list(fix['places'].values())+list(fix['sites'].values())+list(fix['passes'].values())[1:]+[[101.42,3.07],[99.65,2.96],[56.26,27.21],[56.22,26.12]]:
            add(p,states[cKDTree(xyz(coords[:len(states)])).query(xyz(p))[1]])
    tree=cKDTree(xyz(coords[:len(states)]))
    dist,owner=tree.query(vec)
    # Reserve 24 cells on the land approaches to each capital.
    mega=np.array([s['kind']=='mega' for s in states])
    for i in np.where(mega)[0]:
        d=np.linalg.norm(vec-xyz(coords[i]),axis=1)
        local=np.where(d<.025)[0]
        nearest=cKDTree(xyz(coords)).query(vec[local])[0]
        for _ in range(24-sum(s is states[i] for s in parents)):
            j=local[np.argmax(nearest/(.011+d[local]))]
            coords.append(list(pts[j]));parents.append(states[i])
            nearest=np.minimum(nearest,np.linalg.norm(vec[local]-vec[j],axis=1))
    candidates=np.where(~mega[owner])[0]
    # Give each non-capital at least two additional approaches where geometry allows.
    nearest=cKDTree(xyz(coords)).query(vec)[0]
    for repeat in range(2):
        for i in np.where(~mega)[0]:
            ids=np.where(owner==i)[0]
            if not len(ids):continue
            j=ids[nearest[ids].argmax()]
            if nearest[j]<.001:continue
            coords.append(list(pts[j]));parents.append(states[i])
            nearest[ids]=np.minimum(nearest[ids],np.linalg.norm(vec[ids]-vec[j],axis=1))
    candidates=rng.choice(candidates,min(len(candidates),30000),replace=False)
    samples=vec[candidates]
    weight=1/(.04+dist[candidates])**(.52 if sea else .68)
    nearest=cKDTree(xyz(coords)).query(samples)[0]
    while len(coords)<count:
        j=(nearest*weight).argmax()
        coords.append(list(pts[candidates[j]]));parents.append(states[owner[candidates[j]]])
        nearest=np.minimum(nearest,np.linalg.norm(samples-samples[j],axis=1))
    assert len(coords)==count
    return np.array(coords),parents

def arcs(coords):
    # Dual edges of spherical Delaunay triangles, split at the antimeridian.
    hull=ConvexHull(xyz(coords))
    v=hull.equations[:,:3]
    for i,neighbors in enumerate(hull.neighbors):
        for j in neighbors:
            if i>=j:continue
            p=np.linspace(v[i],v[j],max(2,int(np.linalg.norm(v[i]-v[j])*60)+2))
            x=np.degrees(np.unwrap(np.arctan2(p[:,1],p[:,0])))
            y=np.degrees(np.arctan2(p[:,2],np.hypot(p[:,0],p[:,1])))
            for offset in ([0,360] if x.min()<-180 else [0,-360] if x.max()>180 else [0]):
                yield g.LineString(np.round(np.column_stack([x+offset,y]),7))

names={'Grande':'Rio Grande','St. Lawrence':'St Lawrence','Paraná River':'Paraná','Yellow':'Yellow River'}
streams={names.get(n,n):g.union_all([shape(p) for p in parts]) for n,parts in data['rivers'].items()}
streams.update({n:g.LineString(p) for n,p in fix['rivers'].items()})
major={names.get(n,n) for n in data['major']}
riverTree=g.STRtree([s for stream in streams.values() for s in g.get_parts(stream)])
def cells(coords,mask,sea):
    # Polygonize one layer at a time. Attach surplus faces across dry edges first.
    lines=list(arcs(coords))+[mask.boundary]
    if not sea: lines+=list(streams.values())
    faces=g.get_parts(g.polygonize(g.get_parts(g.union_all(lines))))
    faces=faces[g.contains(mask,g.point_on_surface(faces))]
    tree=g.STRtree(faces)
    owners={}
    for i,p in enumerate(g.points(coords)):
        f=tree.query(p,predicate='within')
        assert len(f)==1 and f[0] not in owners,(i,p,f)
        owners[f[0]]=i
    adj=defaultdict(list)
    ii,jj=tree.query(faces,predicate='touches')

    for a,b in zip(ii,jj):
        if a>=b:continue
        edge=faces[a].intersection(faces[b])
        if edge.length<1e-6:continue
        wet=not sea and len(riverTree.query(edge.interpolate(.5,normalized=True),predicate='dwithin',distance=1e-7))>0
        cost=(100000 if wet else 0)+1/edge.length
        adj[a].append((cost,b));adj[b].append((cost,a))
    heap=[(0,i,a) for a,i in owners.items()]
    heapq.heapify(heap)
    seen=set()
    while heap:
        cost,i,a=heapq.heappop(heap)
        if a in seen:continue
        owners[a]=i
        seen.add(a)
        for d,b in adj[a]:
            if b not in seen:heapq.heappush(heap,(cost+d,i,b))
    parts=[[] for _ in coords]
    near=cKDTree(xyz(coords))
    # An unseeded island must belong to one cell. Splitting it between distant
    # mainlands would manufacture a walkable shortcut across the intervening sea.
    for j,f in enumerate(faces):
        if j not in owners:
            island=[j]
            owners[j]=near.query(xyz(f.representative_point().coords[0]))[1]
            for q in island:
                for _,b in adj[q]:
                    if b not in owners:
                        owners[b]=owners[j]
                        island.append(b)
        parts[owners[j]].append(f)
    return [g.union_all(ps) for ps in parts]

def reconcile(polys):
    # Both sides of a coastline need exactly the same split vertices.
    edges=g.union_all(g.boundary(polys),grid_size=.00001)
    faces=g.get_parts(g.polygonize(g.get_parts(edges)))
    pts=g.point_on_surface(faces)
    ii,jj=g.STRtree(polys).query(pts,predicate='within')
    groups=[[] for _ in polys]
    for i,j in zip(ii,jj):groups[j].append(faces[i])
    return [g.coverage_union_all(ps) for ps in groups]

def rings(p):
    for poly in g.get_parts(p):
        yield poly.exterior
        yield from poly.interiors

def topology(polys):
    segments={}
    pairs=defaultdict(list)
    seam=defaultdict(list)
    for i,p in enumerate(polys):
        for ring in rings(p):
            pts=list(ring.coords)
            for a,b in zip(pts,pts[1:]):
                if b<a:a,b=b,a
                if a[0]==b[0] and abs(a[0])==180:
                    seam[a[0]].append((a[1],b[1],i))
                elif (a,b) in segments:
                    pairs[segments.pop((a,b)),i].append((a,b))
                else:segments[a,b]=i
    for a,b,i in seam[180]:
        for x,y,j in seam[-180]:
            if i!=j and max(x,a)<min(y,b):
                pairs[tuple(sorted([i,j]))].append(((180,max(x,a)),(180,min(y,b))))
    return pairs

def crossings(pairs,n):
    rivers=list(streams)
    # Match the midpoint and both ends. Point contacts are not river crossings.
    index=g.STRtree(list(streams.values()))
    routes=[g.STRtree(g.get_parts(shape(data[k]))) for k in ['rails','roads']]
    segments=[(ij,a,b) for ij,parts in pairs.items() if ij[1]<n for a,b in parts]
    pts=np.array([[a,b] for _,a,b in segments])
    mid=g.points(pts.mean(axis=1))
    rr=defaultdict(lambda:defaultdict(list))
    ii,jj=index.query(mid,predicate='dwithin',distance=.00002)
    for i,j in zip(ii,jj):
        ij,a,b=segments[i]
        if all(streams[rivers[j]].distance(g.Point(p))<.00003 for p in [a,b]):
            rr[ij][rivers[j]].append((a,b))
    border=[]
    lines=[]
    for (i,j),parts in sorted(pairs.items()):
        a,b=np.array(parts).transpose(1,2,0)
        length=max(.001,round(geod.inv(*a,*b)[2].sum()/1000,3))
        t='sea' if i>=n else 'coast' if j>=n else 'land'
        rail=road=0
        if j<n:
            edge=g.MultiLineString(parts)
            rail,road=[min(limit,len(tree.query(edge,predicate='intersects'))) for tree,limit in zip(routes,[3,2])]
        entry=[int(i),int(j),t,length,rail,road]
        if (i,j) in rr:
            wet=rr[i,j]
            entry[2]='river_major' if major.intersection(wet) else 'river_minor'
            entry.extend(['bridge' if rail or road else 'none',sorted(wet)])
            for name,ls in sorted(wet.items()):
                lines.append([len(border),name,ls])
        border.append(entry)
    return border,lines

heights=np.asarray(Image.open(here/'height.png'))
cover=np.asarray(Image.open(here/'cover.png'))
zones=[(k,shape(p)) for k,p in data['zones']]
def terrain(poly,base,center):
    # Sample a regular grid inside the cell, not its bounding rectangle.
    part=max(g.get_parts(poly),key=lambda p:p.area)
    x,y,u,v=part.bounds
    xx,yy=np.meshgrid(np.linspace(x,u,16),np.linspace(y,v,16))
    valid=g.contains_xy(part,xx,yy)
    xx,yy=xx[valid],yy[valid]
    if not len(xx):xx,yy=np.array(center).reshape(2,1)
    h=heights[((90-yy)*10).astype(int),np.minimum(3599,((180+xx)*10).astype(int))]
    relief=np.ptp(np.percentile(h,[10,90]))
    if relief>1300 or np.median(h)>3000:return 'mountains'
    if relief>600:return 'hills'
    for k,p in zones:
        if p.intersects(part) and g.contains_xy(p,xx,yy).mean()>.5:
            return {'Desert':'desert','Tundra':'tundra'}.get(k,'marsh')
    classes=cover[((90-yy)*2560/180).astype(int),np.minimum(5119,((180+xx)*5120/360).astype(int))]
    classes=classes[(classes>0)&(classes<=16)]
    if not len(classes):return base if base in ['forest','desert','tundra'] else 'plains'
    # Vote after grouping the IGBP classes into gameplay terrain.
    codes=['plains','forest','jungle','forest','forest','forest','plains','plains','forest',
           'plains','plains','marsh','plains','urban','plains','tundra','desert']
    if abs(yy.mean())>=24:codes[2]='forest'
    if yy.mean()>65:codes[7]=codes[10]=codes[16]='tundra'
    hist=np.bincount(classes)
    return max(sorted(set(codes)),key=lambda k:sum(int(n) for j,n in enumerate(hist) if codes[j]==k))

def assign(C,S,B,n):
    # Grow states from their anchors along the graph, preserving the six city rings.
    tree=defaultdict(list)
    for i,j,t,*_ in B:
        if t=='coast':continue
        cost=max(.001,np.linalg.norm(xyz(C[i])-xyz(C[j])))
        tree[i].append((j,cost))
        tree[j].append((i,cost))
    assigned={}
    heap=[]
    roots=set()
    seaStart=n+len({s['id'] for s in S[n:]})
    for i,s in enumerate(S):
        if s['kind']=='mega' or s['id'] not in roots or seaStart<=i<seaStart+4:
            heapq.heappush(heap,(0,i,i))
            roots.add(s['id'])
    while heap:
        distance,i,seed=heapq.heappop(heap)
        if i in assigned:continue
        assigned[i]=S[seed]
        if S[seed]['kind']=='mega':continue
        for j,d in tree[i]:
            if j not in assigned:
                heapq.heappush(heap,(distance+d,j,seed))
    return [assigned.get(i,s) for i,s in enumerate(S)]

def describe(st,C,S,G,n):
    places=data['places']
    tree=cKDTree(xyz([[x,y] for _,x,y,_ in places]))
    used=defaultdict(set)
    firstSite=sum(s['kind']!='sea' for s in st.values())+len(fix['places'])
    sites=dict(enumerate(fix['sites'],firstSite))
    passes=dict(enumerate(list(fix['passes'])[1:],firstSite+len(sites)))
    passes[next(i for i,s in enumerate(S) if s['id']=='eu_bren')]='Brenner Pass'
    for i,town in sites.items():used[S[i]['id']].add(town)
    P=[]
    for i,(p,s,poly) in enumerate(zip(C,S,G)):
        seq=len(s['provinces'])+1
        id=s['id']+f'_{seq:02}'
        s['provinces'].append(id)
        if i>=n:
            name=s['name']+f' {seq:02}'
            t='sea';score=0
        else:
            t=terrain(poly,s['terrain'],p)
            name=None;score=0
            if seq==1 and s['kind'] in ('city','mega'):
                name=s['name'];score=50 if s['kind']=='mega' else 15
            for capital,coord in fix['places'].items():
                if np.linalg.norm(p-coord)<.01:name=capital;score=20
            if i in sites:
                name=sites[i]
                score=10
            if i in passes:
                name=passes[i];score=5;t='mountains'
            if name is None:
                for j in tree.query(xyz(p),k=100)[1]:
                    town,x,y,pop=places[j]
                    if town in used[s['id']]:continue
                    name=town
                    if poly.contains(g.Point(x,y)):
                        score=10 if pop>=500000 else 3 if pop>80000 else 1
                    break
            labels=fix['labels'].get(s['id'],[])
            if seq<=len(labels): name=labels[seq-1]
            used[s['id']].add(name)
            if score>=10:t='urban'
        # Province tuple layout is versioned alongside the TS loader.
        P.append([id,s['id'],name,t,*[round(float(x),6) for x in p],score,0,0,0])
    for s in st.values():
        ids=s.pop('provinces')
        s['center']=P[next(i for i,p in enumerate(P) if p[0]==ids[0])][4:6]
        if s['kind']!='sea' and not any(p[6] for p in P if p[1]==s['id']):
            next(p for p in P if p[0]==ids[0])[6]=1
    return P,[int(i) for i in passes]

def facilities(P,B,n):
    coast=set()
    rail=defaultdict(int)
    for a,b,t,_,r,*_ in B:
        if t=='coast':coast.add(a)
        if r:rail[a]+=1;rail[b]+=1
    for i,p in enumerate(P[:n]):
        p[7]=3 if p[2] in fix['places'] else 2 if p[6]>=15 else int(rail[i]>=6 and p[6]>=3)
        if i in coast and p[6]>=3 and water.distance(g.Point(p[4:6]))<.55:
            p[8]=3 if p[6]>=15 else 1
        p[9]=3 if p[6]>=15 else int(p[6]>=10)

def passages(P,B,C,n):
    result=[]
    for name,(u,v) in fix['passages'].items():
        # Require two distinct banks. Canals control shipping but preserve land access.
        banks=[i for i,j,t,*_ in B if t=='coast']
        def nearest(p,ids):
            return min(ids,key=lambda i:np.linalg.norm(xyz(C[i])-xyz(p)))
        a=nearest(u,banks)
        b=nearest(v,set(banks)-{a})
        seas={j for i,j,t,*_ in B if t=='coast' and i in (a,b)}
        sea=nearest(np.mean([u,v],axis=0),seas)
        if name in ['Suez','Panama']:
            sea=n+len({p[1] for p in P[n:]})+(0 if name=='Suez' else 2)
            B.append([sea,sea+1,'sea',193 if name=='Suez' else 82,0,0,'none',[],None,name])
        result.append([name,a,b,sea])
        if name not in ['Suez','Panama']:
            assert not any({i,j}=={a,b} for i,j,*_ in B),name
            B.append([a,b,'strait',round(geod.inv(*C[a],*C[b])[2]/1000,3),0,0,'none',[],sea])
    return result

def air(st):
    centers=xyz([s['center'] for s in st.values()])
    selected=[0]
    while len(selected)<40:
        selected.append(int(cKDTree(centers[selected]).query(centers)[0].argmax()))
    owner=cKDTree(centers[selected]).query(centers)[1]
    return [[s for s,j in zip(st,owner) if j==i] for i in range(40)]

def pack(G,P,pairs,lines):
    # One indexed surface for both terrain and picking. Vertices are local to a province.
    vertices=[];indices=[]
    for owner,poly in enumerate(G):
        ids={}
        for tri in g.get_parts(g.constrained_delaunay_triangles(poly)):
            for xy in list(tri.exterior.coords)[:3]:
                if xy not in ids:
                    ids[xy]=len(vertices)
                    vertices.append((*xy,owner))
                indices.append(ids[xy])
    river={segment:(2 if name in major else 1) for _,name,parts in lines for segment in parts}
    edges=[]
    for index,((a,b),parts) in enumerate(sorted(pairs.items())):
        for seg in parts:
            style=river.get(seg,3 if P[a][1]!=P[b][1] else 0)
            edges.append((*seg[0],*seg[1],style,index))
    edges.sort(key=lambda row:row[4])
    border_ids=np.asarray([e[5] for e in edges],'<u2').tobytes()
    return border_ids,b''.join([struct.pack('<4sIII',b'SF01',len(vertices),len(indices),len(edges)),
                     np.asarray(vertices,'<f4').tobytes(),np.asarray(indices,'<u4').tobytes(),
                     np.asarray(edges,'<f4')[:,:5].tobytes()])

def generate(n):
    st=atlas()
    result=[]
    for sea,count in [(False,n),(True,350)]:
        coords,states=seeds([s for s in st.values() if (s['kind']=='sea')==sea],sea,count)
        result.extend(zip(coords,states,cells(coords,water if sea else land,sea)))
    C,S,raw=zip(*result)
    G=reconcile(raw)
    pairs=topology(G)
    B,L=crossings(pairs,n)
    P,passes=describe(st,C,assign(C,S,B,n),G,n)
    assert len({(p[1],p[2]) for p in P})==len(P)
    facilities(P,B,n)
    gates=passages(P,B,C,n)
    assert g.coverage_is_valid(G) and abs(g.area(G).sum()-land.area-water.area)<.001
    assert g.is_valid(G).all() and all(p.contains(g.Point(row[4:6])) for p,row in zip(G,P))
    assert len(P)==len({p[0] for p in P})
    assert all(any(p[1]==s for p in P) for s in st)
    assert not major-{name for _,name,_ in L}
    assert all(a in pairs for a in [tuple(B[idx][:2]) for idx,_,_ in L])
    features=[dict(type='Feature',id=p[0],properties=dict(state=p[1],name=p[2],terrain=p[3],objective=p[6]),
                   geometry=g.geometry.mapping(poly)) for poly,p in zip(G,P)]
    for idx,name,parts in L:
        a,b=B[idx][:2]
        line=g.MultiLineString(parts)
        assert G[a].boundary.covers(line) and G[b].boundary.covers(line)
        features.append(dict(type='Feature',properties=dict(river=name,border=idx),geometry=g.geometry.mapping(g.line_merge(line))))
    rules=dict(version=1,states=list(st.values()),provinces=P,borders=B,air=air(st),passages=gates,passes=passes)
    def dump(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode()
    border_ids,mesh=pack(G,P,pairs,L)
    return {'src/data/ops/provinces.json':dump(rules),
            'public/map/provinces.bin':mesh,
            'public/map/edges.bin':border_ids,
            'design/maps/earth/provinces.geojson':dump(dict(type='FeatureCollection',features=features))}

if __name__=='__main__':
    start=time.time()
    output=generate(int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 2400)
    for path,blob in output.items():
        print(path,len(blob))
        if '--check' in sys.argv:assert (root/path).read_bytes()==blob,path
        else:
            (root/path).parent.mkdir(exist_ok=True,parents=True)
            (root/path).write_bytes(blob)
    print('Generated in',round(time.time()-start,2),'s')
