"""Turns the raw renders into game assets: map tiles, prop atlas, water mask, backgrounds, icons. usage: assemble.py rawdir"""
import sys,os,json,re,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
raw=sys.argv[1];O='public/assets';[os.makedirs(f'{O}/{d}',exist_ok=True) for d in('environments','backgrounds','ui')]
X0,Y0,W,H,T=-1728,-1220,3456,2944,864
LUT=[min(255,round(255*(v/255)**.86)) for v in range(256)]   # lift the shadows a little for phone screens
bg=Image.open(raw+'/bg.png').convert('RGB').point(LUT*3);assert bg.size==(W,H)
for r in range(-(-H//T)):
    for c in range(W//T): bg.crop((c*T,r*T,(c+1)*T,min(H,(r+1)*T))).save(f'{O}/environments/trevi_{c}_{r}.webp',quality=84,method=6)
sys.path.insert(0,os.path.dirname(__file__))
P=re.search(r"PROPS=\[(.*?)\]\n",open(os.path.dirname(__file__)+'/trevi.py').read(),re.S).group(1);names=re.findall(r"\('(\w+)'",P)
its=[]
for n in names:
    a=np.array(Image.open(f'{raw}/prop_{n}.png').convert('RGBA').point(LUT*3+list(range(256))));ys,xs=np.where(a[...,3]>5);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;its.append((n,a[y0:y1,x0:x1],int(x0),int(y0)))
its.sort(key=lambda t:-t[1].shape[0]);x=y=rh=0;pos=[];MW=1024
for i in its:
    h,w=i[1].shape[:2]
    if x+w+2>MW:x=0;y+=rh+2;rh=0
    pos.append((i,x,y));x+=w+2;rh=max(rh,h)
sh=np.zeros((y+rh,MW,4),np.uint8);fr={}
for (n,a,ox,oy),x,y in pos: h,w=a.shape[:2];sh[y:y+h,x:x+w]=a;fr[n]=dict(frame=dict(x=x,y=y,w=w,h=h),rotated=False,trimmed=True,spriteSourceSize=dict(x=ox,y=oy,w=w,h=h),sourceSize=dict(w=400,h=400))
Image.fromarray(sh).save(f'{O}/environments/props.webp',quality=88,method=6);json.dump(dict(frames=fr,meta=dict(image='props.webp',size=dict(w=MW,h=sh.shape[0]),scale='1')),open(f'{O}/environments/props.json','w'),separators=(',',':'))
m=np.array(Image.open(raw+'/watermask.png').convert('RGBA'));ys,xs=np.where(m[...,3]>40);x0,x1,y0,y1=int(xs.min())&~1,int(xs.max())+2,int(ys.min())&~1,int(ys.max())+2
Image.fromarray(m[y0:y1,x0:x1]).save(f'{O}/environments/water.webp',quality=80,method=6);rect=dict(x=X0+x0*2,y=Y0+y0*2,w=(x1-x0)*2,h=(y1-y0)*2);print('water',rect)
p='src/game/maps/TreviMap.ts';s=open(p).read();line='export const TREVI_WATER = { x: %d, y: %d, w: %d, h: %d };'%tuple(rect.values());s=re.sub(r'export const TREVI_WATER = .*;',line,s) if 'TREVI_WATER' in s else s.replace('/** Way out:','/** Where water.webp sits on the backdrop. Written by tools/art/assemble.py. */\n'+line+'\n/** Way out:');open(p,'w').write(s)
if os.path.exists(raw+'/city.png'):
    for n,h,q in(('city',1000,84),('duo',760,88),('lean',860,88),('car',480,88),('rail',300,86)):
        i=Image.open(f'{raw}/{n}.png').convert('RGBA')
        if n not in('rail','city'): i=i.crop(i.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox())
        if n=='city': i=i.crop((0,int(i.height*.10),i.width,i.height))
        if n=='rail': b=i.getchannel('A').getbbox();i=i.crop((0,b[1],i.width,i.height))
        i=i.resize((round(i.width*h/i.height),h),Image.LANCZOS);i.save(f'{O}/backgrounds/{n}.webp',quality=q,alpha_quality=92,method=6);print(n,i.size)
g=np.random.default_rng(1).integers(0,256,(180,180),np.uint8);Image.fromarray(np.dstack([g,g,g,np.full_like(g,255)])).convert('L').save(f'{O}/ui/grain.png')
sx,sy=lambda x,y,z=0:int((y-x)*64-X0),lambda x,y,z=0:int((x+y)*32-z*78.4-Y0)
bg.crop((sx(14,2)-520,sy(14,2,5)-300,sx(14,2)+520,sy(14,2,5)+420)).resize((640,443),Image.LANCZOS).save(f'{O}/ui/ch01.webp',quality=84)
# icon: Oceanus' arch as a gold keyhole on midnight blue
def icon(n,pad):
    s=n*4;i=Image.new('RGB',(s,s),'#0a1230');d=ImageDraw.Draw(i);k=s*(1-2*pad);o=s*pad;R=lambda a,b,c,e:(o+a*k,o+b*k,o+c*k,o+e*k)
    d.ellipse(R(.10,.10,.90,.90),fill='#e8b65a');d.ellipse(R(.15,.15,.85,.85),fill='#121c44');d.ellipse(R(.33,.24,.67,.58),fill='#f7d48e');d.rectangle(R(.33,.41,.67,.76),fill='#f7d48e')
    d.ellipse(R(.425,.34,.575,.49),fill='#121c44');d.polygon([(o+.47*k,o+.45*k),(o+.53*k,o+.45*k),(o+.57*k,o+.68*k),(o+.43*k,o+.68*k)],fill='#121c44');return i.resize((n,n),Image.LANCZOS)
os.makedirs('public/icons',exist_ok=True);icon(192,.04).save('public/icons/icon-192.png');icon(512,.04).save('public/icons/icon-512.png');icon(512,.16).save('public/icons/icon-maskable-512.png');icon(180,.06).save('public/icons/apple-touch-icon.png')
