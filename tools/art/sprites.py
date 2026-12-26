"""Renders every character animation in five directions and packs Phaser atlases (mirrored in game for the other three)."""
import sys,os,json,numpy as np,cv2;from geo import *;from human import figure;from cast import *
YAW=dict(s=45,se=90,e=135,ne=180,n=225);FW,FH,GX,GY=232,244,116,204
def cyc(n,f): return [f(TAU*i/n) for i in range(n)]
def gait(A,K,arm,elb,lean,bob=0,kb=.1,fem=False,crouch=0,back=0):
    def f(p):
        k=lambda q:kb+crouch*1.9+K*max(0,math.cos(q))**1.3
        th=lambda q:A*math.sin(q)*(1 if math.sin(q)>0 else 1-back)+crouch
        q2=p+PI;return dict(thigh=(th(p),th(q2)),knee=(k(p),k(q2)),sh=(-arm*math.sin(p)+crouch*.4,arm*math.sin(p)+crouch*.4),elb=(elb,elb),lean=lean,twist=-.10*math.sin(p)*A*2,bob=bob*(.5-.5*math.cos(2*p)),
          toe=(-.35*max(0,-math.cos(p-.6))*A,-.35*max(0,-math.cos(q2-.6))*A),head=(0,-lean*.7),out=(.02,.02) if fem else (.05,.05),_sway=.5*A*abs(math.cos(p)),_hs=.05*math.sin(2*p)*A*2+.05*A)
    return f
def anims(n):
    fem=CAST[n].get('fem',False);st=dict(thigh=(.03,-.05),knee=(.02,.10),out=(.06,.10))
    idle=[dict(st,lean=.004*math.sin(p),sh=(.05+.02*math.sin(p),.04),elb=(.2+.03*math.sin(p),.18),abd=(.13+.012*math.sin(p),.13+.012*math.sin(p)),head=(.05*math.sin(p),0),_hs=.008*math.sin(p)) for p in(0,PI/2,PI,3*PI/2)]
    if fem and n=='gozde': idle=[dict(i,sh=(.30,.03),abd=(.62,.14),elb=(.9,.2),inw=(1.45,0),thigh=(.10,-.05),knee=(.22,0)) for i in idle]     # hand on hip
    walk=cyc(8,gait(.42 if fem else .46,.50,.42,.32,.03,fem=fem));run=cyc(8,gait(.78,1.35,.85,1.45,.22,.09,.2,fem=fem,back=.1))
    sneak=cyc(8,gait(.34,.55,.22,.95,.38,crouch=.42,fem=fem))
    talk=[dict(st,sh=(.55,.1),elb=(1.1,.3),abd=(.25,.13),inw=(-.2,0),head=(.06,.05)),dict(st,sh=(.75,.35),elb=(.95,.9),abd=(.35,.25),inw=(-.35,-.2),head=(-.06,-.05)),dict(st,sh=(.45,.5),elb=(1.25,1.0),abd=(.2,.3),inw=(0,-.3),head=(.03,.08)),dict(st,sh=(.35,.1),elb=(.9,.3),abd=(.2,.14),head=(0,0))]
    exam=[dict(thigh=(1.05,.25),knee=(1.55,1.75),lean=.42,sh=(.9,.5),elb=(.7+q,.9),head=(0,.25),abd=(.1,.2)) for q in(0,.18)]
    tech=[dict(st,sh=(.55,.45+q),elb=(1.35,1.45),abd=(.12,.12),inw=(.35,.45),head=(0,.38),prop='phone') for q in(0,.08)]
    react=[dict(thigh=(.25,-.25),knee=(.35,.25),lean=-.10,sh=(.8,-.35),elb=(1.5,.9),abd=(.35,.5),head=(.1,-.05))]
    cel=[dict(st,sh=(2.5,.2),elb=(.9,.5),abd=(.2,.2),bob=.0,head=(0,-.12)),dict(st,sh=(2.7,.3),elb=(.6,.7),abd=(.15,.3),head=(.1,-.15))]
    A=list('');all5=['s','se','e','ne','n']
    if n in('diego','gozde'): return [('idle',idle,all5),('walk',walk,all5),('run',run,all5),('sneak',sneak,all5),('talk',talk,all5),('examine',exam,all5),('tech',tech,all5),('react',react,all5),('celebrate',cel,['s','se','e'])]
    if n=='ordo':
        read=[dict(st,sh=(.75,.75),elb=(.95,.95+q),abd=(.25,.25),inw=(.05,.05),head=(q,.22),prop='paper') for q in(0,.06)]
        alert=[dict(st,sh=(.1,1.45),elb=(.2,.12),abd=(.15,.1),lean=.08)]
        return [('idle',idle[:2],all5),('walk',walk,all5),('run',run,all5),('read',read,['s','se','e']),('alert',alert,all5)]
    if n=='photographer': return [('idle',[dict(st,sh=(.95,.95),elb=(1.75+q,1.75+q),abd=(.35,.35),inw=(.5,.5),head=(0,-.1+q),prop='camera') for q in(0,.05)],['s','se','e','ne','n']),('talk',talk,['s','se','e'])]
    if n=='painter': return [('idle',[dict(st,sh=(.35,1.15+q),elb=(1.2,.5),abd=(.2,.15),head=(0,.05),prop='brush') for q in(0,.12,.2,.08)],['s','se','e','ne','n']),('talk',talk,['s','se','e'])]
    if n=='waiter': return [('idle',[dict(st,sh=(.75,.05),elb=(1.55,.15),abd=(.35,.13),prop='tray',head=(q,0)) for q in(0,.08)],['s','se','e']),('talk',talk,['s','se','e'])]
    return [('idle',idle[:1],all5),('walk',walk,all5)]
