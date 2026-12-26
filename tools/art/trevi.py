"""Chapter 01 environment: Piazza di Trevi, modelled procedurally. Trevi wall is y=0 (faces +Y), palazzi wall is x=0 (faces +X)."""
import sys,random;from geo import *;from human import figure
R=random.Random(7)
def mats():
    return dict(
    trav=mat('trav','#d9c7a2',.62,var=.42,scale=1.1,bump=.35,bscale=9,streak=.35),travd=mat('travd','#a8926c',.7,var=.5,scale=1.4,bump=.5,bscale=7,streak=.4),
    marble=mat('marble','#efe6d2',.42,var=.2,scale=2.5,bump=.12,bscale=14,streak=.2),wallp=mat('wallp','#cfa679',.8,var=.3,scale=.8,bump=.2,bscale=12,streak=.4),
    rock=mat('rock','#b9a785',.75,var=.55,scale=1.3,bump=.9,bscale=5),dark=mat('dark','#14110f',.8),shade=mat('shade','#5d4a35',.8,var=.4,bump=.3),
    ochre=mat('ochre','#c9772f',.85,var=.38,scale=.7,bump=.25,bscale=14,streak=.5),terra=mat('terra','#a8482c',.85,var=.38,scale=.7,bump=.25,bscale=14,streak=.5),cream=mat('cream','#d2b483',.85,var=.35,scale=.7,bump=.25,bscale=14,streak=.5),
    shut=mat('shut','#2c4638',.6,var=.25,scale=3),shutb=mat('shutb','#4b3524',.6,var=.25,scale=3),iron=mat('iron','#15161a',.35,metal=.6),
    winlit=mat('winlit','#ffb65c',.4,emit='#ffa040',estr=1.25,var=0),windim=mat('windim','#5a3a1c',.3,emit='#ff9a3c',estr=.5),windark=mat('windark','#0c1220',.06),warm=mat('warm','#ffb868',.6,emit='#ffab55',estr=1.1),
    lamp=mat('lamp','#ffe2b0',.4,emit='#ffcf8a',estr=9),tile=mat('tile','#8c4a30',.8,var=.45,scale=3,bump=.5,bscale=6),
    awn=mat('awn','#7d1620',.7),awnw=mat('awnw','#e8dcc2',.7),wood=mat('wood','#4c2c18',.5,var=.35,scale=5),leaf=mat('leaf','#2f5a2c',.6,var=.5,scale=6),leafd=mat('leafd','#1f3f22',.6,var=.5,scale=6),pot=mat('pot','#b0592f',.8,var=.3),
    linen=mat('linen','#efe6d4',.8),green=mat('green','#1f4a34',.4,var=.15),paper=mat('paper','#e6dcc4',.9),paint=mat('paint','#3b6f94',.7,var=.9,scale=9),bronze=mat('bronze','#8a6a3a',.35,metal=.9,var=.4,scale=4),vespa=mat('vespa','#8fc0b4',.2),tire=mat('tire','#0c0c0d',.7),chrome=mat('chrome','#d5d8dd',.12,metal=1),
    fall=falls(),water=water(),cobble=cobble(),flower=mat('flower','#c22f45',.6),brass=mat('brass','#d9a544',.25,metal=1))
