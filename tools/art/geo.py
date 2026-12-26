"""Small geometry kit on top of Blender: everything is accumulated per material, then baked to meshes."""
import bpy, math, numpy as np
from mathutils import noise, Vector
PI=math.pi; TAU=2*PI
S=64*math.sqrt(2)           # pixels per metre on the camera plane
class B:
    def __init__(s): s.b={}; s.map=lambda u,d,z:(u,d,z); s.col='main'
    def add(s,vs,fs,mat,smooth=False,raw=False):
        k=(s.col,mat,smooth); V,F=s.b.setdefault(k,([],[])); o=len(V)
        V.extend([tuple(v) for v in vs] if raw else [s.map(*v) for v in vs]); F.extend([tuple(i+o for i in f) for f in fs])
    def box(s,u0,u1,d0,d1,z0,z1,mat):
        s.add([(u0,d0,z0),(u1,d0,z0),(u1,d1,z0),(u0,d1,z0),(u0,d0,z1),(u1,d0,z1),(u1,d1,z1),(u0,d1,z1)],
              [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    def prism(s,poly,d0,d1,mat):   # polygon in (u,z), extruded along d
        n=len(poly); vs=[(u,d0,z) for u,z in poly]+[(u,d1,z) for u,z in poly]
        s.add(vs,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],mat)
    def grid(s,fn,nu,nv,mat,closed=False,caps=False,smooth=True):
        vs=[fn(i/(nu if closed else nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)]
        fs=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(nu if closed else nu-1)]
        if caps: fs+=[tuple(range(nu-1,-1,-1)),tuple(range((nv-1)*nu,nv*nu))]
        s.add(vs,fs,mat,smooth)
    def lathe(s,u,d,prof,mat,n=20,a0=0,a1=TAU,smooth=True,flute=0,sq=1):
        full=abs(a1-a0-TAU)<1e-6
        def f(a,t):
            r,z=prof[min(len(prof)-1,round(t*(len(prof)-1)))]; an=a0+(a1-a0)*a
            if flute: r*=1-.07*abs(math.sin(an*flute/2))
            return (u+r*math.cos(an),d+r*math.sin(an)*sq,z)
        s.grid(f,n,len(prof),mat,closed=full,caps=full,smooth=smooth)
    def tube(s,pts,rad,mat,n=10,sub=5,flat=1.0,flatdir=None):
        """smooth tube along control points; rad per point (number or (a,b))"""
        P=[Vector(p) for p in pts]; R=[r if isinstance(r,tuple) else (r,r) for r in rad]
        Q=[];W=[]
        for i in range(len(P)-1):
            p0=P[max(i-1,0)];p1=P[i];p2=P[i+1];p3=P[min(i+2,len(P)-1)]
            for k in range(sub):
                t=k/sub;t2=t*t;t3=t2*t
                Q.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t2+(3*p1-p0-3*p2+p3)*t3))
                st=t*t*(3-2*t); W.append((R[i][0]*(1-st)+R[i+1][0]*st,R[i][1]*(1-st)+R[i+1][1]*st))
        Q.append(P[-1]);W.append(R[-1])
        # rounded ends
        d0=(Q[0]-Q[1]).normalized();d1=(Q[-1]-Q[-2]).normalized()
        q0=[Q[0]+d0*W[0][0]*.55*k for k in(.95,.6)];q1=[Q[-1]+d1*W[-1][0]*.55*k for k in(.6,.95)]
        w0=[(W[0][0]*k,W[0][1]*k) for k in(.35,.8)];w1=[(W[-1][0]*k,W[-1][1]*k) for k in(.8,.35)]
        Q=q0+Q+q1;W=w0+W+w1
        ref=Vector(flatdir) if flatdir else Vector((0.13,.99,.05))
        vs=[];m=len(Q)
        for i,q in enumerate(Q):
            t=(Q[min(i+1,m-1)]-Q[max(i-1,0)]).normalized()
            a=(ref-t*ref.dot(t));a=a.normalized() if a.length>1e-4 else Vector((1,0,0));b=t.cross(a)
            for k in range(n):
                an=TAU*k/n; vs.append(tuple(q+a*math.cos(an)*W[i][0]+b*math.sin(an)*W[i][1]))
        fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(m-1) for i in range(n)]
        fs+=[tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]
        s.add(vs,fs,mat,True)
    def ell(s,c,r,mat,n=14,m=10,fn=None):
        def f(a,t):
            th=TAU*a;ph=-PI/2+PI*min(max(t,.02),.98);v=(math.cos(ph)*math.cos(th),math.cos(ph)*math.sin(th),math.sin(ph))
            if fn: v=fn(*v)
            return (c[0]+r[0]*v[0],c[1]+r[1]*v[1],c[2]+r[2]*v[2])
        s.grid(f,n,m,mat,closed=True,caps=True)
    def rock(s,c,r,mat,seed=0,rough=.35,n=18):
        def f(x,y,z):
            k=1+rough*noise.noise(Vector((x*1.3+seed,y*1.3,z*1.3)))*1.6+rough*.5*noise.noise(Vector((x*3.4+seed,y*3.4+9,z*3.4)))
            return (x*k,y*k,z*k)
        s.ell(c,r,mat,n,n*2//3,f)
    def bake(s,mats):
        out={}
        for (col,mat,sm),(V,F) in s.b.items():
            me=bpy.data.meshes.new(f'{col}_{mat}');me.from_pydata(V,[],F);me.validate()
            if sm: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
            me.materials.append(mats[mat]);o=bpy.data.objects.new(me.name,me)
            c=bpy.data.collections.get(col)
            if not c: c=bpy.data.collections.new(col);bpy.context.scene.collection.children.link(c)
            c.objects.link(o);out.setdefault(col,[]).append(o)
        s.b={};return out
def reset(samples=48,film=False,w=0,h=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=samples;c.use_denoising=True
    c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=2;c.transparent_max_bounces=8
    c.sample_clamp_indirect=3;c.sample_clamp_direct=12;c.caustics_reflective=False;c.caustics_refractive=False
    sc.render.film_transparent=film;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.use_persistent_data=True
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
    return sc
def lin(h):
    h=h.lstrip('#');return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))+(1,)
