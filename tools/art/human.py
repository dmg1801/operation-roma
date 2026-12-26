"""Parametric figure used for the agents, the bystanders and the marble statues."""
import math
from mathutils import Vector, Matrix
from geo import PI,TAU
def rot(v,axis,a): return Matrix.Rotation(a,3,axis)@Vector(v)
def figure(b,spec,pose,at=(0,0,0),yaw=0,scale=1.0):
    """forward=+X, left=+Y before yaw. pose angles in radians."""
    p=dict(crouch=0,lean=0,bob=0,twist=0,hipsw=0,head=(0,0),thigh=(0,0),out=(.05,.05),knee=(0,0),sh=(0,0),abd=(.12,.12),elb=(.15,.15),inw=(0,0),toe=(0,0));p.update(pose)
    g=lambda k,d=None:spec.get(k,d)
    base=b.map;cy,sy=math.cos(yaw),math.sin(yaw)
    def M(x,y,z):
        x,y,z=x*scale,y*scale,z*scale;return base(at[0]+x*cy-y*sy,at[1]+x*sy+y*cy,at[2]+z)
    b.map=M
    fem=g('fem',False);W=g('w',1.0);hipz=.96-p['crouch']+p['bob'];hw=.085 if not fem else .08
    lo=9
    for i in(0,1):
        t=p['thigh'][i];lo=min(lo,-.45*math.cos(t)*math.cos(p['out'][i])-.43*math.cos(t-p['knee'][i]))
    if p.get('ground',True): hipz=.09+(.03 if g('heel') else 0)-lo+.02+p['bob']
    hip=Vector((0,0,hipz));
    def sp(v): # spine transform about hips
        v=rot(v,'Z',p['twist'] if v[2]>.25 else p['twist']*v[2]*4);v=rot(v,'Y',p['lean']);return hip+v
    # legs
    kn=[];an=[]
    for i,s in((0,1),(1,-1)):
        h=hip+Vector((0,s*hw,-.02));d=rot((0,0,-.45),'Y',-p['thigh'][i]);d=rot(d,'X',s*p['out'][i])
        k=h+d;d2=rot((0,0,-.43),'Y',-p['thigh'][i]+p['knee'][i]);d2=rot(d2,'X',s*p['out'][i]*.5);a=k+d2;kn.append(k);an.append(a)
        lm=g('leg');lr=g('legr',(.088,.066,.052))
        if g('bare') is None or not g('robe'): b.tube([h+Vector((0,0,.02)),h.lerp(k,.5),k,k.lerp(a,.35)+Vector((-.012,0,0)),a],[lr[0]*W,lr[0]*.93*W,lr[1]*W,lr[1]*W,lr[2]*W],lm,10,4)
        if g('boot'): b.tube([k.lerp(a,.12),k.lerp(a,.4)+Vector((-.01,0,0)),a+Vector((0,0,0))],[.062,.06,.043],g('boot'),10,4)
        # foot
        fa=-p['thigh'][i]+p['knee'][i]+p['toe'][i];f=lambda v:a+rot(v,'Y',fa)
        heel=.045 if g('heel') else 0
        b.tube([f((-.055,0,-.045+heel*.6)),f((.05,0,-.055+heel*.3)),f((.15,0,-.068))],[(.038,.042),(.046,.04),(.034,.022)],g('shoe'),10,4)
        if heel: b.tube([f((-.06,0,-.03)),f((-.06,0,-.085))],[.018,.010],g('shoe'),6,2)
    # torso loft
    if fem: prof=[(-.10,.165,.125),(0,.170,.128),(.10,.150,.112),(.21,.118,.092),(.32,.132,.108),(.42,.152,.122),(.50,.165,.098),(.56,.150,.08),(.605,.07,.058),(.64,.047,.047)]
    else: prof=[(-.13,.178,.128),(0,.172,.125),(.12,.165,.118),(.24,.172,.120),(.36,.194,.132),(.47,.212,.130),(.545,.205,.105),(.60,.115,.078),(.625,.066,.06),(.66,.054,.054)]
    if g('coat'): prof=[(-.13-g('coat'),.20,.155)]+[(-.13-g('coat')*.4,.192,.145)]+prof
    n=len(prof);bust=g('bust',0)
    def surf(th,t,off=0):
        x=min(max(t,0),1)*(n-1);i=min(int(x),n-2);f=x-i;f=f*f*(3-2*f) if False else f
        z,w,d=[prof[i][k]*(1-f)+prof[i+1][k]*f for k in range(3)]
        w=w*W+off;d=d*W+off;c,s=math.cos(th),math.sin(th);e=.86
        X=d*math.copysign(abs(c)**e,c);Y=w*math.copysign(abs(s)**e,s)
        if bust and c>0: X+=bust*math.exp(-((z-.40)/.07)**2)*(math.exp(-((Y-.065)/.055)**2)+math.exp(-((Y+.065)/.055)**2))
        if z<0: X+=(p['thigh'][0]+p['thigh'][1])*.1*(-z)*1.5
        return sp((X,Y,z))
    if g('top'): b.grid(lambda a,t:surf(TAU*a,t),28,30,g('top'),closed=True,caps=True)
    def patch(mat,z0,z1,wf,off,c=0,nn=6):
        zs=[q[0] for q in prof]
        def tt(z):
            for i in range(n-1):
                if z<=zs[i+1]: return (i+(z-zs[i])/(zs[i+1]-zs[i]))/(n-1)
            return 1
        cc=c if callable(c) else (lambda t:c)
        b.grid(lambda a,t:surf(cc(t)+(a*2-1)*wf(t),tt(z0+(z1-z0)*t),off),nn,12,mat)
    for q in g('patches',[]): patch(*q)
    # skirt
    if g('skirt'):
        L,fl=g('skirt');z0=.0
        c0=hip+Vector((0,0,.05));l,r=[(hip+Vector((0,0,-.02))).lerp(kn[i],L/.45) if L<=.45 else kn[i].lerp(an[i],(L-.45)/.43) for i in(0,1)]
        def sk(a,t):
            th=TAU*a;c,s=math.cos(th),math.sin(th);k=t**.8
            top=sp((.120*c,.158*s,.06));sd=.5+.5*max(-1,min(1,s*1.6));ctr=r.lerp(l,sd)
            rr=.095+fl*(1+.18*math.cos(th*9+g('phase',0)));bot=ctr+Vector((rr*c+g('sway',0)*-.06,rr*s*.9+(.02*s),0));q=top.lerp(bot,k);q+=Vector((c,s*.6,0))*.045*math.sin(PI*min(1,k*1.2))
            return q
        b.grid(sk,44,16,g('skirtm') or g('top'),closed=True)
    if g('robe'):
        rl=g('robe')
        def rb(a,t):
            th=TAU*a;c,s=math.cos(th),math.sin(th);z=.12-t*rl;fo=1+.10*math.sin(th*11+t*3)*t+.05*math.sin(th*5+t*6)
            q=Vector(((.135+.05*t)*c*fo+.05*t*math.sin(3*t),(.17+.05*t)*s*fo,z));return sp(q) if t<.2 else hip+q+Vector((p['lean']*0,0,0))
        b.grid(rb,64,20,g('robem') or g('top'),closed=True)
    # arms
    hands=[]
    for i,s in((0,1),(1,-1)):
        sw=(.185 if not fem else .150)*W;sh=sp((0,s*sw,.515 if not fem else .50))
        d=rot((0,0,-.285),'Y',-p['sh'][i]);d=rot(d,'X',s*p['abd'][i]);d=rot(d,'Z',p['twist']);e=sh+d
        d2=rot((0,0,-.255),'Y',-p['sh'][i]-p['elb'][i]);d2=rot(d2,'X',s*p['abd'][i]*.6);d2=rot(d2,'Z',p['twist']-s*p['inw'][i]);h=e+d2
        r=(.062,.050,.040,.033) if not fem else (.047,.038,.032,.026);r=[q*g('armw',W) for q in r]
        b.tube([sh+Vector((0,-s*.02,.012)),sh.lerp(e,.5),e,e.lerp(h,.45),h],[r[0],r[0]*.92,r[1],r[2],r[3]],g('arm'),10,4)
        if g('cuff'): b.tube([e.lerp(h,.95),e.lerp(h,1.05)],[r[3]*.95,r[3]*.95],g('cuff'),8,2)
        d3=d2.normalized();b.tube([h+d3*.02,h+d3*.07,h+d3*.13],[(.022,.030),(.026,.036),(.016,.024)],g('hand') or g('skin'),8,3);hands.append((h+d3*.08,d3))
    # head
    nk=sp((0,0,.60));hd=sp((.022,0,.775));yw,pt=p['head']
    def H(v): 
        v=rot(v,'Y',pt+p['lean']*.3);v=rot(v,'Z',yw+p['twist']*.5);return hd+v
    b.tube([nk,nk.lerp(hd,.35),hd+Vector((-.01,0,-.03))],[.052 if not fem else .042]*2+[.05 if not fem else .042],g('skin'),10,3)
    hs=g('hs',1.06)
    def hp(x,y,z,o=0):
        jaw=1-.30*max(0,-z)**1.3;X=x*(.098+o)*(1+(.05*max(0,-z) if x>0 else -.12*max(0,-z)));return H((X*hs,y*(.079+o)*jaw*hs,(z*(.128+o)-.004)*hs))
    def hgrid(f,mat,n=20,m=14):
        b.grid(lambda a,t:f(math.cos(-PI/2+PI*(.02+.96*t))*math.cos(TAU*a),math.cos(-PI/2+PI*(.02+.96*t))*math.sin(TAU*a),math.sin(-PI/2+PI*(.02+.96*t))),n,m,mat,closed=True,caps=True)
    hgrid(hp,g('skin'))
    b.tube([hp(.98,0,.12,.002),hp(1.05,0,-.08,.012),hp(.98,0,-.20,.008)],[.010,.015,.013],g('skin'),7,3)
    for s in(1,-1):
        b.tube([hp(-.05,s,.10,.004),hp(-.08,s,-.12,.004)],[.017,.012],g('skin'),6,3)
        if g('eye'):
            b.tube([hp(.90,s*.26,.05,.001),hp(.80,s*.52,.05,.001)],[(.011,.009)]*2,g('eye'),6,2)
            b.tube([hp(.92,s*.20,.20,.003),hp(.88,s*.42,.235,.003),hp(.75,s*.62,.19,.002)],[.006,.007,.004],g('brow') or g('hair'),6,2)
    if g('lip'): b.tube([hp(.93,.20,-.46,.0),hp(1.0,0,-.45,.004),hp(.93,-.20,-.46,.0)],[.005,.009,.005],g('lip'),6,3)
    hr=g('hairstyle')
    if hr:
        hm=g('hair')
        def cap(front,side,back,o,quiff=0,part=0):
            def f(x,y,z):
                # hairline: lower limit of z depends on direction
                lim=front if x>.45 else (side if x>-.15 else back)
                k=(x+.15)/.6;lim=back+(side-back)*max(0,min(1,(x+.6)/.45)) if x<-.15 else side+(front-side)*max(0,min(1,k))
                oo=o+quiff*max(0,x)*max(0,z)*1.4+part*y*max(0,z)*.5
                if z<lim: oo=-.012
                return hp(x,y,z,oo)
            hgrid(f,hm,40,30)
        if hr=='short': cap(.50,.02,-.45,.016,.030,.012)
        elif hr=='bald': cap(.9,.0,-.4,.004)
        elif hr=='grey': cap(.55,.0,-.5,.014,.01)
        elif hr=='bun': cap(.52,.05,-.55,.014,.012);b.ell(H((-.13,0,.075)),(.055,.055,.055),hm,10,8)
        elif hr=='long':
            cap(.55,-.10,-.75,.020,.016,.012);sw=g('hsway',0)
            b.tube([H((-.045,0,.085)),H((-.085,0,-.02)),H((-.095-sw*.3,0,-.15)),H((-.09-sw*.7,0,-.27)),H((-.075-sw,0,-.36))],[(.085,.06),(.108,.062),(.112,.052),(.095,.042),(.045,.025)],hm,14,5)
            for s in(1,-1):
                b.tube([H((.045,s*.050,.115)),H((.058,s*.092,.03)),H((.03,s*.105,-.08)),H((.045-sw*.4,s*.105,-.19)),H((.035-sw*.6,s*.085,-.29))],[(.018,.026),(.022,.03),(.026,.034),(.028,.034),(.012,.016)],hm,9,5)
        elif hr=='beard' or hr=='curls':
            cap(.55,-.1,-.6,.022,.02)
            for k in range(26):
                a=k*2.4;z=.95-1.5*(k/26);q=math.sqrt(max(0,1-z*z));x=q*math.cos(a)
                if x>.55 and z<.6: continue
                b.ell(hp(x,q*math.sin(a),z,.022),(.032,.032,.032),hm,7,6)
    if g('beard'):
        for k in range(16):
            y=-.8+1.6*(k%8)/7;z=-.42-.30*(k//8);b.tube([hp(.85-.3*abs(y),y*.8,z,.008),H((.10-.03*abs(y),y*.055,z*.128-.075))],[.024,.010],g('beard'),6,3)
    if g('hat'):
        b.lathe_at=None;c=H((-.005,0,.045))
        b.ell(c+Vector((0,0,.0)),(.165,.15,.012),g('hat'),20,6);b.ell(c+Vector((-.005,0,.045)),(.108,.092,.075),g('hat'),16,8)
    if g('ear'):
        for s in(1,-1): b.ell(hp(-.02,s*1.02,-.36,.012),(.010,.010,.018),g('ear'),6,6)
    if g('scarf'):
        q=sp((.0,0,.615));b.tube([q+Vector((.075*math.cos(a),.085*math.sin(a),-.01-.02*math.cos(a))) for a in [k*TAU/8 for k in range(9)]],[.026]*9,g('scarf'),8,3)
        sw=g('hsway',0);b.tube([q+Vector((.07,.05,-.02)),q+Vector((.12,.075,-.13)),q+Vector((.11-sw*.6,.085,-.26))],[(.02,.03),(.012,.036),(.008,.032)],g('scarf'),8,4)
    b.map=base
    J=dict(hands=[M(*h) for h,_ in hands],hd=M(*hd));J['raw']=hands;J['M']=M;J['H']=H;J['sp']=sp
    return J
