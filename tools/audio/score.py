"""Original score and sound design for the prologue, synthesised from scratch. Output: public/assets/audio/*.mp3 and sfx.json"""
import numpy as np,json,subprocess,os,sys
from scipy.signal import lfilter,butter,fftconvolve
SR=44100;rng=np.random.default_rng(5);OUT=sys.argv[1] if len(sys.argv)>1 else 'public/assets/audio';os.makedirs(OUT,exist_ok=True)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    if not isinstance(n,str):return 440*2**((n-69)/12)
    k=N[n[0]]+n.count('#')-n[1:].count('b');return 440*2**((k+12*(int(n[-1])+1)-69)/12)
def lp(x,f,o=2):b,a=butter(o,min(f/(SR/2),.99));return lfilter(b,a,x)
def hp(x,f,o=2):b,a=butter(o,f/(SR/2),'high');return lfilter(b,a,x)
def bp(x,f0,f1,o=2):b,a=butter(o,[f0/(SR/2),f1/(SR/2)],'band');return lfilter(b,a,x)
def tt(d):return np.arange(int(d*SR))/SR
def env(t,a,d,r=.08):e=np.minimum(1,t/a);return e*np.minimum(1,np.maximum(0,(d-t)/r))
def pad(f,d,b=1.0):
    t=tt(d+.9);o=0
    for det in(-.0035,.0,.0041):
        ph=2*np.pi*f*(1+det)*t+.6*np.sin(2*np.pi*(4.6+det*90)*t)*.35+rng.random()*6
        for k in range(1,int(min(14,7000/f))):o=o+np.sin(k*ph+k)/k**(1.35/b)*np.exp(-k*f/2600/b)
    return o*env(t,.35,d+.9,.85)*.10
def trem(f,d):return pad(f,d)*(.62+.38*np.sin(2*np.pi*9.5*tt(d+.9)))
def bass(f,d):
    t=tt(min(d+.25,1.8));o=sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(1.6+k*1.5))/k**.9 for k in range(1,9));return (o+.25*bp(rng.standard_normal(len(t)),500,1800)*np.exp(-t*70))*env(t,.006,t[-1],.12)*.34
def vibes(f,d=2.2,v=1):t=tt(2.6);return (np.sin(2*np.pi*f*t)+.28*np.sin(2*np.pi*3.99*f*t)*np.exp(-t*7)+.1*np.sin(2*np.pi*10*f*t)*np.exp(-t*22))*np.exp(-t*1.5)*(1+.22*np.sin(2*np.pi*5.2*t))*env(t,.004,2.6,.3)*.17*v
def ks(f,d,bright=.5,dec=.996):
    """plucked string; synthesised at the nearest whole period, then resampled to exact pitch"""
    n=int((d+.9)*SR);L=int(SR/f);r=f*(L+.5)/SR;m=int(n*r)+4;x=np.zeros(m);e=lp(rng.uniform(-1,1,L),900+6000*bright,1);x[:L]=e-e.mean()
    a=np.zeros(L+2);a[0]=1;a[L]=a[L+1]=-dec*.5;y=np.interp(np.arange(n)*r,np.arange(m),lfilter([1],a,x));t=np.arange(n)/SR;return y*env(t,.001,d+.9,.5)*.55
def guitar(f,d):
    y=ks(f,d,.55,.9975);t=np.arange(len(y))/SR;y=y*(1+.28*np.sin(2*np.pi*5.8*t));return np.tanh(y*1.5)*.42
def mandolin(f,d):
    n=int((d+.6)*SR);o=np.zeros(n);k=0
    while k*.078<d: 
        s=ks(f,.10,.9,.990)[:int(.5*SR)]*(.5+.5*rng.random());i=int(k*.078*SR);m=min(len(s),n-i);o[i:i+m]+=s[:m];k+=1
    return o*env(np.arange(n)/SR,.12,d+.6,.4)*.30
def brass(f,d,mute=1):
    t=tt(d+.18);vib=1+.004*np.sin(2*np.pi*5.4*t)*np.minimum(1,t/.4);ph=2*np.pi*np.cumsum(f*vib)/SR;e=env(t,.035,d+.18,.14)*(.75+.25*np.exp(-t*3));o=sum(np.sin(k*ph)/k**(.75)*np.clip(e*1.5-k*.035,0,1) for k in range(1,16));return (bp(o,700,2600)*1.1+o*.12 if mute else lp(o,3400))*e*.13
