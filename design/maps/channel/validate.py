"""Verify the shipped bytes against independently loaded geometry and two fresh builds."""
from build import *

def validate(f):
    props={q['id']:q['properties'] for q in f['features']}
    polys={q['id']:g.geometry.shape(q['geometry']) for q in f['features']}
    B={b['id']:b for b in f['borders']}
    assert len(props)==len(f['features']) and len(B)==len(f['borders'])
    assert len(set((p['state'],p['name']) for p in props.values()))==len(props)
    assert g.coverage_is_valid(list(polys.values()))
    graph=defaultdict(set)
    drains=defaultdict(list)
    for i,p in props.items():
        assert p['id']==i and p['state'] in f['states'] and i.startswith(p['state']+'_')
        assert p['terrain'] and p['name'] and polys[i].is_valid and polys[i].contains(g.Point(p['center'])),i
        assert len(set(p['neighbors']))==len(p['neighbors'])
        assert all(i in [B[b]['a'],B[b]['b']] for b in p['neighbors'])
        assert p['coastal']==(p['terrain']!='sea' and any(B[b]['type']=='coast' for b in p['neighbors']))
    for key,b in B.items():
        i,j=b['a'],b['b']
        assert i!=j and b['widthKm']>0 and all(key in props[n]['neighbors'] for n in [i,j])
        graph[i].add(j)
        graph[j].add(i)
        path=g.geometry.shape(b['geometry'])
        if b['type']=='strait':continue
        assert all(polys[n].boundary.covers(path) for n in [i,j]),key
        if b['river']:
            for q in polys.values():
                assert g.relate_pattern(path,q,'F********'),(key,b['river'])
            drains[b['river']].append(project(path))
    seen=set()
    todo=[next(iter(props))]
    while todo:
        i=todo.pop()
        if i in seen:continue
        seen.add(i)
        todo.extend(graph[i]-seen)
    assert seen==set(props),set(props)-seen
    london={i for i,p in props.items() if p['state']=='eu_lon'}
    core,=[i for i in london if props[i]['objective']==50]
    assert polys[core].covers(ll(points['London']))
    ring={core}
    for step in range(2):ring|=set.union(*(graph[i] for i in ring))&london
    lines={b['river'] for b in B.values() if b['river'] and {b['a'],b['b']}<=ring}
    assert len(london)>=18 and len(lines)>=2,(len(london),lines)
    assert set(major)<=drains.keys() and len(drains)>=10
    print('London',len(london),'cells, rivers within two steps',sorted(lines))
    print('River | km on borders | input coverage within 3 m')
    for name,r in courses.items():
        original=r&land
        fraction=1-original.difference(g.union_all(drains[name]).buffer(3)).length/original.length
        print(name,round(sum(b['widthKm'] for b in B.values() if b['river']==name),1),round(fraction*100,2))
        assert fraction>.995
    print('Reachable',len(seen),'land',sum(v['terrain']!='sea' for v in props.values()),'mutual borders',len(B))
    print('Terrain',dict(Counter(a['terrain'] for a in props.values())))

if __name__=='__main__':
    assert __debug__
    f=read('provinces.geojson')
    validate(f)
    for run in range(2):
        t=time.perf_counter()
        rebuilt=generate()
        assert json.loads(json.dumps(rebuilt))==f
        print('Identical regeneration',run+1,round(time.perf_counter()-t,2),'seconds')