def cobble():
    m=mat('cobble','#5a5148',.5);nt=m.node_tree;L=nt.links.new;p=nt.nodes['Principled BSDF'];N=nt.nodes.new
    g=N('ShaderNodeNewGeometry');w=N('ShaderNodeTexNoise');w.inputs['Scale'].default_value=.55;L(g.outputs['Position'],w.inputs['Vector'])
    ad=N('ShaderNodeVectorMath');ad.operation='MULTIPLY_ADD';L(w.outputs['Color'],ad.inputs[0]);ad.inputs[1].default_value=(.7,.7,0);L(g.outputs['Position'],ad.inputs[2])
    v=N('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=3.6;v.inputs['Randomness'].default_value=.42;L(ad.outputs[0],v.inputs['Vector'])
    vc=N('ShaderNodeTexVoronoi');vc.inputs['Scale'].default_value=3.6;vc.inputs['Randomness'].default_value=.42;L(ad.outputs[0],vc.inputs['Vector'])
    e=N('ShaderNodeValToRGB');e.color_ramp.elements[0].position=.015;e.color_ramp.elements[1].position=.13;L(v.outputs['Distance'],e.inputs[0])
    hs=N('ShaderNodeSeparateColor');L(vc.outputs['Color'],hs.inputs[0])
    cr=N('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=lin('#433d3c');cr.color_ramp.elements[1].color=lin('#8a7a68');L(hs.outputs[0],cr.inputs[0])
    mx=N('ShaderNodeMix');mx.data_type='RGBA';L(e.outputs[0],mx.inputs[0]);mx.inputs[6].default_value=lin('#1c1817');L(cr.outputs[0],mx.inputs[7]);L(mx.outputs[2],p.inputs['Base Color'])
    b=N('ShaderNodeBump');b.inputs['Strength'].default_value=.55;b.inputs['Distance'].default_value=.05;L(e.outputs[0],b.inputs['Height']);L(b.outputs[0],p.inputs['Normal'])
    pn=N('ShaderNodeTexNoise');pn.inputs['Scale'].default_value=.33;pn.inputs['Detail'].default_value=4;L(g.outputs['Position'],pn.inputs['Vector'])
    r=N('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.44;r.color_ramp.elements[0].color=(.16,)*3+(1,);r.color_ramp.elements[1].position=.60;r.color_ramp.elements[1].color=(.62,)*3+(1,);L(pn.outputs['Fac'],r.inputs[0]);L(r.outputs[0],p.inputs['Roughness'])
    return m
def water():
    m=mat('water','#0b6f7a',.06);nt=m.node_tree;L=nt.links.new;p=nt.nodes['Principled BSDF'];N=nt.nodes.new
    g=N('ShaderNodeNewGeometry');n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.6;n.inputs['Detail'].default_value=3;n.inputs['Distortion'].default_value=1.2;L(g.outputs['Position'],n.inputs['Vector'])
    b=N('ShaderNodeBump');b.inputs['Strength'].default_value=.35;b.inputs['Distance'].default_value=.08;L(n.outputs['Fac'],b.inputs['Height']);L(b.outputs[0],p.inputs['Normal'])
    s=N('ShaderNodeSeparateXYZ');L(g.outputs['Position'],s.inputs[0]);r=N('ShaderNodeMapRange');r.inputs[1].default_value=9;r.inputs[2].default_value=2;L(s.outputs['Y'],r.inputs[0])
    c=N('ShaderNodeValToRGB');c.color_ramp.elements[0].color=lin('#0b4a66');c.color_ramp.elements[1].color=lin('#3fb9bb');L(r.outputs[0],c.inputs[0]);L(c.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.38
    return m
def falls():
    m=mat('fall','#e6fbff',.25,emit='#bff4f5',estr=.55);nt=m.node_tree;L=nt.links.new;p=nt.nodes['Principled BSDF'];N=nt.nodes.new
    g=N('ShaderNodeNewGeometry');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(9,9,.7);L(g.outputs['Position'],mp.inputs['Vector']);n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.3;L(mp.outputs[0],n.inputs['Vector'])
    r=N('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.38;r.color_ramp.elements[0].color=(.12,)*3+(1,);r.color_ramp.elements[1].position=.62;r.color_ramp.elements[1].color=(.92,)*3+(1,);L(n.outputs['Fac'],r.inputs[0]);L(r.outputs[0],p.inputs['Alpha']);return m
CX=14.0
def column(b,u,d,z0,z1,r,mt='trav',half=False):
    h=z1-z0;b.box(u-r*1.45,u+r*1.45,d-r*1.45,d+r*1.45,z0,z0+.18,mt)
    b.lathe(u,d,[(r*1.4,z0+.18),(r*1.42,z0+.27),(r*1.15,z0+.32),(r*1.25,z0+.40),(r*1.02,z0+.46)],mt,20)
    b.lathe(u,d,[(r*(1-.14*t**1.6),z0+.46+(h-1.46)*t) for t in[i/8 for i in range(9)]],mt,48,flute=20)
    zc=z1-1.0;b.lathe(u,d,[(r*.92,zc),(r*.98,zc+.04),(r*.9,zc+.08),(r*1.0,zc+.45),(r*1.45,zc+.84)],mt,20)
    for row,(z,rr,n) in enumerate([(zc+.10,1.02,8),(zc+.40,1.10,8)]):
        for k in range(n):
            a=TAU*(k+row*.5)/n;c,s=math.cos(a),math.sin(a);b.tube([(u+c*r*rr*.95,d+s*r*rr*.95,z),(u+c*r*rr*1.08,d+s*r*rr*1.08,z+.24),(u+c*r*rr*1.38,d+s*r*rr*1.38,z+.30)],[.055,.06,.03],mt,6,3)
    for k in range(4):
        a=PI/4+k*PI/2;b.ell((u+math.cos(a)*r*1.55,d+math.sin(a)*r*1.55,zc+.78),(.10,.10,.11),mt,8,6)
    b.box(u-r*1.55,u+r*1.55,d-r*1.55,d+r*1.55,z1-.16,z1,mt)
def pilaster(b,u,d,z0,z1,w,mt='trav'):
    b.box(u-w*1.25,u+w*1.25,0,d+.10,z0,z0+.4,mt);b.box(u-w,u+w,0,d,z0+.4,z1-.8,mt)
    for k in(-.55,0,.55): b.box(u+k*w-.05,u+k*w+.05,d,d+.05,z0+.6,z1-1.0,mt)
    b.prism([(u-w,z1-.8),(u+w,z1-.8),(u+w*1.35,z1-.15),(u-w*1.35,z1-.15)],0,d+.12,mt)
    for k in(-.7,0,.7): b.ell((u+k*w,d+.14,z1-.55),(.11,.08,.2),mt,8,6);b.ell((u+k*w*1.3,d+.16,z1-.27),(.10,.08,.12),mt,8,6)
    b.box(u-w*1.45,u+w*1.45,0,d+.2,z1-.15,z1,mt)
def cornice(b,u0,u1,d,z,h,mt='trav',dent=True):
    for k,(o,a,c) in enumerate([(.0,0,.28),(.10,.28,.5),(.02,.5,.62),(.28,.62,.8),(.40,.8,1.0)]): b.box(u0-o,u1+o,0,d+o,z+h*a,z+h*c,mt)
    if dent:
        n=int((u1-u0)/.26)
        for i in range(n): u=u0+(i+.5)*(u1-u0)/n;b.box(u-.07,u+.07,d,d+.17,z+h*.5,z+h*.62,mt)
def window(b,u,z,w,h,d,glass,ped=0,frame='trav',shut=None,sill=True,open_=1):
    b.box(u-w/2,u+w/2,d-.02,d+.015,z,z+h,glass);f=.12
    for q in(-1,1): b.box(u+q*(w/2+f/2)-f/2,u+q*(w/2+f/2)+f/2,d-.05,d+.09,z,z+h+f,frame)
    b.box(u-w/2-f,u+w/2+f,d-.05,d+.10,z+h,z+h+f,frame);b.box(u-.025,u+.025,d,d+.04,z,z+h,frame if not shut else 'wood');b.box(u-w/2,u+w/2,d,d+.04,z+h*.62,z+h*.62+.05,frame if not shut else 'wood')
    if sill: b.box(u-w/2-.22,u+w/2+.22,d-.05,d+.22,z-.14,z,frame)
    e=z+h+f
    if ped==1: b.prism([(u-w/2-.3,e+.08),(u+w/2+.3,e+.08),(u,e+.48)],d-.05,d+.24,frame);b.box(u-w/2-.32,u+w/2+.32,d-.05,d+.26,e,e+.09,frame)
    if ped==2: b.prism([(u-w/2-.3,e+.08)]+[(u-(w/2+.3)*math.cos(PI*k/10),e+.08+.38*math.sin(PI*k/10)) for k in range(1,10)]+[(u+w/2+.3,e+.08)],d-.05,d+.24,frame);b.box(u-w/2-.32,u+w/2+.32,d-.05,d+.26,e,e+.09,frame)
    if shut:
        for q in(-1,1):
            x0=u+q*(w/2+f+.02);x1=x0+q*w*.5;b.box(min(x0,x1),max(x0,x1),d,d+.07,z,z+h,shut)
            for k in range(int(h/.13)): b.box(min(x0,x1)+.05,max(x0,x1)-.05,d+.06,d+.10,z+.08+k*.13,z+.14+k*.13,shut)
MARB=dict(top='marble',leg='marble',arm='marble',shoe='marble',skin='marble',hair='marble',W=1.05)
def statue(b,at,sc,yaw,pose,**kw): s=dict(MARB);s.update(kw);return figure(b,s,pose,at,yaw,sc)
def horse(b,at,yaw,sc,rear=.5):
    base=b.map;cy,sy=math.cos(yaw),math.sin(yaw)
    b.map=lambda x,y,z:base(at[0]+(x*cy-y*sy)*sc,at[1]+(x*sy+y*cy)*sc,at[2]+z*sc)
    r=rear;q=lambda x,y,z:(x*math.cos(r)-z*math.sin(r)*.6,y,z*math.cos(r)+x*math.sin(r)+.9)
    b.tube([q(-.75,0,0),q(-.35,0,.03),q(.2,0,-.02),q(.62,0,.10)],[(.27,.30),(.27,.29),(.30,.31),(.22,.23)],'marble',14,5)
    b.tube([q(.55,0,.12),q(.80,0,.45),q(.92,0,.80)],[(.20,.24),(.13,.19),(.09,.13)],'marble',12,5);b.tube([q(.88,0,.82),q(1.10,0,.72),q(1.30,0,.55)],[(.10,.12),(.085,.09),(.06,.065)],'marble',10,4)
    for k in range(8): t=k/7;b.ell(q(.50+.34*t,0,.28+.62*t),(.10,.06,.12),'marble',7,6)
    for s in(1,-1):
        b.tube([q(.55,s*.16,-.05),q(.95,s*.18,-.05+.12*s),q(.92,s*.18,-.42+.1*s),q(1.05,s*.18,-.55+.1*s)],[.12,.075,.05,.055],'marble',8,4)
        b.tube([q(-.70,s*.17,-.05),q(-.62,s*.20,-.45),(-.95,s*.2,.42),(-.85,s*.2,.0)],[.17,.10,.06,.06],'marble',8,4);b.ell(q(.92,s*.06,.95),(.03,.025,.08),'marble',6,6)
    b.tube([q(-.98,0,.05),q(-1.25,0,-.05),q(-1.35,0,-.5)],[.06,.09,.03],'marble',8,4);b.map=base
def basin_edge(t,o=0):
    """front rim of the great basin; t 0..1 across, returns (u,d)"""
    a=PI*t;c,s=math.cos(a),math.sin(a);n=2.7
    return (-(9.0+o)*math.copysign(abs(c)**(2/n),c),1.0+(6.4+o)*abs(s)**(2/n))
def trevi(b):
    b.map=lambda u,d,z:(CX-u,d,z);b.col='main';W=10.0;Z0,Z1=3.4,9.2
    b.box(-W,-1.55,-1.2,0,0,Z1+1.1,'wallp');b.box(1.55,W,-1.2,0,0,Z1+1.1,'wallp');b.box(-1.6,1.6,-2.2,0,0,Z0-.01,'wallp');b.box(-1.6,1.6,-2.2,0,8.6,Z1+1.1,'wallp');b.box(-W,W,0,.35,0,3.1,'travd');cornice(b,-W,W,.35,3.05,.35,dent=False)
    # wings
    for s in(-1,1):
        for i,u in enumerate((5.25,8.15)):
            window(b,s*u,4.35,1.25,1.75,.02,'winlit' if (s,i)in((1,1),(-1,0)) else 'windark',1+i%2,'marble');window(b,s*u,7.25,1.15,1.1,.02,'windark' if (s,i)!=(1,0) else 'windim',0,'marble')
        for u in(3.75,6.7,9.6): pilaster(b,s*u,.32,Z0,Z1,.42)
        for k in range(9): b.box(s*5.25-.8+k*.18,s*5.25-.74+k*.18,.25,.31,4.0,4.32,'marble')
    # projecting central pavilion with triumphal arch
    P=.55;b.box(-3.6,-1.55,0,P,Z0,Z1,'trav');b.box(1.55,3.6,0,P,Z0,Z1,'trav')
    n=16;arch=[(-1.55,Z1),(-1.55,7.0)]+[(-1.55*math.cos(PI*k/n),7.0+1.55*math.sin(PI*k/n)) for k in range(1,n)]+[(1.55,7.0),(1.55,Z1)]
    for k in range(n):
        a0,a1=PI*k/n,PI*(k+1)/n;u0,u1=-1.55*math.cos(a0),-1.55*math.cos(a1);b.prism([(u0,7+1.55*math.sin(a0)),(u1,7+1.55*math.sin(a1)),(u1,Z1),(u0,Z1)],0,P,'trav')
        for r0,r1,dd in((1.55,1.80,.08),(1.80,1.92,.14)):
            b.prism([(-r0*math.cos(a0),7+r0*math.sin(a0)),(-r1*math.cos(a0),7+r1*math.sin(a0)),(-r1*math.cos(a1),7+r1*math.sin(a1)),(-r0*math.cos(a1),7+r0*math.sin(a1))],P,P+dd,'marble')
    # apse
    b.grid(lambda a,t:(1.55*math.cos(PI*a),.3-2.0*math.sin(PI*a),Z0+t*(7-Z0)),28,6,'trav');b.grid(lambda a,t:(1.55*math.cos(PI*a)*math.cos(t*PI/2),.3-2.0*math.sin(PI*a)*math.cos(t*PI/2),7+1.55*math.sin(t*PI/2)),28,14,'trav')
    for i in range(7):
        for j in range(4):
            a=PI*(i+.5)/7;t=PI/2*(j+.5)/4.6;c=(1.48*math.cos(a)*math.cos(t),.3-1.92*math.sin(a)*math.cos(t),7+1.48*math.sin(t));k=.13*math.cos(t);b.ell(c,(k,k,k),'shade',8,6)
    for u in(-1.2,-.45,.45,1.2):
        dd=.3-2.0*math.sqrt(max(0,1-(u/1.55)**2))+.25;b.lathe(u,dd,[(.13,Z0),(.12,6.5)],'marble',12);b.box(u-.2,u+.2,dd-.2,dd+.2,6.5,6.7,'marble')
    b.grid(lambda a,t:((1.42)*math.cos(PI*a),.3-1.85*math.sin(PI*a),6.7+.28*t),28,2,'marble')
    b.box(-1.55,1.55,-1.7,P,Z0-.2,Z0,'trav')
    # side niches with Abundance and Health, reliefs above
    for s in(-1,1):
        u=s*2.6;b.box(u-.52,u+.52,P-.01,P+.012,Z0+.75,6.55,'shade');
        for q in(-1,1): b.box(u+q*.60-.08,u+q*.60+.08,P,P+.14,Z0+.7,6.6,'marble')
        b.box(u-.75,u+.75,P,P+.30,Z0+.55,Z0+.75,'marble');b.box(u-.72,u+.72,P,P+.2,6.6,6.75,'marble')
        b.box(u-.68,u+.68,P,P+.10,7.05,8.55,'marble');b.box(u-.58,u+.58,P+.09,P+.115,7.15,8.45,'shade')
        for k in range(5): statue(b,(u-.42+k*.21,P+.12,7.18+(k%2)*.12),.55,PI/2+R.uniform(-.7,.7),dict(sh=(R.uniform(-.5,1.6),R.uniform(-.5,1.2)),elb=(.6,.6)),robe=.85,hairstyle='curls')
        A=statue(b,(u,P+.22,Z0+.75),1.20,PI/2,dict(sh=(.5,.9),elb=(1.1,.9),abd=(.3,.25),thigh=(.05,.2),knee=(0,.35),head=(-s*.3,0)),fem=True,hairstyle='bun',robe=.92,W=1.15,bust=.03)
        h=A['raw'][1][0]
        if s<0: b.tube([(u+.30,P+.55,Z0+1.75),(u+.36,P+.62,Z0+2.05),(u+.20,P+.62,Z0+2.45)],[.05,.12,.20],'marble',10,4);[b.ell((u+.2+R.uniform(-.15,.15),P+.62+R.uniform(-.1,.1),Z0+2.55+R.uniform(-.05,.1)),(.08,)*3,'marble',7,6) for _ in range(9)]
        else: b.tube([(u+.38,P+.45,Z0+.8),(u+.44,P+.5,Z0+1.4),(u+.30,P+.55,Z0+1.8),(u+.42,P+.55,Z0+2.2),(u+.28,P+.62,Z0+2.35)],[.05,.05,.05,.045,.06],'marble',8,6);b.lathe(u+.14,P+.66,[(.04,Z0+2.0),(.13,Z0+2.12),(.15,Z0+2.15)],'marble',12)
    for u in(-3.45,-1.88,1.88,3.45): column(b,u,P+.40,Z0,Z1,.30,'marble')
    b.box(-3.9,3.9,0,P+.75,3.0,Z0,'travd')
    # entablature + attic + balustrade
    cornice(b,-W,W,.42,Z1,1.05);cornice(b,-3.85,3.85,P+.78,Z1,1.05,'marble')
    b.box(-3.7,3.7,-1,P+.35,Z1+1.05,12.0,'trav');cornice(b,-3.7,3.7,P+.35,11.9,.38,'marble')
    b.box(-2.05,2.05,P+.35,P+.42,10.55,11.7,'marble');b.box(-1.95,1.95,P+.42,P+.43,10.62,11.63,'wallp')
    # inscription cut in rows of letters
    LET={'C':0,'L':1,'E':2,'M':3,'N':4,'S':5,'X':6,'I':7,'P':8,'O':9,'T':10,'A':11,'V':12,'Q':13,'R':14}
    for r,(txt,hh) in enumerate([('CLEMENS XII PONT MAX',.17),('AQVAM VIRGINEM',.15),('COPIA ET SALVBRITATE',.12),('ANNO DOMINI MDCCXXXV',.12)]):
        cu=bpy.data.curves.new('t','FONT');cu.body=txt;cu.size=hh*1.45;cu.extrude=.012;cu.align_x='CENTER';cu.space_character=1.12
        o=bpy.data.objects.new('t',cu);bpy.context.scene.collection.objects.link(o);o.rotation_euler=(PI/2,0,PI);o.location=(CX,P+.44,11.38-r*.225);cu.materials.append(MT['dark'])
    for u in(-3.0,-2.45,2.45,3.0): b.box(u-.16,u+.16,P+.35,P+.45,10.5,11.75,'marble')
    for i,u in enumerate((-3.2,-1.55,1.55,3.2)):
        b.box(u-.3,u+.3,P-.35,P+.4,12.28,12.6,'marble');statue(b,(u,P,12.6),.92,PI/2,dict(sh=(.3+.7*(i%2),1.2-.7*(i%2)),elb=(.9,.7),abd=(.4,.3),head=((-1)**i*.4,0)),fem=True,hairstyle='bun',robe=.92,W=1.15)
    b.ell((0,P+.1,13.05),(.62,.22,.75),'marble',18,12);b.ell((0,P+.26,13.05),(.42,.12,.52),'trav',16,10);b.lathe(0,P+.1,[(.30,13.75),(.36,13.9),(.22,14.1),(.12,14.3),(.03,14.4)],'marble',14)
    for s in(-1,1):
        b.tube([(s*.6,P+.1,12.4),(s*1.0,P+.12,13.0),(s*.95,P+.12,13.6),(s*.65,P+.12,13.9)],[(.12,.10),(.26,.08),(.18,.06),(.06,.04)],'marble',8,5)
        b.box(min(s*3.7,s*W),max(s*3.7,s*W),-.1,.25,Z1+1.05,Z1+1.2,'trav');b.box(min(s*3.7,s*W),max(s*3.7,s*W),-.1,.25,Z1+1.75,Z1+1.9,'trav')
        for k in range(19): b.lathe(s*(3.95+k*.32),.08,[(.05,Z1+1.2),(.10,Z1+1.36),(.05,Z1+1.6),(.07,Z1+1.75)],'trav',8)
    # living rock
    def env(u,d):
        w=max(0,1-(abs(u)/9.4)**3);r=2.55*math.exp(-(d/(1.5+1.5*math.exp(-(u/3.3)**2)))**2)*(.55+.55*math.exp(-(u/3.4)**2))*w;return r
    def rk(a,t):
        u=-9.4+18.8*a;d=.1+5.2*t;p=Vector((u*.9,d*.9,0));h=env(u,d)
        cell=noise.cell(Vector((u*1.1+noise.noise(p)*1.5,d*1.5+noise.noise(p*1.7)*1.2,0)));n1=noise.noise(p*1.6);n2=noise.noise(p*4+Vector((3,1,0)))
        z=h*(1+.55*n1)+.42*(cell-.3)*min(1,h*1.3)+.16*n2*min(1,h*2)+.05
        return (u+.12*n2,d+.18*n1,z if h>.09 else -.3)
    b.grid(rk,150,60,'rock',smooth=False)
    for k in range(46):
        u=R.uniform(-8.6,8.6);d=R.uniform(.6,2.6+2*math.exp(-(u/3)**2));q=R.uniform(.22,.62);b.rock((u,d,max(.1,env(u,d)*.85)),(q*1.2,q,q*.75),'rock',k*3.1,.45,14)
    # cascading bowls
    for z,d,w in((2.75,1.75,1.25),(1.95,2.75,1.95),(1.15,3.85,2.75)):
        b.grid(lambda a,t:(w*math.cos(PI*a),d-.7+(1.25)*math.sin(PI*a),z-.18+.18*t),36,3,'marble');b.grid(lambda a,t:(w*math.cos(PI*a)*t,d-.7+1.25*math.sin(PI*a)*t,z-.03),36,6,'water')
        dz=.75;b.grid(lambda a,t:(w*1.015*math.cos(PI*(.06+.88*a)),d-.7+(1.27+.16*t**.5)*math.sin(PI*(.06+.88*a)),z-.02-dz*t),40,6,'fall')
        for k in range(13): a=PI*(k+.5)/13;b.rock((w*math.cos(a)*.95,d-.75+1.1*math.sin(a),z-.55),(.35,.3,.36),'rock',k+z,.5,12)
    for s in(-1,1):
        for u,z,d in((3.9,1.45,1.9),(5.6,1.1,1.7),(7.2,.85,1.5)):
            b.grid(lambda a,t:(s*u-.45+.9*a+.05*t,d+.35*t**.5,z*(1-t)+.3*t),8,6,'fall')
    # Oceanus on his shell chariot
    b.grid(lambda a,t:(1.05*math.cos(PI*a)*(.35+.65*t),1.15+(.95*math.sin(PI*a))*(.35+.65*t)-.3,3.05+.62*t**2+.03*math.sin(a*44)*t),46,8,'marble');b.box(-.6,.6,.3,1.4,2.7,3.1,'rock')
    statue(b,(0,.85,3.12),1.62,PI/2,dict(sh=(.35,1.05),elb=(.7,.35),abd=(.45,.35),thigh=(.32,-.05),knee=(.35,0),head=(.25,.05),twist=.1),hairstyle='curls',beard='marble',W=1.18,legr=(.085,.066,.05))
    b.tube([(-.42,1.0,4.55),(-.15,1.25,4.25),(.35,1.22,4.0),(.55,1.0,3.5)],[(.10,.05),(.12,.06),(.14,.06),(.06,.04)],'marble',8,6)
    # tritons and sea horses: one calm, one restless
    horse(b,(-3.0,2.3,1.0),PI*.66,1.25,.50);horse(b,(3.0,2.3,.85),PI*.34,1.25,.22)
    statue(b,(-1.95,2.75,1.0),1.15,PI*.62,dict(sh=(1.4,.5),elb=(.5,.8),abd=(.4,.5),thigh=(.4,-.2),knee=(.4,.3),lean=.15),hairstyle='curls',W=1.2)
    statue(b,(2.0,2.8,1.0),1.15,PI*.42,dict(sh=(.6,2.0),elb=(.6,1.5),abd=(.5,.3),thigh=(-.1,.4),knee=(.2,.5),lean=-.05),hairstyle='curls',W=1.2)
    # the "Ace of Cups": the great travertine vase on the right-hand parapet
    A=ACE;b.box(A[0]-.55,A[0]+.55,A[1]-.55,A[1]+.55,0,.75,'travd');b.lathe(A[0],A[1],[(.30,.75),(.20,.95),(.34,1.12),(.62,1.4),(.70,1.75),(.60,2.0),(.42,2.12),(.50,2.22),(.52,2.3),(.40,2.3)],'trav',24)
    for k in range(10): a=TAU*k/10;b.tube([(A[0]+.42*math.cos(a),A[1]+.42*math.sin(a),1.2),(A[0]+.68*math.cos(a),A[1]+.68*math.sin(a),1.5),(A[0]+.68*math.cos(a),A[1]+.68*math.sin(a),1.8)],[.05,.08,.03],'trav',6,3)
    # basin rim, seats, water
    N=90
    for o0,o1,z0,z1,mt in((0,.5,0,.62,'marble'),(-.08,.62,.62,.76,'marble'),(.5,1.35,0,.30,'travd'),(1.35,2.0,0,.14,'travd')):
        P0=[basin_edge(i/N,o0) for i in range(N+1)];P1=[basin_edge(i/N,o1) for i in range(N+1)]
        for q0,q1 in((( P0,z1),(P1,z1)),((P1,z1),(P1,z0)),((P0,z0-.4),(P0,z1))):
            b.grid(lambda a,t:(*(q0[0] if t<.5 else q1[0])[round(a*N)],(q0[1] if t<.5 else q1[1])),N+1,2,mt,smooth=False)
    E=[basin_edge(i/N,.05) for i in range(N+1)];b.grid(lambda a,t:(E[round(a*N)][0],E[round(a*N)][1]*t,.40),N+1,24,'water')
    for k in range(120):
        a=R.uniform(.05,.95);t=R.uniform(.75,.97);e=basin_edge(a);b.lathe(e[0]*t,e[1]*t,[(.035,.405),(.035,.412)],'brass',7)
ACE=(9.1,3.4)
def palazzi(b):
    b.map=lambda u,d,z:(d,u,z);b.col='main'
    def block(u0,u1,h,wall,rows,cols,shut,ground,lit,balc=(),frame='trav'):
        b.box(u0,u1,-1,0,0,h,wall);b.box(u0,u1,0,.06,0,.9,'travd');cornice(b,u0,u1,.05,h-.5,.5,frame);b.box(u0,u1,0,.10,3.75,3.95,frame)
        for k in range(int(h/.55)):
            for e,s in((u0,1),(u1,-1)): w=.5 if k%2 else .32;b.box(min(e,e+s*w),max(e,e+s*w),0,.07,k*.55+.03,k*.55+.52,frame)
        # tiled eave
        n=int((u1-u0)/.22)
        for i in range(n): u=u0+(i+.5)*(u1-u0)/n;b.tube([(u,-1,h+.42),(u,.62,h+.02)],[.10,.10],'tile',7,1)
        for r,(z,hh) in enumerate(rows):
            for c in range(cols):
                u=u0+(c+.5)*(u1-u0)/cols;k=(r,c);g='winlit' if k in lit else('windim' if (r*3+c*5)%4==0 else 'windark');window(b,u,z,.95,hh,.02,g,1 if r==0 else 0,frame,shut)
                if k in balc:
                    b.box(u-1.15,u+1.15,0,.85,z-.28,z-.14,frame)
                    for q in range(17): b.box(u-1.1+q*.1375-.015,u-1.1+q*.1375+.015,.79,.82,z-.14,z+.70,'iron')
                    b.box(u-1.12,u+1.12,.77,.84,z+.68,z+.74,'iron')
                    for s in(-1,1): b.box(u+s*1.1-.02,u+s*1.1+.02,0,.82,z+.68,z+.74,'iron');[b.box(u+s*1.1-.015,u+s*1.1+.015,.1+q*.14,.13+q*.14,z-.14,z+.70,'iron') for q in range(6)]
                    for q in range(26): b.ell((u+R.uniform(-1.05,1.05),.80+R.uniform(-.06,.12),z+.62+R.uniform(-.55,.18)),(R.uniform(.07,.14),)*3,R.choice(['leaf','leaf','leafd','flower']),6,5)
    rows3=[(4.35,1.75),(7.0,1.45),(9.3,1.1)]
    block(-1,7.0,11.2,'ochre',rows3,3,'shut',0,{(0,1),(1,2),(2,0)},{(0,1)})
    block(7.0,14.6,9.4,'terra',rows3[:2],3,'shutb',0,{(0,0),(1,1)},{(0,2)},'trav')
    block(17.4,27.0,10.8,'cream',rows3,4,'shut',0,{(0,0),(1,2),(2,3)},{(0,1),(0,2)})
    # alley (the way out) with a vaulted archway and a glow beyond
    b.box(14.6,17.4,-9,-8.9,0,7,'shade');b.box(14.5,14.6,-9,0,0,7,'terra');b.box(17.4,17.5,-9,0,0,7,'cream');b.box(9,14.6,-9,-1,0,8.9,'tile');b.box(17.4,27,-9,-1,0,10.2,'tile');n=14
    for k in range(n):
        a0,a1=PI*k/n,PI*(k+1)/n;u0,u1=16-1.4*math.cos(a0),16-1.4*math.cos(a1);b.prism([(u0,3.4+1.2*math.sin(a0)),(u1,3.4+1.2*math.sin(a1)),(u1,5.6),(u0,5.6)],-1.4,-.35,'cream')
        b.prism([(16-1.4*math.cos(a0),3.4+1.2*math.sin(a0)),(16-1.62*math.cos(a0),3.4+1.42*math.sin(a0)),(16-1.62*math.cos(a1),3.4+1.42*math.sin(a1)),(16-1.4*math.cos(a1),3.4+1.2*math.sin(a1))],-.36,-.25,'trav')
    b.box(14.6,17.4,-1.5,-.3,5.6,5.85,'trav')
    # trattoria on the ochre block
    for u in(1.4,5.6): window(b,u,1.0,1.7,1.85,.03,'winlit',0,'wood',None);[b.ell((u-.7+q*.2,.28,.98),(.12,.12,.13),R.choice(['leaf','leafd','flower']),6,5) for q in range(8)];b.box(u-.85,u+.85,.08,.42,.72,.92,'wood')
    b.box(2.85,4.15,.0,.03,0,2.75,'warm');[b.box(q-.06,q+.06,0,.14,0,2.85,'wood') for q in(2.85,3.5,4.15)];b.box(2.75,4.25,0,.16,2.75,2.92,'wood')
    for k in range(14):
        u=.35+k*.45;b.grid(lambda a,t:(u+.45*a,.05+1.55*t,3.45-.75*t),2,2,'awn' if k%2 else 'awnw');b.prism([(u,2.70),(u+.45,2.70),(u+.45,2.48),(u+.225,2.38),(u,2.48)],1.58,1.61,'awn' if k%2 else 'awnw')
    b.box(1.6,5.4,.10,.18,3.42,3.74,'green')
    # shops on the terracotta block
    for u,w in((8.3,1.6),(10.8,1.9),(13.3,1.6)):
        n=8;b.box(u-w/2,u+w/2,.0,.03,0,2.2,'winlit' if u>10 and u<12 else 'wood');b.prism([(u-w/2,2.2)]+[(u-w/2*math.cos(PI*k/n),2.2+.62*math.sin(PI*k/n)) for k in range(1,n)]+[(u+w/2,2.2)],0,.03,'winlit' if u>10 and u<12 else 'windark')
        for q in(-1,1): b.box(u+q*(w/2+.1)-.1,u+q*(w/2+.1)+.1,0,.16,0,2.25,'trav')
        for k in range(n): a0,a1=PI*k/n,PI*(k+1)/n;r0,r1=w/2,w/2+.2;b.prism([(u-r0*math.cos(a0),2.2+.62*math.sin(a0)),(u-r1*math.cos(a0),2.2+.82*math.sin(a0)),(u-r1*math.cos(a1),2.2+.82*math.sin(a1)),(u-r0*math.cos(a1),2.2+.62*math.sin(a1))],0,.16,'trav')
        if not(10<u<12): [b.box(u-w/2+.05,u+w/2-.05,.03,.05,.12+k*.17,.16+k*.17,'shutb') for k in range(12)]
    b.box(10.0,11.6,.1,.17,3.12,3.42,'green')
    # portone on the cream block
    b.box(21.2,23.2,0,.05,0,3.1,'wood');[b.box(q,q+.38,.05,.1,.3+z,.95+z,'wood') for q in(21.3,21.75,22.27,22.72) for z in(0,.85,1.7)];[b.box(q-.14,q+.14,0,.24,0,3.2,'trav') for q in(21.1,23.3)];b.box(20.9,23.5,0,.28,3.2,3.45,'trav')
    for u in(18.6,19.9,24.6,26.0): window(b,u,1.15,.9,1.7,.03,'windim' if u<19 else 'windark',0,'trav');[b.box(u-.45+q*.15,u-.43+q*.15,.08,.12,1.15,2.85,'iron') for q in range(7)]
    # ivy
    for k in range(230):
        t=R.random()**1.4;u=7.0+R.gauss(0,.55)*(1-.4*t);z=.2+8.6*t;b.ell((u,.10+R.random()*.12,z),(R.uniform(.07,.16),)*3,R.choice(['leaf','leafd','leafd']),6,5)
    # wall lanterns
    for u in(7.3,14.2,18.0): lantern(b,u,.55,3.05)
def lantern(b,u,d,z):
    b.tube([(u,0,z+.35),(u,d*.6,z+.62),(u,d,z+.45)],[.025]*3,'iron',6,4);b.lathe(u,d,[(.05,z+.45),(.17,z+.34),(.15,z+.30)],'iron',6,smooth=False);b.lathe(u,d,[(.13,z+.30),(.09,z-.02)],'lamp',6,smooth=False);b.lathe(u,d,[(.10,z-.02),(.04,z-.09)],'iron',6,smooth=False);LAMPS.append(b.map(u,d+.12,z+.1))
LAMPS=[]
def lamppost(b,x,y):
    b.lathe(x,y,[(.30,0),(.30,.12),(.20,.18),(.22,.5),(.12,.62),(.09,.75),(.055,1.1),(.05,2.9),(.09,2.95),(.05,3.0)],'iron',14)
    b.tube([(x-.55,y+.55,3.02),(x-.28,y+.28,2.86),(x,y,3.1),(x+.28,y-.28,2.86),(x+.55,y-.55,3.02)],[.03]*5,'iron',7,5);b.lathe(x,y,[(.04,3.0),(.04,3.4)],'iron',8)
    for dx,dz in((-.55,3.02),(0,3.4),(.55,3.02)):
        X,Y=x+dx,y-dx;b.lathe(X,Y,[(.04,dz),(.10,dz+.06)],'iron',8);b.ell((X,Y,dz+.24),(.17,.17,.18),'lamp',14,10);b.lathe(X,Y,[(.12,dz+.38),(.03,dz+.50)],'iron',8)
    LAMPS.append((x,y,3.3))
def cafe(b,x,y,seed=0):
    r=random.Random(seed);b.lathe(x,y,[(.24,0),(.24,.04),(.03,.08),(.03,.70),(.42,.72),(.42,.75)],'iron',18);b.lathe(x,y,[(.44,.75),(.46,.755),(.47,.62)],'linen',18)
    b.lathe(x+.05,y-.1,[(.045,.76),(.04,.88),(.05,.9)],'lamp',8);b.lathe(x-.16,y+.1,[(.03,.76),(.008,.78),(.008,.86),(.04,.90),(.035,.98)],'chrome',8)
    for a in(r.uniform(0,1)+k*2.1 for k in range(3)):
        X,Y=x+.78*math.cos(a),y+.78*math.sin(a);c,s=math.cos(a),math.sin(a)
        for p,q in((.17,.17),(.17,-.17),(-.17,.17),(-.17,-.17)): b.tube([(X+p,Y+q,0),(X+p*.9,Y+q*.9,.45)],[.016]*2,'iron',5,1)
        b.lathe(X,Y,[(.21,.45),(.21,.49)],'wood',14);b.tube([(X+c*.19-s*.18,Y+s*.19+c*.18,.46),(X+c*.27-s*.15,Y+s*.27+c*.15,.88),(X+c*.27+s*.15,Y+s*.27-c*.15,.88),(X+c*.19+s*.18,Y+s*.19-c*.18,.46)],[.018]*4,'iron',6,5)
def umbrella(b,x,y):
    b.lathe(x,y,[(.28,0),(.28,.08),(.035,.1),(.035,2.75)],'wood',10);n=8
    for k in range(n):
        a0,a1=TAU*k/n,TAU*(k+1)/n;b.add([(x,y,2.95),(x+1.5*math.cos(a0),y+1.5*math.sin(a0),2.35),(x+1.5*math.cos(a1),y+1.5*math.sin(a1),2.35)],[(0,1,2)],'awnw' if k%2 else 'awn');b.add([(x+1.5*math.cos(a0),y+1.5*math.sin(a0),2.35),(x+1.5*math.cos(a1),y+1.5*math.sin(a1),2.35),(x+1.5*math.cos(a1),y+1.5*math.sin(a1),2.15),(x+1.5*math.cos(a0),y+1.5*math.sin(a0),2.15)],[(0,1,2,3)],'awnw' if k%2 else 'awn')
def edicola(b,x,y):
    b.box(x-1.1,x+1.1,y-.85,y+.85,0,.18,'travd');b.box(x-1.0,x+1.0,y-.75,y+.75,.18,2.35,'green')
    for z in(.5,.95,1.4,1.85):
        b.box(x+1.0,x+1.16,y-.70,y+.70,z-.04,z,'wood');b.box(x-.9,x+.9,y+.75,y+.91,z-.04,z,'wood')
        for k in range(6): c=R.choice(['paper','awn','paint','brass','linen','terra']);b.box(x+1.04,x+1.07,y-.66+k*.225,y-.47+k*.225,z,z+.30,c);b.box(x-.86+k*.3,x-.62+k*.3,y+.79,y+.82,z,z+.30,R.choice(['paper','awn','paint','brass','linen']))
    b.box(x-1.25,x+1.25,y-1.0,y+1.0,2.35,2.5,'green');b.box(x-1.27,x+1.27,y-1.02,y+1.02,2.44,2.48,'brass')
    n=12;b.lathe(x,y,[(1.25,2.5),(1.1,2.7),(.7,2.95),(.25,3.08),(.10,3.2),(.12,3.32),(.02,3.5)],'green',8,smooth=False);b.box(x+1.17,x+1.19,y-.72,y+.72,2.12,2.30,'warm');b.box(x-.92,x+.92,y+.92,y+.94,2.12,2.30,'warm')
def easel(b,x,y):
    for p in((-.3,.25),(.3,-.25),(-.25,-.25)): b.tube([(x+p[0],y+p[1],0),(x,y,1.75)],[.02]*2,'wood',6,1)
    c=(.62,.62);b.add([(x+.42,y-.18,.8),(x-.18,y+.42,.8),(x-.26,y+.34,1.55),(x+.34,y-.26,1.55)],[(0,1,2,3)],'paint');b.add([(x+.45,y-.23,.76),(x-.23,y+.45,.76),(x-.31,y+.35,1.59),(x+.35,y-.31,1.59)],[(0,1,2,3)],'linen')
def planter(b,x,y,s=1):
    b.lathe(x,y,[(.28*s,0),(.36*s,.5*s),(.42*s,.52*s),(.42*s,.62*s),(.34*s,.62*s)],'pot',16)
    for k in range(46): a=R.random()*TAU;q=R.random()**.5*.42*s;b.ell((x+q*math.cos(a),y+q*math.sin(a),(.75+R.random()*.75*(1-q/s))*s),(R.uniform(.08,.15)*s,)*3,R.choice(['leaf','leaf','leafd']),6,5)
def bench(b,x,y,along='y'):
    f=(lambda a,c:(x+c,y+a)) if along=='y' else (lambda a,c:(x+a,y+c))
    def bx(a0,a1,c0,c1,z0,z1,m): p=f(a0,c0);q=f(a1,c1);b.box(min(p[0],q[0]),max(p[0],q[0]),min(p[1],q[1]),max(p[1],q[1]),z0,z1,m)
    bx(-.9,.9,-.25,.25,.42,.52,'marble');bx(-.75,-.5,-.2,.2,0,.42,'travd');bx(.5,.75,-.2,.2,0,.42,'travd')
def vespa(b,x,y,yaw):
    base=b.map;c,s=math.cos(yaw),math.sin(yaw);b.map=lambda u,d,z:base(x+u*c-d*s,y+u*s+d*c,z)
    for u in(-.48,.52): b.grid(lambda a,t:(u+(.21-.05*abs(2*t-1))*math.cos(TAU*a),(-.05+.1*t),.21+(.21-.05*abs(2*t-1))*math.sin(TAU*a)),18,5,'tire',closed=True,caps=True);b.grid(lambda a,t:(u+.11*math.cos(TAU*a),(-.065+.13*t),.21+.11*math.sin(TAU*a)),12,2,'chrome',closed=True,caps=True)
    b.tube([(-.72,0,.42),(-.45,0,.52),(-.12,0,.45)],[(.16,.14),(.21,.20),(.12,.14)],'vespa',14,6);b.tube([(-.1,0,.24),(.15,0,.20),(.34,0,.30),(.44,0,.62),(.42,0,.92)],[(.17,.04),(.18,.04),(.19,.05),(.17,.04),(.07,.05)],'vespa',12,6,flatdir=(0,1,0))
    b.tube([(-.68,0,.72),(-.4,0,.75),(-.08,0,.70)],[(.10,.05),(.13,.06),(.09,.05)],'wood',10,4,flatdir=(0,1,0));b.tube([(.36,-.30,.98),(.44,-.1,.95),(.44,.1,.95),(.36,.30,.98)],[.025]*4,'chrome',7,4);b.ell((.50,0,.95),(.06,.07,.07),'lamp',10,8);b.ell((.53,0,.36),(.17,.08,.13),'vespa',10,8);b.map=base
PROPS=[('lamp1',16.2,11.2),('lamp2',5.6,12.6),('lamp3',22.6,17.8),('lamp4',9.6,21.6),
 ('cafe1',2.2,9.4),('cafe2',2.3,6.4),('umb1',1.95,6.05),('edicola',4.0,18.9),('easel',12.4,19.6),('plant1',.8,4.2),('plant2',.8,11.9),('plant3',1.0,18.3),('plant4',23.6,9.6),('bench1',20.2,12.6),('bench2',9.0,14.6),('vespa',2.0,13.4)]
def prop(b,name,x,y):
    k=name.rstrip('0123456789')
    dict(lamp=lamppost,umb=umbrella,edicola=edicola,easel=easel,plant=planter,bench=lambda b,x,y:bench(b,x,y,'x' if name=='bench1' else 'y'),vespa=lambda b,x,y:vespa(b,x,y,1.1),cafe=lambda b,x,y:cafe(b,x,y,int(x*10)))[k](b,x,y)
def build():
    global MT;MT=mats();b=B();trevi(b);b.map=lambda u,d,z:(u,d,z);b.col='main'
    b.add([(-10,-3,0),(60,-3,0),(60,60,0),(-10,60,0)],[(0,1,2,3)],'cobble')
    b.box(24,36,-2,-.2,0,9.5,'cream');b.map=lambda u,d,z:(26.5-u+24-24,d,z)
    b.map=lambda u,d,z:(u,d,z);window(b,25.6,4.4,1,1.7,-.18,'windark',1,'trav','shut');window(b,25.6,7,1,1.4,-.18,'winlit',0,'trav','shut');b.box(24.2,24.6,-.2,0,0,9.5,'trav');cornice(b,24,30,-.1,9.0,.5)
    palazzi(b);b.map=lambda u,d,z:(u,d,z)
    b.box(-1,0,-2,0,0,11,'ochre')
    # city beyond: stepped rooftops, lit windows and a church dome
    rr=random.Random(3)
    for side in(0,1):
        for row in range(5):
            for k in range(13):
                a=-14+k*4.3+rr.uniform(-.6,.6);q=-4.2-row*4.6;h=7.5-row*1.1+rr.uniform(-1.4,1.8);w=3.9
                if side==1 and row==0 and 12<a+2<20: continue
                f=(lambda u,d:(u,d)) if side==0 else (lambda u,d:(d,u))
                p0,p1=f(a,q-3.8),f(a+w,q);m=rr.choice(['ochre','terra','cream','wallp']);b.box(min(p0[0],p1[0]),max(p0[0],p1[0]),min(p0[1],p1[1]),max(p0[1],p1[1]),-20,h,m)
                A0,A1,D0,D1=a-.2,a+w+.2,q-4,q+.25;mid=(D0+D1)/2
                b.add([(*f(A0,D0),h),(*f(A1,D0),h),(*f(A1,D1),h),(*f(A0,D1),h),(*f(A0,mid),h+1.0),(*f(A1,mid),h+1.0)],[(0,1,5,4),(3,2,5,4),(0,4,3),(1,2,5)],'tile')
                for z in(h-1.6,h-3.2):
                    for e in(.8,2.0,3.2):
                        if rr.random()<.75:
                            p0,p1=f(a+e-.25,q),f(a+e+.25,q+.03);b.box(min(p0[0],p1[0]),max(p0[0],p1[0]),min(p0[1],p1[1]),max(p0[1],p1[1]),z,z+.8,'winlit' if rr.random()<.3 else 'windark')
    dx,dy=-13,-9;b.lathe(dx,dy,[(2.6,4),(2.6,9.4),(2.9,9.5),(2.9,9.8)],'cream',28);[b.box(dx+2.62*math.cos(k*TAU/12)-.2,dx+2.62*math.cos(k*TAU/12)+.2,dy+2.62*math.sin(k*TAU/12)-.2,dy+2.62*math.sin(k*TAU/12)+.2,7,9.4,'trav') for k in range(12)]
    b.lathe(dx,dy,[(2.7*math.cos(t*PI/2/10),9.8+3.1*math.sin(t*PI/2/10)) for t in range(10)]+[(.5,12.9),(.5,13.9),(.6,14),(.05,14.8)],'windark',28);[b.tube([(dx+2.75*math.cos(t*PI/2/9)*math.cos(k*TAU/12),dy+2.75*math.cos(t*PI/2/9)*math.sin(k*TAU/12),9.8+3.15*math.sin(t*PI/2/9)) for t in range(9)],[.07]*9,'trav',5,1) for k in range(12)]
    for n,x,y in PROPS: b.col='prop_'+n;prop(b,n,x,y)
    return b.bake(MT)
def lights():
    world('#2b4680',1.15)
    light('SUN',(0,0,9),1.0,'#8fb0ff',.05,rot=(math.radians(38),math.radians(22),0))
    W=lambda u,d,z:(CX-u,d,z);w='#ffbe78'
    for u in(-8.2,-5.2,5.2,8.2): light('SPOT',W(u,3.2,.7),900,w,.25,spot=1.35,target=W(u,0,7))
    for u in(-2.7,2.7): light('SPOT',W(u,4.6,.8),1300,w,.25,spot=1.1,target=W(u*.9,.5,7.5))
    light('SPOT',W(0,6.4,.9),2300,'#ffd6a0',.3,spot=.9,target=W(0,0,6.5));light('POINT',W(0,-.6,4.2),120,'#ffc27a',.3)
    light('SPOT',W(0,3.6,9.6),900,'#ffd9a8',.3,spot=1.5,target=W(0,.5,12))
    for u in(-6,-3,0,3,6): light('POINT',W(u,3.6+1.6*math.exp(-(u/4)**2),.7),60,'#8fe6e0',.3)
    for u in(-5,0,5): light('AREA',W(u,8.5,5.5),170,'#ffcf98',2,target=W(u*.9,2,1))
    for i,(x,y,z) in enumerate(LAMPS): light('POINT',(x,y,z-.2 if z>3.2 else z),520 if z>3.2 else 90,'#ffb566',.22)
    for u in(1.4,3.5,5.6): light('AREA',(1.0,u,2.3),45,'#ffb060',.9,target=(3,u,0))
    light('AREA',(.7,10.8,2.2),40,'#ffb060',1,target=(3,10.8,0));light('POINT',(-3.5,16,3),110,'#ffb060',.4);light('AREA',(5.6,19.2,2.6),30,'#fff0d0',.6,target=(7,19.2,0))
X0,Y0,WW,HH=-1664-64,-1220,3456,2944   # game-pixel rectangle covered by the backdrop
if __name__=='__main__':
    mode=sys.argv[1];out=sys.argv[2];scale=float(sys.argv[3]) if len(sys.argv)>3 else 1;spp=int(sys.argv[4]) if len(sys.argv)>4 else 32
    sc=reset(spp);cols=build();lights()
    if mode=='all': isocam(X0+WW/2,Y0+HH/2,WW,HH,scale);render(out+'.png')
    if mode=='crop':
        cx,cy,w,h=map(float,sys.argv[5:9]);isocam(cx,cy,w,h,scale);render(out+'.png')
    if mode=='final':
        for n,os_ in cols.items():
            if n.startswith('prop_'):
                for o in os_:o.visible_camera=False
        isocam(X0+WW/2,Y0+HH/2,WW,HH,scale);render(out+'/bg.png')
        sc.render.film_transparent=True
        for n,os_ in cols.items():
            for o in os_:o.visible_camera=False
        for o in bpy.data.objects:
            if o.type=='FONT':o.visible_camera=False
        for n,x,y in PROPS:
            for o in cols['prop_'+n]:o.visible_camera=True
            sx,sy=(y-x)*64,(x+y)*32;bpy.data.objects.remove(sc.camera);w,h=(400,400);isocam(sx,sy-130,w,h,1);render(f'{out}/prop_{n}.png')
            for o in cols['prop_'+n]:o.visible_camera=False
        # water mask: everything visible as holdout, water emissive
        em=mat('em','#ffffff',emit='#ffffff',estr=1);ef=mat('ef','#ff0000',emit='#ff0000',estr=1)
        for n,os_ in cols.items():
            for o in os_:
                if n.startswith('prop_'):o.hide_render=True;continue
                o.visible_camera=True;k=o.data.materials[0].name
                if k.startswith('water'):o.data.materials[0]=em
                elif k.startswith('fall'):o.data.materials[0]=ef
                else:o.is_holdout=True
        for o in bpy.data.objects:
            if o.type=='FONT':o.hide_render=True
        sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';sc.view_settings.look='None';bpy.data.objects.remove(sc.camera);isocam(X0+WW/2,Y0+HH/2,WW,HH,.5);render(out+'/watermask.png')
