"""Menu and epilogue artwork: Rome at night seen from a terrace. Separate transparent layers so the game can recompose them for any screen."""
import sys,random;from geo import *;from human import figure;import cast,trevi
def colosseum(b,cx,cy,k=1.0):
    A,Bb=9.4,7.8;n=44;bays=[]
    P=lambda a,o:(cx+(A+o)*math.cos(a)*k,cy+(Bb+o)*math.sin(a)*k)
    def seg(a0,a1,o0,o1,z0,z1,m):
        q=[P(a0,o0),P(a1,o0),P(a1,o1),P(a0,o1)];b.add([(*p,z0*k) for p in q]+[(*p,z1*k) for p in q],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def tier(o,z,h,arch,m='trav',only=None,win=False):
        for i in range(n):
            a0,a1=TAU*i/n,TAU*(i+1)/n;am=(a0+a1)/2
            if only and not only(am):continue
            w=(a1-a0);p=.23
            seg(a0,a0+w*p,o-.55,o,z,z+h,m);seg(a1-w*p,a1,o-.55,o,z,z+h,m)
            if arch:
                r=(.5-p);zs=z+h*.52;K=8
                for j in range(K):
                    t0,t1=PI*j/K,PI*(j+1)/K;zz=zs+.33*h*(math.sin(t0)+math.sin(t1))/2;seg(am-w*r*math.cos(t0),am-w*r*math.cos(t1),o-.55,o,zz,z+h,m)
                seg(am-w*r,am+w*r,o-1.7,o-1.5,z,z+h*.86,'glow')
            else:
                seg(a0,a1,o-.5,o-.02,z,z+h,m)
                if i%2: seg(am-w*.13,am+w*.13,o-.06,o+.01,z+h*.40,z+h*.66,'dark')
            q=P(a0,o+.10);b.lathe(q[0],q[1],[(.13*k,z*k),(.11*k,(z+h*.88)*k),(.17*k,(z+h)*k)],m,8)
            seg(a0,a1,o-.6,o+.22,z+h-.16,z+h+.10,m)
    full=lambda a:not(-1.28<((a+PI)%TAU-PI)<.35)      # the famous missing southern outer ring faces the camera on one side
    for i,(z,h,ar) in enumerate(((0,2.35,1),(2.45,2.25,1),(4.8,2.2,1),(7.1,2.3,0))): tier(0,z,h,ar,only=full)
    for z,h in((0,2.35),(2.45,2.25)): tier(-1.5,z,h,1)
    R=random.Random(2)
    for e,sg in((-1.28,1),(.35,-1)):
        for j in range(5): seg(min(e,e+sg*.05*(5-j)),max(e,e+sg*.05*(5-j)),-1.2,-.05,0,2.0*j+R.uniform(1.2,2),'trav')
    b.lathe(cx,cy,[(4.0*k,0),(5.6*k,3.2*k),(5.8*k,3.3*k)],'shade',40)
def pine(b,x,y,h,s=1,seed=0):
    r=random.Random(seed);b.tube([(x,y,0),(x+.1*s,y,h*.5),(x+.25*s,y+.1,h*.9)],[.13*s,.09*s,.06*s],'dark',7,4)
    for _ in range(26): a=r.random()*TAU;q=r.random()**.5*1.75*s;b.ell((x+.2+q*math.cos(a),y+q*math.sin(a),h+.42*s*(1-(q/1.75/s)**2)+r.uniform(-.1,.12)),(.55*s,.55*s,.24*s),'pine',9,6)
def dome(b,x,y,r,z,m='cream'):
    b.lathe(x,y,[(r,z-r*2),(r,z)],m,28);b.lathe(x,y,[(r*1.12,z),(r*1.12,z+.08*r)],m,28);b.lathe(x,y,[(r*math.cos(t*PI/2/12),z+.08*r+1.18*r*math.sin(t*PI/2/12)) for t in range(12)]+[(r*.16,z+1.24*r),(r*.16,z+1.6*r),(r*.05,z+1.7*r),(.02*r,z+2.0*r)],'lead',32)
    for k in range(16): a=TAU*k/16;b.tube([(x+1.02*r*math.cos(t*PI/2/8)*math.cos(a),y+1.02*r*math.cos(t*PI/2/8)*math.sin(a),z+.08*r+1.2*r*math.sin(t*PI/2/8)) for t in range(8)],[.03*r]*8,m,5,1);b.box(x+1.0*r*math.cos(a)-.05*r,x+1.0*r*math.cos(a)+.05*r,y+1.0*r*math.sin(a)-.05*r,y+1.0*r*math.sin(a)+.05*r,z-.8*r,z,m)
def city(b):
    r=random.Random(11)
    for row in range(12):
        y=16+row*3.4
        for k in range(30):
            x=-46+k*3.1+r.uniform(-.6,.6)+row%2*1.4
            if (x/12.5)**2+((y-27)/10.5)**2<1: continue
            if row<3 and abs(x)<13: continue
            h=r.uniform(1.5,3.4)+row*.30;w=r.uniform(1.9,3.0);m=r.choice(['ochre','terra','cream','wallp']);b.box(x,x+w,y,y+2.6,-2,h,m)
            b.add([(x-.1,y-.15,h),(x+w+.1,y-.15,h),(x+w+.1,y+2.7,h),(x-.1,y+2.7,h),(x-.1,y+1.3,h+.6),(x+w+.1,y+1.3,h+.6)],[(0,1,5,4),(3,2,5,4),(0,4,3),(1,2,5)],'tile')
            for z in range(int(h/.62)):
                for e in range(int(w/.5)):
                    q=r.random()
                    if q<.72:b.box(x+.2+e*.5,x+.40+e*.5,y-.02,y+.01,h-.55-z*.62,h-.22-z*.62,'winlit' if q<.16 else 'windark')
    for x,y,rr,z in((-17,44,2.3,6.6),(-29,36,1.3,4.6),(19,40,1.7,5.4),(31,46,1.5,5.6),(-9,50,1.1,5.6)): dome(b,x,y,rr,z)
    for x,y,h in((13,38,8.2),(-23,40,7.4),(26,33,6.6)): b.box(x-.55,x+.55,y-.55,y+.55,0,h,'cream');b.box(x-.65,x+.65,y-.65,y+.65,h*.8,h*.83,'trav');b.box(x-.65,x+.65,y-.65,y+.65,h,h+.12,'trav');b.lathe(x,y,[(.6,h+.12),(.02,h+1.2)],'tile',4,smooth=False);b.box(x-.2,x+.2,y-.57,y-.54,h*.86,h*.96,'warm')
    i=0
    for x,y,h,s in((-13.5,18,3.4,1.2),(-16.5,20,4.0,1.4),(-11.6,15.5,2.7,1.0),(13.6,17,3.2,1.2),(16.6,19,4.1,1.45),(20,17,3.1,1.1),(-22,19,3.6,1.3),(25,22,4.0,1.4),(-28,22,4.0,1.4),(11.0,14.0,2.4,.9)): i+=1;pine(b,x,y,h,s,i)
    for x,y in((-14.8,17),(15.1,16.4),(-19,19),(18.5,20.5),(22.5,18)): b.ell((x,y,1.5),(.32,.32,1.7),'pine',9,9)
    colosseum(b,0,27,1.0);b.box(-60,60,8,80,-2.2,-2,'grass');b.box(-60,60,-6,42,-.25,-.02,'travd');[b.ell((x+random.Random(x).uniform(-.8,.8),6+random.Random(x+9).uniform(0,3),.3),(1.6,1.3,random.Random(x+5).uniform(.8,1.5)),'pine',12,8) for x in range(-24,26,2)]
def body(b):
    """an original grand tourer: long bonnet, fastback roof, no badges"""
    L=4.7
    def I(x,ks):
        for (x0,v0),(x1,v1) in zip(ks,ks[1:]):
            if x<=x1: t=(x-x0)/(x1-x0);t=t*t*(3-2*t);return v0+(v1-v0)*t
        return ks[-1][1]
    top=[(0,.52),(.12,.66),(.7,.76),(2.0,.86),(3.4,.88),(4.3,.80),(4.62,.70),(4.7,.55)];wd=[(0,.60),(.15,.76),(.8,.87),(2.0,.86),(3.6,.91),(4.4,.80),(4.7,.66)];bt=[(0,.36),(.3,.16),(4.3,.16),(4.7,.38)]
    def sec(x,k=1):
        w,zt,zb=I(x,wd),I(x,top),I(x,bt);return w,zt,zb
    def f(a,t):
        x=t*L;w,zt,zb=sec(x);th=TAU*a;c,s=math.cos(th),math.sin(th);zm=(zt+zb)/2+.03;h=(zt-zb)/2;y=w*math.copysign(abs(c)**.42,c);z=zm+h*math.copysign(abs(s)**.62,s)
        arch=0
        for wx in(.86,3.72):
            d=(x-wx)
            if abs(d)<.60 and abs(c)>.3: bul=.05*math.exp(-(d/.34)**2)*math.exp(-((z-.62)/.2)**2);y+=math.copysign(bul,c)
        return (x-L/2,y,z)
    b.grid(f,72,90,'paint',closed=True,caps=True)
    def g(a,t):
        x=1.62+2.55*t;h=.44*math.sin(PI*min(1,t**.62))**.62*(1 if t<.5 else 1-.25*(t-.5));w=.70-.14*abs(t-.4);th=PI*a;c,s=math.cos(th),math.sin(th);return (x-L/2,w*math.copysign(abs(c)**.55,c)*(1-.22*s),I(x,top)-.06+(h+.05)*abs(s)**.6)
    b.grid(g,40,40,'glass')
    def rf(a,t):
        x=2.15+1.1*t;q=(x-1.62)/2.55;h=.44*math.sin(PI*min(1,q**.62))**.62*(1 if q<.5 else 1-.25*(q-.5));w=.70-.14*abs(q-.4);th=PI*(.27+.46*a);c,s=math.cos(th),math.sin(th);return (x-L/2,w*math.copysign(abs(c)**.55,c)*(1-.22*s)*1.01,I(x,top)-.06+(h+.062)*abs(s)**.6)
    b.grid(rf,20,14,'paint')
    for wx in(.86,3.72):
        for s in(1,-1):
            X,Y=wx-L/2,s*.755
            b.grid(lambda a,t:(X+(.385-.03*abs(2*t-1)**3)*math.cos(TAU*a),Y+(-.12+.24*t),.355+(.355-.03*abs(2*t-1)**3)*math.sin(TAU*a)),30,7,'tire',closed=True,caps=True)
            b.grid(lambda a,t:(X+.40*math.cos(TAU*a),s*(.905),.36+.40*math.sin(TAU*a)),30,2,'dark',closed=True)
            b.grid(lambda a,t:(X+.27*math.cos(TAU*a),s*(.915+.03*t),.355+.27*math.sin(TAU*a)),30,2,'chrome',closed=True,caps=True)
            for k in range(30): a=TAU*k/30;b.tube([(X+.05*math.cos(a),s*.96,.355+.05*math.sin(a)),(X+.25*math.cos(a+.22),s*.95,.355+.25*math.sin(a+.22))],[.007]*2,'steel',5,1)
            b.grid(lambda a,t:(X+.30*math.cos(TAU*a),s*(.925+.012*t),.355+.30*math.sin(TAU*a)),30,2,'dark',closed=True,caps=True)
            b.grid(lambda a,t:(X+(.27+.02*t)*math.cos(TAU*a),s*.95,.355+(.27+.02*t)*math.sin(TAU*a)),30,2,'chrome',closed=True);b.ell((X,s*.955,.355),(.05,.02,.05),'chrome',10,6)
    for s in(1,-1):
        b.ell((-2.24,s*.50,.60),(.11,.12,.12),'lampw',16,10);b.ell((-2.22,s*.50,.60),(.10,.145,.145),'chrome',16,10);b.ell((2.33,s*.55,.62),(.04,.12,.06),'tail',12,8)
        b.tube([(-1.9,s*.90,.52),(0,s*.925,.55),(1.9,s*.90,.55)],[.012]*3,'chrome',6,6);b.tube([(.25,s*.93,.68),(.42,s*.935,.68)],[.014]*2,'chrome',6,2);b.ell((-.45,s*.92,.98),(.05,.07,.05),'chrome',10,6)
    b.tube([(-2.32,-.62,.40),(-2.42,-.3,.40),(-2.42,.3,.40),(-2.32,.62,.40)],[.035]*4,'chrome',8,5);b.tube([(2.30,-.62,.42),(2.38,0,.42),(2.30,.62,.42)],[.035]*3,'chrome',8,5)
    for k in range(9): b.box(-2.38,-2.34,-.27+k*.066,-.25+k*.066,.44,.60,'chrome')
def car(b,yaw,at): 
    base=b.map;c,s=math.cos(yaw),math.sin(yaw);b.map=lambda x,y,z:(at[0]+x*c-y*s,at[1]+x*s+y*c,at[2]+z);body(b);b.map=base
def cam(loc,tgt,lens,w,h):
    sc=bpy.context.scene;c=bpy.data.cameras.new('c');c.lens=lens;c.clip_end=300;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);sc.camera=o;o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x=w;sc.render.resolution_y=h