def piano(f,d,v=1):t=tt(d+1.4);o=sum(np.sin(2*np.pi*f*k*np.sqrt(1+.0004*k*k)*t)*np.exp(-t*(.8+k*.55+f/900))/k**1.25 for k in range(1,11));return o*env(t,.003,d+1.4,1.0)*.26*v
def flute(f,d):t=tt(d+.25);ph=2*np.pi*f*t+.18*np.sin(2*np.pi*5*t)*np.minimum(1,t/.5);return (np.sin(ph)+.22*np.sin(2*ph)+.07*np.sin(3*ph)+.03*bp(rng.standard_normal(len(t)),1500,4500))*env(t,.09,d+.25,.22)*.17
def kick(v=1):t=tt(.35);return np.sin(2*np.pi*(48*t+26*(1-np.exp(-t*28))/28*2.6))*np.exp(-t*11)*.8*v
def brush(v=1,d=.22):t=tt(d);return bp(rng.standard_normal(len(t)),1800,8500)*np.sin(np.pi*np.minimum(1,t/d))**1.4*.12*v
def ride(v=1):t=tt(.7);return hp(sum(np.sin(2*np.pi*fr*t+i) for i,fr in enumerate((3120,4210,5380,6890,8240)))*.12+rng.standard_normal(len(t))*.25,3000)*np.exp(-t*8)*.075*v
def snare(v=1):t=tt(.24);return (bp(rng.standard_normal(len(t)),900,7500)*np.exp(-t*19)*.42+np.sin(2*np.pi*190*t)*np.exp(-t*26)*.4)*v
def rim(v=1):t=tt(.08);return (np.sin(2*np.pi*1750*t)+np.sin(2*np.pi*840*t))*np.exp(-t*85)*.22*v
def timp(f,v=1):t=tt(1.6);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*1.5*f*t)*np.exp(-t*4)+.3*np.sin(2*np.pi*1.99*f*t)*np.exp(-t*6))*np.exp(-t*2.6)*.5*v
class Mix:
    def __init__(s,bpm,beats,tail=5):s.q=60/bpm;s.L=int(round(beats*s.q*SR));s.dry=np.zeros((s.L+tail*SR,2));s.wet=np.zeros_like(s.dry)
    def put(s,beat,x,g=1,pan=0,rv=.25):
        i=int(beat*s.q*SR);m=min(len(x),len(s.dry)-i)
        if m<=0:return
        st=np.stack([x[:m]*np.cos((pan+1)*np.pi/4),x[:m]*np.sin((pan+1)*np.pi/4)],1)*g;s.dry[i:i+m]+=st;s.wet[i:i+m]+=st*rv
    def out(s,loop=True,rt=2.2,peak=.82):
        t=np.arange(int(rt*SR))/SR;ir=np.stack([lp(rng.standard_normal(len(t)),5200)*np.exp(-t*6.9/rt)*np.minimum(1,t/.012) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([fftconvolve(hp(s.wet[:,c],160),ir[:,c]) for c in(0,1)],1);y=np.zeros((max(len(w),len(s.dry)),2));y[:len(s.dry)]+=s.dry;y[:len(w)]+=w*1.0
        if loop:
            z=np.zeros((s.L,2))
            for i in range(0,len(y),s.L):seg=y[i:i+s.L];z[:len(seg)]+=seg
            y=z
        y=np.tanh(y*1.15/max(.3,np.percentile(np.abs(y),99.6))*.8);return y/np.abs(y).max()*peak
def write(name,y,br='96k'):
    import wave;p='/tmp/r/'+name+'.wav'
    with wave.open(p,'wb') as w:w.setnchannels(y.shape[1] if y.ndim>1 else 1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-c:a','libmp3lame','-b:a',br,f'{OUT}/{name}.mp3'],check=True)
LOOPS={}
def loop(name,m,**k):
    y=m.out(**k);g=int(.25*SR);LOOPS[name]=dict(start=.12,len=round(m.L/SR,5));write(name,np.concatenate([y[-g//2:],y,y[:g]]));print(name,round(m.L/SR,1),'s',flush=True)
CH={'Dm9':['D3','A3','C4','F4','E4'],'Bbmaj':['Bb2','F3','A3','D4','C4'],'Gm9':['G2','Bb3','D4','F4','A4'],'A7b9':['A2','G3','C#4','E4','Bb4'],'Fmaj':['F2','C4','E4','G4','A3'],'CE':['E2','C4','G3','D4','G4'],'Eb':['Eb2','Bb3','D4','G4','F4'],'Asus':['A2','D4','E4','G3','A4'],'Dm':['D2','A3','D4','F4','A4'],
    'C':['C3','E4','G3','B3','D4'],'Am7':['A2','C4','E4','G4','B3'],'Bb6':['Bb2','D4','F4','G4','C4'],'Gm7':['G2','Bb3','D4','F4','A3'],'C9':['C3','Bb3','E4','D4','G4']}
PR=['Dm9','Bbmaj','Gm9','A7b9','Dm9','Fmaj','Eb','A7b9']
# the Roma theme: a rising fourth, a sigh, a turn. (beat offset, note, length)
THEME=[(0,'A3',1),(1,'D4',1),(2,'E4',.5),(2.5,'F4',1.5),(4,'A4',1.5),(5.5,'G4',.5),(6,'F4',1),(7,'D4',1),(8,'Bb4',2),(10,'A4',1),(11,'G4',1),(12,'C#5',1.5),(13.5,'Bb4',.5),(14,'A4',2),
       (16,'A3',1),(17,'D4',1),(18,'E4',.5),(18.5,'F4',1.5),(20,'C5',1.5),(21.5,'A4',.5),(22,'G4',1),(23,'F4',1),(24,'G4',1.5),(25.5,'Bb4',.5),(26,'D5',2),(28,'C#5',2),(30,'E4',1),(31,'C#4',1)]
def up(n,o):return n[:-1]+str(int(n[-1])+o)
def menu():
    m=Mix(78,64)
    for b in range(16):
        c=CH[PR[b%8]];B=b*4
        for n in c[1:4]:m.put(B,pad(hz(n),4*m.q),.62,rng.uniform(-.6,.6),.5)
        if b>=8:m.put(B,pad(hz(up(c[3],1)),4*m.q),.40,.3,.6)
        r=c[0];m.put(B,bass(hz(r if hz(r)<120 else up(r,-1)),2*m.q),1.0,0,.08);m.put(B+2.5,bass(hz(c[1] if hz(c[1])<200 else up(c[1],-1)),.5*m.q),.6,0,.08);m.put(B+3,bass(hz(r if hz(r)<120 else up(r,-1)),m.q),.7,0,.08)
        for i,k in enumerate((0,.5,1,1.5,2,2.5,3,3.5)):m.put(B+k,vibes(hz(up(c[1+(i*2+b)%4],1))),.34 if i%2 else .46,.45*(-1)**i,.5)
        if b>=4:
            for k in range(4):m.put(B+k,brush(1 if k%2 else .6,.3),.8,-.25,.2);m.put(B+k,ride(.8),.7,.35,.2);m.put(B+k+.66,ride(.45),.7,.35,.2)
            m.put(B,kick(.5),.8)
    for o,n,l in THEME:
        m.put(o,guitar(hz(n),l*m.q),.95,-.12,.5);m.put(32+o,pad(hz(up(n,1)),l*m.q,1.25),1.25,.1,.6);m.put(32+o,guitar(hz(n),l*m.q),.55,-.2,.5)
        if o%8==4:m.put(32+o,brass(hz(n),l*m.q),.5,.35,.5)
    m.put(0,timp(73.4,.6),.8);m.put(32,timp(73.4,.9),.9);loop('menu',m)
def explore():
    m=Mix(96,64);pr=['Dm9','Dm9','Gm9','A7b9','Dm9','Bbmaj','Eb','A7b9']
    walk={'Dm9':['D2','F2','A2','C3'],'Gm9':['G2','A2','Bb2','D2'],'A7b9':['A2','G2','E2','C#2'],'Bbmaj':['Bb2','A2','F2','D2'],'Eb':['Eb2','G2','Bb2','A2']}
    for b in range(16):
        n=pr[b%8];c=CH[n];B=b*4
        for k,x in enumerate(walk[n]):m.put(B+k,bass(hz(x),m.q*.95),.9 if k%2==0 else .72,0,.07)
        if b%4==3:m.put(B+3.66,bass(hz('E2'),.3),.5)
        for k in range(4):m.put(B+k,brush(1 if k%2 else .55,.26),.8,-.3,.15);m.put(B+k,ride(.7),.55,.4,.15);(k%2) and m.put(B+k+.66,ride(.5),.55,.4,.15)
        for k in((.66,2.66) if b%2 else (1.66,)):
            for i,x in enumerate(c[1:5]):m.put(B+k,vibes(hz(x),v=.8),.42,-.2+.15*i,.45)
        if b%4>=2:
            for x in c[2:4]:m.put(B,pad(hz(x),4*m.q),.32,rng.uniform(-.7,.7),.6)
    L=[(1.66,'A4',.34),(2,'C5',.66),(2.66,'D5',.34),(3,'F4',1.6),(9.66,'G4',.34),(10,'Bb4',.66),(10.66,'A4',1.6),(17.66,'E5',.34),(18,'D5',.66),(18.66,'C5',.34),(19,'A4',1.8),(26,'G4',.66),(26.66,'F4',.34),(27,'Eb4',1),(28.66,'C#4',.5),(29.33,'E4',.4),(30,'A3',1.5)]
    for o,n,l in L:m.put(o,brass(hz(n),l*m.q),.62,.2,.55);m.put(32+o,flute(hz(n),l*m.q),.6,-.3,.6)
    loop('explore',m)
def suspense():
    m=Mix(72,48)
    for b in range(12):
        B=b*4;c=[['D2','Eb4','A4'],['D2','E4','Bb4'],['C#2','F4','B4'],['D2','E4','A4']][b%4]
        for k in range(8):m.put(B+k*.5,bass(hz(c[0]),.3)*(1 if k in(0,3,6) else .45),.9,0,.1);m.put(B+k*.5,rim(.5 if k%2 else .9),.35,.5*(-1)**k,.5)
        for x in c[1:]:m.put(B,trem(hz(x),4*m.q),.55,rng.uniform(-.7,.7),.6)
        if b%2==0:m.put(B+2,piano(hz('D2'),2),.9,-.2,.6);m.put(B+2.5,piano(hz('Ab2'),1.5),.5,-.2,.6)
        if b%4==3:
            for i,x in enumerate(['A4','Bb4','C#5','E5']):m.put(B+2+i*.5,vibes(hz(x)),.6,.4,.7)
        if b%4==0:m.put(B,timp(73.4,.8),.8,0,.4)
    loop('suspense',m)
def action():
    m=Mix(152,96);R=['D2','D2','F2','G2','Bb1','C2','Eb2','A1']*3;Q=['Dm','Dm','Fmaj','Gm9','Bbmaj','CE','Eb','A7b9']*3
    for b in range(24):
        B=b*4;r=R[b];c=CH[Q[b]];h=hz(r)
        for k,(mu,v) in enumerate([(1,1),(1,.5),(2,.8),(1,.5),(1.5,.85),(1,.5),(2,.7),(1.78,.7)]):m.put(B+k*.5,bass(h*mu,.24),1.0*v,0,.05)
        m.put(B,kick(1));m.put(B+1.5,kick(.7));m.put(B+2.5,kick(.8));m.put(B+1,snare(.8),.8,-.1,.2);m.put(B+3,snare(1),.8,-.1,.2)
        for k in range(8):m.put(B+k*.5,ride(1 if k%2==0 else .6),.8,.4,.1)
        if b%4==3:[m.put(B+3+k*.25,snare(.4+.15*k),.7,.1,.2) for k in range(4)]
        if b>=4:
            for k,l in((0,.4),(1.5,.3),(3,.25)):
                if (b+int(k))%3!=2:
                    for x in c[1:4]:m.put(B+k,brass(hz(x),l*m.q*1.2,0),.62,rng.uniform(-.4,.4),.3)
        if b>=8:
            for k in range(16):m.put(B+k*.25,pad(hz(up(c[1+[0,2,1,3][k%4]],1)),.02)[:int(.28*SR)]*np.exp(-tt(.28)*9)*3.2,.33,.5*np.sin(k),.25)
    for o,n,l in THEME:m.put(32+o*2,brass(hz(up(n,0)),l*2*m.q*.92,0),.75,-.1,.35);m.put(32+o*2,guitar(hz(n),l*2*m.q),.8,.2,.3)
    loop('action',m,rt=1.4)
def romance():
    m=Mix(69,48);P=['Fmaj','Am7','Bb6','C9','Fmaj','Am7','Gm7','C9','Bb6','C','Am7','Dm9','Gm7','C9','Fmaj','Fmaj']
    T=[(0,'C4',1),(1,'F4',1),(2,'G4',.5),(2.5,'A4',2.5),(5,'C5',1),(6,'Bb4',1.5),(7.5,'A4',.5),(8,'F4',1),(9,'G4',3),(12,'C4',1),(13,'F4',1),(14,'G4',.5),(14.5,'A4',2),(16.5,'E5',1.5),(18,'D5',2),(20,'C5',1),(21,'Bb4',1.5),(22.5,'G4',1.5),(24,'D5',2),(26,'F5',1),(27,'E5',1.5),(28.5,'D5',.5),(29,'G4',1),(30,'C5',2),(32,'A4',1),(33,'F4',3),(36,'Bb4',1),(37,'A4',1),(38,'G4',1),(39,'E4',1.5),(40.5,'G4',1.5),(42,'F4',5)]
    for b,n in enumerate(P):
        c=CH[n];B=b*3;m.put(B,piano(hz(c[0]),2*m.q),.7,-.15,.4)
        for k,x in((.5,c[1]),(1,c[2]),(1.5,c[3]),(2,c[4]),(2.5,c[2])):m.put(B+k,piano(hz(x),m.q,.7),.5,.1*k-.1,.45)
        for x in c[1:4]:m.put(B,pad(hz(x),3*m.q),.45 if b>3 else .25,rng.uniform(-.7,.7),.6)
    for o,n,l in T:m.put(o,(mandolin if o<24 else pad)(hz(up(n,1) if o<24 else up(n,1)),l*m.q),.9 if o<24 else 1.1,.2,.6);o>=24 and m.put(o,flute(hz(n),l*m.q),.5,-.2,.6)
    loop('romance',m,rt=2.8)
def fanfare():
    m=Mix(84,8,4)
    for o,n,l in((0,'A3',.5),(.5,'D4',.5),(1,'E4',.5),(1.5,'F4',1),(2.5,'A4',.5),(3,'D5',4)):m.put(o,brass(hz(n),l*m.q,0),.9,0,.5);m.put(o,guitar(hz(n),l*m.q),.6,-.3,.5)
    for x in('D3','A3','D4','F#4','A4'):m.put(3,pad(hz(x),4*m.q),.9,rng.uniform(-.6,.6),.6)
    m.put(3,timp(73.4,1),1);m.put(3,ride(2),1);[m.put(3.5+i*.5,vibes(hz(x)),.6,.3,.6) for i,x in enumerate(('A5','F#5','D5','E5','A4'))];write('complete',m.out(loop=False)[:int(8.5*SR)])
def ambience():
    n=10*SR;w=rng.standard_normal((n+SR,2));y=np.stack([bp(w[:,c],350,3800,1)*.5+bp(w[:,c],90,300,1)*.5+hp(w[:,c],4200,1)*.10 for c in(0,1)],1)[SR//2:]
    for _ in range(420):
        t=tt(.05);f=rng.uniform(500,1900);i=rng.integers(0,n-len(t));y[i:i+len(t)]+=(np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*90)*rng.uniform(.1,.5))[:,None]*rng.random(2)
    k=SR//2;z=y[:n].copy();f=np.linspace(0,1,k)[:,None];z[:k]=z[:k]*np.sqrt(f)+y[n:n+k]*np.sqrt(1-f);z=z/np.abs(z).max()*.7;LOOPS['fountain']=dict(start=.12,len=10.0);g=int(.25*SR);write('fountain',np.concatenate([z[-g//2:],z,z[:g]]),'64k')
def sfx():
    S={};t=tt
    for i in range(4):
        x=t(.13);S[f'step{i}']=(lp(rng.standard_normal(len(x)),900+i*160)*np.exp(-x*48)*.9+bp(rng.standard_normal(len(x)),2200,5200)*np.exp(-x*90)*.35)*.6
        S[f'heel{i}']=(np.sin(2*np.pi*(1150+i*70)*x)*np.exp(-x*110)*.35+bp(rng.standard_normal(len(x)),1500,5200)*np.exp(-x*85)*.7)*.45
    x=t(.09);S['hover']=np.sin(2*np.pi*1320*x)*np.exp(-x*60)*.22
    x=t(.5);S['select']=(np.sin(2*np.pi*587*x)*np.exp(-x*9)+np.sin(2*np.pi*880*x)*np.exp(-x*9)*(x>.07)+.3*np.sin(2*np.pi*1760*x)*np.exp(-x*16))*.28;S['back']=(np.sin(2*np.pi*659*x)*np.exp(-x*12)+np.sin(2*np.pi*440*x)*np.exp(-x*10)*(x>.07))*.26
    for nm,f in(('blipD',165),('blipG',300),('blipO',215)):
        x=t(.055);S[nm]=lp(np.sign(np.sin(2*np.pi*f*x))*.4+np.sin(2*np.pi*f*2*x)*.4,1500)*np.sin(np.pi*x/x[-1])*.35
    x=t(1.3);S['coin']=sum(np.sin(2*np.pi*f*x)*np.exp(-x*d)*a for f,d,a in((3520,5,.3),(5274,7,.25),(7900,11,.15)))*.8;S['plip']=np.sin(2*np.pi*(420*x+900*x*x*(x<.1)))*np.exp(-x*22)*.6
    x=t(.42);S['stone']=lp(rng.standard_normal(len(x)),700)*np.sin(np.pi*x/x[-1])*(1+.5*np.sin(2*np.pi*31*x))*1.4;x=t(.14);S['click']=(np.sin(2*np.pi*2100*x)*np.exp(-x*70)+np.sin(2*np.pi*620*x)*np.exp(-x*55))*.5
    m=np.zeros(int(2.8*SR))
    for i,n in enumerate(('D4','A4','D5','F#5','A5')):v=vibes(hz(n));a=int(i*.11*SR);k=min(len(v),len(m)-a);m[a:a+k]+=v[:k]*1.6
    p=pad(hz('D3'),1.5)+pad(hz('A3'),1.5)+pad(hz('F#4'),1.5);m[:len(p)]+=p*.8;S['unlock']=m*.7
    x=t(.9);S['alert']=sum(np.pad(q,(0,max(0,len(x)-len(q))))[:len(x)] for q in(brass(hz('D5'),.6,0)*1.8,brass(hz('G#4'),.6,0)*1.8,timp(73,1)))
    x=t(.5);S['paper']=hp(rng.standard_normal(len(x)),2400)*np.abs(np.sin(2*np.pi*3.2*x))**3*np.exp(-x*3)*.4;S['whoosh']=bp(rng.standard_normal(len(x)),300,2400)*np.sin(np.pi*x/x[-1])**2*.7
    x=t(.7);S['pickup']=sum(np.sin(2*np.pi*hz(n)*x)*np.exp(-x*7)*(x>i*.07) for i,n in enumerate(('A5','D6','E6')))*.2;x=t(.18);S['shutter']=hp(rng.standard_normal(len(x)),1200)*(np.exp(-x*90)+np.exp(-np.abs(x-.09)*160))*.5
    x=t(3.4);f=38+62*np.minimum(1,x/1.4)+30*np.maximum(0,x-1.9);ph=2*np.pi*np.cumsum(f)/SR;S['engine']=lp(np.tanh(3*sum(np.sin(ph*k+k)/k for k in(1,1.5,2,3,4,6))),1500)*env(x,.12,3.4,1.0)*.5+lp(rng.standard_normal(len(x)),500)*env(x,.2,3.4,1)*.3
    x=t(.35);S['deny']=(np.sin(2*np.pi*146*x)+np.sin(2*np.pi*155*x))*np.exp(-x*10)*.35;x=t(1.2);S['phone']=np.sin(2*np.pi*170*x)*(np.sin(2*np.pi*24*x)>0)*((x%.6)<.32)*.4
    x=t(.9);S['heart']=lp(sum(np.sin(2*np.pi*52*np.maximum(0,x-o))*np.exp(-np.maximum(0,x-o)*16)*(x>o) for o in(0,.22)),300)*.9
    gap=int(.2*SR);buf=[np.zeros(gap)];pos=gap;M={}
    for k,v in S.items():
        v=v/max(1,np.abs(v).max()*1.05);M[k]=[round(pos/SR,4),round(len(v)/SR,4)];buf+=[v,np.zeros(gap)];pos+=len(v)+gap
    write('sfx',np.concatenate(buf),'96k');return M
menu();explore();suspense();action();romance();fanfare();ambience();M=sfx()
json.dump(dict(loops=LOOPS,sfx=M),open(OUT+'/audio.json','w'),indent=1)