def mat(name,col,rough=.6,metal=0,var=0,scale=1.5,bump=0,bscale=8,emit=None,estr=0,streak=0,spec=.5,sheen=0,sss=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;p=nt.nodes['Principled BSDF'];L=nt.links.new
    p.inputs['Base Color'].default_value=lin(col);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    p.inputs['Specular IOR Level'].default_value=spec
    if sheen:p.inputs['Sheen Weight'].default_value=sheen
    if sss:p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(.02,.008,.005)
    if emit:p.inputs['Emission Color'].default_value=lin(emit);p.inputs['Emission Strength'].default_value=estr
    if var or bump:
        g=nt.nodes.new('ShaderNodeNewGeometry')
        def nz(sc,det=6,src=None):
            n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det
            L(src or g.outputs['Position'],n.inputs['Vector']);return n
        if var:
            n=nz(scale);last=n.outputs['Fac']
            if streak:
                mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(3,3,.25);L(g.outputs['Position'],mp.inputs['Vector'])
                n2=nz(1.6,5,mp.outputs[0]);mx=nt.nodes.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';L(n2.outputs['Fac'],mx.inputs[0]);mx.inputs[1].default_value=streak;L(last,mx.inputs[2]);last=mx.outputs[0]
            r=nt.nodes.new('ShaderNodeValToRGB');c=lin(col);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.72+streak*.4
            r.color_ramp.elements[0].color=tuple(x*(1-var) for x in c[:3])+(1,);r.color_ramp.elements[1].color=tuple(min(1,x*(1+var*.45)) for x in c[:3])+(1,)
            L(last,r.inputs[0]);L(r.outputs[0],p.inputs['Base Color'])
        if bump:
            n=nz(bscale);b=nt.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.05;L(n.outputs['Fac'],b.inputs['Height']);L(b.outputs[0],p.inputs['Normal'])
    return m
def light(kind,loc,energy,col,size=.3,rot=None,spot=None,blend=.6,target=None):
    l=bpy.data.lights.new('l',kind);l.energy=energy;l.color=lin(col)[:3]
    if kind=='SUN':l.angle=size
    elif kind=='AREA':l.size=size
    else:l.shadow_soft_size=size
    if spot:l.spot_size=spot;l.spot_blend=blend
    o=bpy.data.objects.new('l',l);o.location=loc;bpy.context.scene.collection.objects.link(o)
    if target:o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    elif rot:o.rotation_euler=rot
    return o
def isocam(cx,cy,w,h,scale=1.0):
    """camera whose image centre is screen point (cx,cy) in game pixels: sx=(y-x)*64, sy=(x+y)*32-z*78.4"""
    sc=bpy.context.scene;cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=max(w,h)/S;cam.clip_end=400
    o=bpy.data.objects.new('c',cam);sc.collection.objects.link(o);sc.camera=o
    s=cy/64;dx=cx/128;x=s-dx;y=s+dx   # ground point under centre
    e=math.radians(30);D=90;o.location=(x+D*math.cos(e)/math.sqrt(2),y+D*math.cos(e)/math.sqrt(2),D*math.sin(e));o.rotation_euler=(math.radians(60),0,math.radians(135))
    sc.render.resolution_x=int(w*scale);sc.render.resolution_y=int(h*scale);return o
def world(col,strength):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=lin(col);b.inputs[1].default_value=strength
def render(path):
    bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