def M():
    m=trevi.mats();m.update(cast.materials());m['paint']=mat('paint2','#1d4a45',.16,metal=.75,spec=.8);m['glass']=mat('glassc','#05070c',.04,spec=.8);m['lead']=mat('lead','#55707e',.5,var=.3);m['pine']=mat('pine','#1a3320',.8,var=.6,scale=4);m['grass']=mat('grass','#2a3324',.9,var=.5)
    m['glow']=mat('glow','#ff9a40',.6,emit='#ff8a30',estr=2.4);m['lampw']=mat('lampw','#fff2d0',.2,emit='#ffe2a8',estr=6);m['tail']=mat('tail','#ff2a18',.3,emit='#ff2010',estr=3);return m
if __name__=='__main__':
    what,out=sys.argv[1],sys.argv[2];q=float(sys.argv[3]) if len(sys.argv)>3 else 1;spp=int(sys.argv[4]) if len(sys.argv)>4 else 40
    sc=reset(spp,True);m=M();b=B()
    if what=='city':
        city(b);b.bake(m);world('#2a3f74',.9);light('SUN',(0,0,9),1.1,'#8fb0ff',.05,rot=(math.radians(50),math.radians(-35),0))
        for k in range(14): a=PI+PI*(k+.5)/14;light('SPOT',(13.6*math.cos(a),27+12*math.sin(a),.3),1500,'#ffab58',.4,spot=1.6,target=(8*math.cos(a),27+7*math.sin(a),5))
        light('POINT',(0,27,3),2600,'#ff9a45',1)
        for x,y,z in((-17,40,5),(19,37,4),(-29,33,3),(31,42,4)): light('POINT',(x,y,z),900,'#ffc27a',.5)
        for k in range(16): light('POINT',(random.Random(k).uniform(-34,34),13+random.Random(k+50).uniform(0,14),1.2),130,'#ffb060',.3)
        cam((0,-19,8.4),(0,27,4.6),34,int(2560*q),int(1152*q));render(out+'/city.png')
    if what in('duo','lean','car'):
        world('#3a5490',.55);C=cast.CAST
        if what=='duo':
            figure(b,C['diego'],dict(thigh=(.10,-.06),knee=(.02,.12),out=(.10,.12),sh=(.25,.18),elb=(1.35,.5),abd=(.25,.16),inw=(1.1,0),head=(-.45,0)),(0,.42,0),PI*.93);figure(b,C['gozde'],dict(thigh=(.12,-.04),knee=(.20,0),sh=(.1,.30),elb=(.15,1.0),abd=(.12,.62),inw=(0,1.45),head=(.40,0)),(0,-.42,0),-PI*.95)
        if what=='lean':
            figure(b,C['diego'],dict(lean=.36,thigh=(.02,-.10),knee=(.05,.12),sh=(.85,.75),elb=(1.0,1.1),abd=(.12,.1),inw=(.5,.4),head=(-.75,-.25)),(0,.40,0),PI);figure(b,C['gozde'],dict(lean=.30,thigh=(-.03,.14),knee=(.05,.35),sh=(.8,.8),elb=(1.0,1.0),abd=(.1,.12),inw=(.4,.5),head=(.65,-.22)),(0,-.36,0),PI)
        if what=='car': car(b,math.radians(-62),(0,0,0))
        b.bake(m);w='#ffb869'
        if what=='car': light('AREA',(-3,-4,4.5),420,w,3,target=(0,0,.4));light('AREA',(5,3,3),520,'#9fc0ff',4,target=(0,0,.5));light('AREA',(-5,3,3.5),300,'#ff9c50',3,target=(0,0,.5));cam((8.2,0,1.5),(0,0,.62),48,int(1200*q),int(560*q))
        else: light('AREA',(-4,0,2.6),520,w,2.6,target=(0,0,1.2));light('AREA',(-2,4,3),300,'#ffae5e',2,target=(0,0,1.2));light('AREA',(3.5,-3.5,3),130,'#8fb4ff',2,target=(0,0,1.2));light('AREA',(4,3,2),70,'#8fb4ff',2,target=(0,0,1.2));cam((7.6,0,1.35),(0,0,.98),70,int(760*q),int(900*q))
        render(out+f'/{what}.png')
    if what=='rail':
        # a repeating length of travertine balustrade, lit from the city behind it
        for i in range(-1,9):
            x=i*.36;b.lathe(x,0,[(.09,.12),(.09,.17),(.05,.20),(.075,.27),(.115,.37),(.10,.46),(.05,.58),(.045,.66),(.075,.70),(.09,.72),(.09,.77)],'trav',18)
        b.box(-9,9,-.16,.16,0,.12,'trav');b.box(-9,9,-.17,.17,.77,.84,'trav');b.box(-9,9,-.21,.21,.84,.93,'trav');b.bake(m);world('#3a5490',.35)
        for k in range(-3,7): light('AREA',(k*1.44,2.6,1.6),40,'#ffae5e',1.2,target=(k*1.44,0,.6))
        light('AREA',(0,-6,3),70,'#7f9fe8',6,target=(0,0,.5))
        c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=1.44;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);sc.camera=o;o.location=(1.08,-8,.49);o.rotation_euler=(PI/2,0,0);sc.render.resolution_x=720;sc.render.resolution_y=490;render(out+'/rail.png')
