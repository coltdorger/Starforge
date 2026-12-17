"""Shade the public-domain height grid, with a fixed NW light."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
root=Path(__file__).parent
z=np.asarray(Image.open(root/'elevation.png'),dtype=float)-12000
tone=132-18*np.tanh(z/500)
for sigma,weight in [(.6,48),(2,35),(7,22)]:
    y,x=np.gradient(gaussian_filter(z,sigma))
    tone+=weight*np.tanh((x+y)/45)
tone+=np.random.default_rng(27).normal(0,4,tone.shape)
Image.fromarray(np.clip(tone,15,235).astype('uint8')).save(root/'shade.webp',quality=92)