def prop(b,k,J):
    if not k:return
    M=J['M'];b0=b.map;b.map=lambda x,y,z:M(x,y,z);(l,_),(r,_)=J['raw'];m=(l+r)/2
    if k=='phone': b.box(l.x+.0,l.x+.05,m.y-.05,m.y+.05,m.z+.0,m.z+.12,'black');b.box(l.x-.012,l.x+.0,m.y-.04,m.y+.04,m.z+.01,m.z+.11,'screen')
    if k=='paper':
        for s,h in((1,l),(-1,r)): b.add([(m.x+.10,0,m.z-.24),(h.x,h.y+s*.03,m.z-.24),(h.x-.03,h.y+s*.03,m.z+.27),(m.x+.07,0,m.z+.27)],[(0,1,2,3)],'paper')
        for i in range(6): b.box(m.x+.115,m.x+.12,-.03-.03*i if i%2 else .02,.0,m.z-.2+i*.07,m.z-.17+i*.07,'grey')
    if k=='camera': b.box(m.x-.02,m.x+.07,-.09,.09,m.z-.05,m.z+.07,'black');b.tube([(m.x+.07,0,m.z),(m.x+.15,0,m.z)],[.045,.05],'steel',12,2)
    if k=='brush': b.tube([tuple(r),(r.x+.16,r.y,r.z+.08)],[.008,.006],'gold',6,1);b.ell((l.x+.05,l.y,l.z+.03),(.15,.12,.012),'leather',14,5)
    if k=='tray': b.ell((l.x+.03,l.y+.02,l.z+.05),(.18,.18,.012),'steel',18,5);b.tube([(l.x+.03,l.y,l.z+.05),(l.x+.03,l.y,l.z+.2)],[.03,.03],'wine',8,2)
    b.map=b0
def pack(frames,out,name,maxw=2048):
    items=[]
    for k,im in frames.items():
        a=im[...,3];ys,xs=np.where(a>6);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;items.append((k,im[y0:y1,x0:x1],x0,y0))
    items.sort(key=lambda t:-t[1].shape[0]);x=y=rh=0;pos=[]
    for it in items:
        h,w=it[1].shape[:2]
        if x+w+2>maxw:x=0;y+=rh+2;rh=0
        pos.append((it,x,y));x+=w+2;rh=max(rh,h)
    H=y+rh;sh=np.zeros((H,maxw,4),np.uint8);fr={}
    for (k,im,ox,oy),x,y in pos:
        h,w=im.shape[:2];sh[y:y+h,x:x+w]=im;fr[k]=dict(frame=dict(x=int(x),y=int(y),w=w,h=h),rotated=False,trimmed=True,spriteSourceSize=dict(x=int(ox),y=int(oy),w=w,h=h),sourceSize=dict(w=FW,h=FH))
    from PIL import Image;Image.fromarray(cv2.cvtColor(sh,cv2.COLOR_BGRA2RGBA)).point([min(255,round(255*(v/255)**.80)) for v in range(256)]*3+list(range(256))).save(f'{out}/{name}.webp',quality=88,alpha_quality=92,method=6)
    json.dump(dict(frames=fr,meta=dict(image=name+'.webp',size=dict(w=maxw,h=H),scale='1')),open(f'{out}/{name}.json','w'),separators=(',',':'));print(name,len(fr),sh.shape,flush=True)
if __name__=='__main__':
    out=sys.argv[1];names=sys.argv[2:] or list(CAST);LIM=int(os.environ.get('LIM','0'));tmp='/tmp/r/spr';os.makedirs(tmp,exist_ok=True);os.makedirs(out,exist_ok=True)
    for n in names:
        sc=reset(20,True);m=materials();world('#5d6b8f',.8);e=light
        e('SUN',(0,0,5),2.7,'#ffd2a0',.25,rot=(math.radians(48),0,math.radians(120)))
        for z,en in((200,3.0),(75,2.3)): e('SUN',(0,0,5),en,'#b9cdfa',.15,rot=(math.radians(66),0,math.radians(z+180)))
        isocam(0,GX*0+FH/2-GY,FW,FH);sc.render.use_persistent_data=False;fr={}
        for an,poses,dirs in (anims(n) if not LIM else [(a,p[::2],['se','e'] if a!='tech' else ['s','ne']) for a,p,dd in anims(n) if 1]):
            for d in dirs:
                for i,po in enumerate(poses):
                    for o in [o for o in bpy.data.objects if o.type=='MESH']:me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
                    b=B();sp=dict(CAST[n]);sp['hsway']=po.get('_hs',0);sp['sway']=po.get('_sway',0);sp['phase']=i*.7
                    J=figure(b,sp,po,yaw=math.radians(YAW[d]));prop(b,po.get('prop'),J);b.bake(m);p=f'{tmp}/{n}.png';render(p)
                    fr[f'{an}_{d}_{i}']=cv2.imread(p,cv2.IMREAD_UNCHANGED)
        pack(fr,out,n)
