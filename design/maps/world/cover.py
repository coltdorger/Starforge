"""Refresh the categorical NASA GIBS 2024 MODIS land-cover grid."""
import concurrent.futures
from xml.etree import ElementTree
from extract import fetch, here, Image, np

def cover():
    key=fetch('https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_IGBP_Land_Cover_Type.xml','igbp.xml')
    legend=ElementTree.parse(key).findall('.//ColorMapEntry')
    colors={tuple(map(int,e.get('rgb').split(','))):int(e.get('sourceValue')) for e in legend if e.get('sourceValue','').isdigit()}
    def tile(i):
        y,x=divmod(i,10)
        url='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual/default/2024-01-01/500m/3/'
        im=Image.open(fetch(url+f'{y}/{x}.png',f'igbp24-3-{y}-{x}.png')).convert('RGBA').convert('RGB')
        rgb=np.array(im,dtype=np.uint32)
        packed=rgb[:,:,0]*65536+rgb[:,:,1]*256+rgb[:,:,2]
        values=np.zeros(packed.shape,dtype='uint8')
        for (r,g,b),code in colors.items():values[packed==r*65536+g*256+b]=code
        return values
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        values=np.array(list(pool.map(tile,range(50)))).reshape(5,10,512,512).transpose(0,2,1,3).reshape(2560,5120)
    assert len(np.unique(values))>=16
    Image.fromarray(values).save(here/'cover.png')
if __name__=='__main__':cover()
