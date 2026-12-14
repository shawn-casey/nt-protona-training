# Convert the 242 extracted states to WebP for the site: public/frames/f001.webp ...
import glob, os, re, sys
from PIL import Image
src = sys.argv[1]; out = sys.argv[2]
os.makedirs(out, exist_ok=True)
tot = 0
for f in sorted(glob.glob(os.path.join(src, 'st_*.jpg'))):
    n = int(re.search(r'st_(\d+)_', f).group(1))
    dst = os.path.join(out, f'f{n:03d}.webp')
    Image.open(f).save(dst, 'WEBP', quality=84, method=5)
    tot += os.path.getsize(dst)
print(len(os.listdir(out)), 'frames', round(tot/1e6, 1), 'MB')
