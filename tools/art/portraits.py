"""Dialogue portraits, drawn as original vector art and rasterised to WebP. usage: portraits.py outdir"""
import sys,subprocess,os,json
W,H=600,720
def skin(p):return dict(b=p[0],l=p[1],s=p[2],d=p[3])
def eye(cx,cy,s,o,look,iris,fem,flip,sk):
    w=33*s;h=(15 if fem else 12.5)*s*o;k=-1 if flip else 1
    top=f"M{cx-k*w} {cy+3} C{cx-k*w*.55} {cy-h*1.25},{cx+k*w*.35} {cy-h*1.45},{cx+k*w} {cy-2*s}"
    shape=f"{top} C{cx+k*w*.5} {cy+h*.85},{cx-k*w*.4} {cy+h*.95},{cx-k*w} {cy+3} Z";i=f"c{int(cx)}{int(cy)}"
    lash=f'<path d="{top}" fill="none" stroke="#120a0c" stroke-width="{(7.5 if fem else 5)*s}" stroke-linecap="round"/>'
    if fem: lash+=f'<path d="M{cx+k*w*.62} {cy-h*.95} Q{cx+k*w*1.05} {cy-h*.7},{cx+k*w*1.36} {cy-h*1.35} Q{cx+k*w*1.1} {cy-1},{cx+k*w*.9} {cy+1} Z" fill="#120a0c"/>'
    r=13.5*s
    return f'''<path d="M{cx-k*w*1.05} {cy-h*1.2} Q{cx} {cy-h*2.7-4},{cx+k*w*1.15} {cy-h*1.25} Q{cx} {cy-h*1.6},{cx-k*w*1.05} {cy-h*1.2}Z" fill="{sk['d']}" opacity=".55"/>
    <clipPath id="{i}"><path d="{shape}"/></clipPath><g clip-path="url(#{i})"><path d="{shape}" fill="#efe6df"/><circle cx="{cx+look}" cy="{cy-1.5*s}" r="{r}" fill="{iris}"/><circle cx="{cx+look}" cy="{cy-1.5*s}" r="{r}" fill="none" stroke="#1a0d08" stroke-width="2.5"/><circle cx="{cx+look}" cy="{cy-1.5*s}" r="{r*.45}" fill="#0a0506"/><path d="M{cx-60} {cy-h*2} H{cx+60} V{cy-h*.55} Q{cx} {cy-h*.95},{cx-60} {cy-h*.55}Z" fill="#3a2022" opacity=".45"/></g><circle cx="{cx+look-4.5*s}" cy="{cy-6*s}" r="{3.4*s}" fill="#fff"/>
    {lash}<path d="M{cx-k*w*.7} {cy+h*.95+2} Q{cx+k*w*.1} {cy+h*1.35+4},{cx+k*w*.85} {cy+h*.6+2}" fill="none" stroke="{sk['d']}" stroke-width="2.4" opacity=".6"/>'''
def brow(cx,cy,s,inner,outer,col,th,flip):
    k=-1 if flip else 1;x0,x1=cx-k*33*s,cx+k*42*s;y0,y1=cy+inner,cy+outer+4;m=(x0+x1)/2+k*8*s
    return f'<path d="M{x0} {y0-th*.35} Q{m} {min(y0,y1)-15*s-th*.4},{x1} {y1} Q{m} {min(y0,y1)-15*s+th*.75},{x0+k*2} {y0+th*.75} Z" fill="{col}"/>'
def mouth(cx,cy,w,curve,open_,smirk,lip,fem,sk):
    l,r=cx-w,cx+w;yl=cy-curve*1.0-min(0,smirk)*-1*0-(smirk if smirk<0 else 0)*-1;yr=cy-curve-(smirk if smirk>0 else 0);u=(12 if fem else 6.5);d=(17 if fem else 10);o=open_
    mid=cy+curve*.55
    s=f'<path d="M{l} {yl} Q{cx-w*.45} {mid-u*1.15-2},{cx-9} {mid-u-1} Q{cx} {mid-u*.55},{cx+9} {mid-u-1} Q{cx+w*.45} {mid-u*1.15-2},{r} {yr} Q{cx} {mid+4},{l} {yl}Z" fill="{lip[0]}"/>'
    s+=f'<path d="M{l+4} {yl+1} Q{cx} {mid+2+o*.3},{r-4} {yr+1} Q{cx+w*.5} {mid+d+o*1.25},{cx} {mid+d+2+o*1.3} Q{cx-w*.5} {mid+d+o*1.25},{l+4} {yl+1}Z" fill="{lip[1]}"/>'
    if o>2: s+=f'<path d="M{l+7} {yl+1} Q{cx} {mid+1},{r-7} {yr+1} Q{cx} {mid+4+o*1.75},{l+7} {yl+1}Z" fill="#3a0d12"/><path d="M{l+12} {yl+1.5} Q{cx} {mid+2},{r-12} {yr+1.5} Q{cx} {mid+3+o*1.0},{l+12} {yl+1.5}Z" fill="#f4ece4"/>'
    else: s+=f'<path d="M{l-2} {yl-1} Q{cx} {mid+4},{r+2} {yr-1}" fill="none" stroke="#3b1216" stroke-width="3.4" stroke-linecap="round"/>'
    s+=f'<path d="M{cx-w*.35} {mid+d*.62+o*1.2} Q{cx-w*.05} {mid+d*.95+o*1.25},{cx+w*.2} {mid+d*.62+o*1.2}" stroke="#fff" stroke-width="3" opacity="{.35 if fem else .14}" fill="none" stroke-linecap="round"/>'
    s+=f'<path d="M{cx-w*.6} {mid+d+13+o*1.4} Q{cx} {mid+d+21+o*1.4},{cx+w*.6} {mid+d+13+o*1.4}" stroke="{sk["d"]}" stroke-width="5" opacity=".45" fill="none" stroke-linecap="round"/>'
    if curve>5: s+=f'<path d="M{l-9} {yl-8} q-7 9,-2 20 M{r+9} {yr-8} q7 9,2 20" stroke="{sk["d"]}" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>'
    return s
EX=dict(neutral=dict(),smile=dict(curve=9,open=0,bi=-3,bo=-4,eo=.9),laugh=dict(curve=14,open=9,bi=-6,bo=-6,eo=.72),smirk=dict(curve=3,smirk=11,bi=3,bo=0,rb=-11,eo=.88,look=4),serious=dict(curve=-3,bi=8,bo=-3,eo=.85),alarm=dict(curve=-2,open=8,bi=-13,bo=-9,eo=1.25),soft=dict(curve=6,bi=-6,bo=0,eo=.84,look=-4))
def person(c,ex):
    e=dict(curve=0,open=0,smirk=0,bi=0,bo=0,rb=0,lb=0,eo=1,look=0);e.update(EX[ex]);sk=skin(c['skin']);fem=c.get('fem');jw=c.get('jaw',100);ch=c.get('chin',428);old=c.get('old',0)
    face=f"M{300-112} 235 C{300-120} 300,{300-jw-4} 352,{300-jw*.72} {ch-42} C{300-jw*.42} {ch-6},{300-26} {ch},300 {ch} C326 {ch},{300+jw*.42} {ch-6},{300+jw*.72} {ch-42} C{300+jw+4} 352,420 300,412 235 C410 130,190 130,188 235Z"
    s=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="52 40 496 595"><defs>
    <linearGradient id="sk" x1="0" y1=".25" x2="1" y2=".55"><stop offset="0" stop-color="{sk['l']}"/><stop offset=".45" stop-color="{sk['b']}"/><stop offset="1" stop-color="{sk['s']}"/></linearGradient>
    <linearGradient id="nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sk['d']}"/><stop offset=".6" stop-color="{sk['s']}"/><stop offset="1" stop-color="{sk['b']}"/></linearGradient>
    <linearGradient id="cl" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="{c['cloth'][1]}"/><stop offset=".55" stop-color="{c['cloth'][0]}"/><stop offset="1" stop-color="{c['cloth'][2]}"/></linearGradient>
    <linearGradient id="hr" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="{c['hair'][1]}"/><stop offset=".4" stop-color="{c['hair'][0]}"/><stop offset="1" stop-color="{c['hair'][2]}"/></linearGradient>
    <filter id="bl"><feGaussianBlur stdDeviation="9"/></filter><filter id="bs"><feGaussianBlur stdDeviation="4"/></filter><clipPath id="fc"><path d="{face}"/></clipPath></defs>'''
    s+=c.get('back',lambda:'')()
    sh=c.get('shoulder',255)
    s+=f'<path d="M238 {ch-60} L236 {ch+66} Q300 {ch+130},364 {ch+66} L362 {ch-60}Z" fill="url(#nk)"/><path d="M362 {ch-40} L364 {ch+66} Q345 {ch+92},326 {ch+98} Q352 {ch+20},350 {ch-20}Z" fill="#7fa0e8" opacity=".25"/>'
    s+=c['body'](ch,sh)
    for x,k in((186,-1),(414,1)): s+=f'<path d="M{x} 262 q{k*24} -14,{k*22} 24 q{-k*2} 34,{-k*18} 42 q{-k*8} 2,{-k*8} -8Z" fill="{sk["b"] if k<0 else sk["s"]}"/><path d="M{x+k*6} 274 q{k*10} 2,{k*4} 30" stroke="{sk["d"]}" stroke-width="4" fill="none" opacity=".6"/>'
    s+=f'<path d="{face}" fill="url(#sk)"/><g clip-path="url(#fc)">'
    s+=f'<path d="M430 130 L430 460 L318 {ch+8} Q392 {ch-60},384 330 Q372 300,392 262 Q398 200,360 150Z" fill="{sk["s"]}" opacity=".85" filter="url(#bs)"/><path d="M188 215 Q300 160,412 215 L412 150 L188 150Z" fill="{sk["d"]}" opacity=".5" filter="url(#bl)"/>'
    s+=f'<ellipse cx="238" cy="338" rx="34" ry="20" fill="{c.get("blush","#e07858")}" opacity=".26" filter="url(#bl)"/><ellipse cx="362" cy="338" rx="30" ry="20" fill="{c.get("blush","#c05848")}" opacity=".22" filter="url(#bl)"/>'
    s+=f'<path d="M414 230 Q424 320,372 {ch-34} Q330 {ch+4},300 {ch+2} Q372 {ch-24},388 330 Q400 290,404 230Z" fill="#8fb0f5" opacity=".42"/>'
    if c.get('stubble'): s+=f'<path d="M190 325 Q214 372,262 372 Q300 356,338 372 Q386 372,410 325 L400 450 L200 450Z" fill="{sk["d"]}" opacity="{c["stubble"]}" filter="url(#bs)"/>'
    if old: s+=f'<path d="M226 334 Q216 356,222 378 M374 334 Q384 356,378 378 M214 296 q-10 4,-16 12 M386 296 q10 4,16 12 M250 196 Q300 188,350 196 M258 212 Q300 206,342 212" stroke="{sk["d"]}" stroke-width="3.2" fill="none" opacity=".55" stroke-linecap="round"/>'
    s+='</g>'
    # nose
    nw=17 if fem else 22
    s+=f'<path d="M309 262 Q318 306,{300+nw} 334 Q{300+nw+3} 346,{300+nw-8} 348 Q306 353,300 352 Q311 334,306 306Z" fill="{sk["d"]}" opacity=".62"/><path d="M{300-nw} 338 Q{300-nw-1} 348,{300-nw+9} 347 Q300 356,{300+nw-9} 347" fill="none" stroke="{sk["d"]}" stroke-width="3.4" stroke-linecap="round"/><path d="M295 268 Q293 305,293 326" stroke="#fff" stroke-width="6" opacity=".20" stroke-linecap="round" fill="none"/>'
    s+=eye(248,274,1.0,e['eo'],e['look'],c['iris'],fem,True,sk)+eye(352,274,1.0,e['eo'],e['look'],c['iris'],fem,False,sk)
    th=c.get('brow',8);s+=brow(250,241,.95,e['bi'],e['bo']+e['lb'],c['browc'],th,True)+brow(350,241,.95,e['bi']+e['rb']*.5,e['bo']+e['rb'],c['browc'],th,False)
    s+=mouth(300,384,34 if fem else 37,e['curve'],e['open'],e['smirk'],c['lip'],fem,sk)
    s+=c['front'](ch);return s+'</svg>'
def suit(ch,sh,shirt='#f2ece0',tie='#101015',lap='#2f3858',bow=False):
    y=ch+14;s=f'<path d="M{300-sh} 720 Q{300-sh+6} {y+88},{300-150} {y+56} Q218 {y+38},236 {y-6} L300 {y+80} L364 {y-6} Q382 {y+38},{300+150} {y+56} Q{300+sh-6} {y+88},{300+sh} 720Z" fill="url(#cl)"/>'
    s+=f'<path d="M236 {y-8} L206 {y+40} L300 720 L394 {y+40} L364 {y-8} L300 {y+66}Z" fill="{shirt}"/><path d="M364 {y-8} L300 {y+66} L300 720 L394 {y+40}Z" fill="#8c93b8" opacity=".55"/>'
    if not bow: s+=f'<path d="M282 {y+62} L318 {y+62} L311 {y+90} L326 720 L274 720 L289 {y+90}Z" fill="{tie}"/><path d="M284 {y+64} L298 {y+64} L294 {y+88} L286 720 L276 720 L289 {y+90}Z" fill="#3a3d52" opacity=".7"/>'
    s+=f'<path d="M236 {y-10} L228 {y+36} L276 {y+92} L300 {y+64}Z" fill="{shirt}"/><path d="M364 {y-10} L372 {y+36} L324 {y+92} L300 {y+64}Z" fill="#b9bcd2"/><path d="M236 {y-10} L300 {y+64} L276 {y+92}" fill="none" stroke="#9b94a0" stroke-width="2"/>'
    if bow: s+=f'<path d="M300 {y+68} L250 {y+44} L248 {y+94} Z M300 {y+68} L350 {y+44} L352 {y+94}Z" fill="{tie}"/><rect x="290" y="{y+57}" width="20" height="23" rx="5" fill="{tie}"/>'
    s+=f'<path d="M222 {y+10} L186 {y+44} L160 {y+110} L198 {y+120} L176 {y+142} L268 720 L292 720 L214 {y+64}Z" fill="{lap}"/><path d="M378 {y+10} L414 {y+44} L440 {y+110} L402 {y+120} L424 {y+142} L332 720 L308 720 L386 {y+64}Z" fill="{lap}"/><path d="M378 {y+10} L414 {y+44} L440 {y+110} L402 {y+120} L424 {y+142} L332 720 L308 720 L386 {y+64}Z" fill="#05060c" opacity=".45"/>'
    return s+f'<path d="M{300+150} {y+56} Q{300+sh-6} {y+88},{300+sh} 720 L{300+sh-7} 720 Q{300+sh-14} {y+92},{300+145} {y+61}Z" fill="#8fb0f5" opacity=".5"/><path d="M{300-150} {y+56} Q{300-sh+6} {y+88},{300-sh} 720 L{300-sh+6} 720 Q{300-sh+13} {y+92},{300-146} {y+60}Z" fill="#ffc98a" opacity=".5"/>'
def coat(ch,sh,col2='#6a6058',inner='#141318',roll=True):
    y=ch+14;s=f'<path d="M{300-sh} 720 Q{300-sh+6} {y+88},{300-150} {y+54} Q220 {y+38},238 {y-10} L362 {y-10} Q380 {y+38},{300+150} {y+54} Q{300+sh-6} {y+88},{300+sh} 720Z" fill="url(#cl)"/><path d="M232 {y-22 if roll else y+6} Q300 {y+14 if roll else y+70},368 {y-22 if roll else y+6} L384 {y+44} L330 720 L270 720 L216 {y+44}Z" fill="{inner}"/>'
    if roll: s+=f'<path d="M232 {y-22} Q300 {y+14},368 {y-22} L371 {y+12} Q300 {y+50},229 {y+12}Z" fill="#2a2830"/>'
    s+=f'<path d="M226 {y-4} L170 {y+60} L190 {y+110} L262 720 L282 720 L216 {y+44}Z" fill="{col2}"/><path d="M374 {y-4} L430 {y+60} L410 {y+110} L338 720 L318 720 L384 {y+44}Z" fill="{col2}"/><path d="M374 {y-4} L430 {y+60} L410 {y+110} L338 720 L318 720 L384 {y+44}Z" fill="#05060c" opacity=".4"/>'
    return s+f'<path d="M{300+150} {y+54} Q{300+sh-6} {y+88},{300+sh} 720 L{300+sh-7} 720 Q{300+sh-14} {y+92},{300+145} {y+59}Z" fill="#8fb0f5" opacity=".5"/><path d="M{300-150} {y+54} Q{300-sh+6} {y+88},{300-sh} 720 L{300-sh+6} 720 Q{300-sh+13} {y+92},{300-146} {y+58}Z" fill="#ffc98a" opacity=".5"/>'
def hair_short(ch,strands='#6a4630'):
    return f'''<path d="M184 268 Q170 190,196 142 Q232 78,318 84 Q404 88,420 160 Q430 214,416 268 Q410 262,408 240 Q408 210,392 190 Q372 176,340 178 Q276 184,232 170 Q206 190,200 222 Q196 250,190 270Z" fill="url(#hr)"/>
    <path d="M206 168 Q230 110,310 104 Q262 116,236 166 M240 166 Q264 122,340 112 Q290 128,272 172 M286 172 Q318 132,376 134 Q336 142,318 176" fill="{strands}" opacity=".55"/><path d="M418 170 Q428 214,416 266 Q410 262,408 240 Q408 210,396 194 Q412 200,406 150Z" fill="#8fb0f5" opacity=".45"/>'''
def hair_recede(ch): return '''<path d="M184 272 Q168 200,190 156 Q206 118,250 104 Q260 140,212 190 Q200 214,192 272Z M416 272 Q432 200,410 156 Q394 118,350 104 Q340 140,388 190 Q400 214,408 272Z" fill="url(#hr)"/><path d="M222 126 Q300 70,378 126 Q400 150,392 190 Q372 158,300 156 Q228 158,208 190 Q200 150,222 126Z" fill="url(#hr)"/>'''
def hair_slick(ch): return '''<path d="M184 262 Q172 186,198 144 Q236 88,304 88 Q372 88,402 144 Q428 186,416 262 Q408 224,392 200 Q352 160,300 164 Q248 160,208 200 Q192 224,184 262Z" fill="url(#hr)"/><path d="M226 170 Q240 116,300 102 M262 160 Q276 118,318 102 M300 160 Q316 122,346 110 M338 166 Q352 136,372 128" stroke="#fff" stroke-width="3" opacity=".22" fill="none"/>'''
def gback(): return '''<path d="M300 78 Q170 74,160 214 Q160 290,142 352 Q112 420,136 498 Q120 560,150 606 Q196 640,232 590 L368 590 Q404 640,450 606 Q480 560,464 498 Q488 420,458 352 Q440 290,440 214 Q430 74,300 78Z" fill="url(#hr)"/>'''
def gfront(ch): return '''<path d="M306 92 Q214 96,196 186 Q192 236,182 286 Q176 340,152 386 Q128 446,158 506 Q146 548,168 592 Q204 584,208 540 Q196 498,212 450 Q226 404,206 356 Q194 312,206 262 Q222 196,306 150 Q372 168,392 246 Q404 304,398 352 Q382 402,396 450 Q410 500,396 542 Q402 586,436 592 Q456 548,444 506 Q472 446,448 386 Q424 340,420 286 Q412 236,406 186 Q388 96,306 92Z" fill="url(#hr)"/>
    <path d="M298 108 Q220 122,208 210 Q204 270,190 320 Q236 220,298 142Z M172 392 Q148 450,176 506 Q164 450,196 404Z M176 520 Q164 556,180 584 Q196 560,190 520Z" fill="#8a4c30" opacity=".6"/><path d="M322 104 Q388 130,398 220 Q406 290,428 350 Q452 400,440 450 Q440 400,412 356 Q400 300,392 246 Q376 180,322 140Z" fill="#6f8fe0" opacity=".28"/><path d="M446 400 Q460 450,440 506 Q452 548,436 586 Q444 540,432 506 Q448 450,446 400Z" fill="#8fb0f5" opacity=".5"/>
    <g><circle cx="190" cy="350" r="6" fill="#ffe0a0"/><path d="M190 356 l-7 26 q7 9,14 0Z" fill="#e2a944"/><circle cx="411" cy="350" r="5" fill="#caa050"/><path d="M411 356 l-6 26 q6 9,12 0Z" fill="#a77826"/></g>'''
def gbody(ch,sh):
    y=ch+14;return f'<path d="M80 720 Q86 {y+110},176 {y+72} Q226 {y+54},238 {y+10} Q300 {y+70},362 {y+10} Q374 {y+54},424 {y+72} Q514 {y+110},520 720Z" fill="url(#cl)"/><path d="M424 {y+72} Q514 {y+110},520 720 L513 720 Q506 {y+114},420 {y+77}Z" fill="#8fb0f5" opacity=".6"/><path d="M176 {y+72} Q86 {y+110},80 720 L86 720 Q94 {y+114},180 {y+76}Z" fill="#ffc98a" opacity=".5"/><path d="M228 {y+2} Q300 {y+62},372 {y+2} Q396 {y+34},372 {y+62} Q300 {y+118},228 {y+62} Q204 {y+34},228 {y+2}Z" fill="#a81a2c"/><path d="M236 {y+20} Q300 {y+80},366 {y+20} M232 {y+44} Q300 {y+104},370 {y+44}" stroke="#5e0a16" stroke-width="5" fill="none"/><path d="M234 {y+10} Q262 {y+44},296 {y+48}" stroke="#ff7a78" stroke-width="5" fill="none" opacity=".6"/><path d="M322 {y+84} Q350 {y+130},340 720 L392 720 Q388 {y+120},362 {y+66}Z" fill="#8c1424"/><path d="M322 {y+84} Q350 {y+130},340 720 L354 720 Q360 {y+130},336 {y+80}Z" fill="#c9303f"/>'
def specs(ch,col='#1a1416'): return f'<g fill="#bcd4ff" fill-opacity=".10" stroke="{col}" stroke-width="6"><rect x="206" y="248" width="80" height="56" rx="22"/><rect x="314" y="248" width="80" height="56" rx="22"/><path d="M286 268 Q300 260,314 268 M206 266 L186 262 M394 266 L414 262" fill="none"/></g><path d="M218 256 L240 256 L226 292Z M326 256 L348 256 L334 292Z" fill="#fff" opacity=".22"/>'
P=dict(
 diego=dict(ex=['neutral','smile','laugh','smirk','serious','alarm','soft'],skin=('#c98d66','#eab488','#8a4f42','#5a2c2e'),hair=('#1d120e','#5a3a28','#0d0a10'),browc='#1a0f0c',brow=10,iris='#6a3d1e',lip=('#8f4a40','#a8614f'),cloth=('#1a2034','#39405c','#0c0f1b'),jaw=108,chin=432,stubble=.24,body=lambda c,s:suit(c,s,lap='#262d47'),front=hair_short),
 gozde=dict(fem=True,ex=['neutral','smile','laugh','smirk','serious','alarm','soft'],skin=('#dba27c','#f6cda6','#9c5a50','#6d3438'),hair=('#2b160f','#7a4229','#120a10'),browc='#23110c',brow=6.5,iris='#5b3a1a',lip=('#8e1626','#b3283a'),cloth=('#14121c','#34303f','#0a0910'),jaw=92,chin=424,blush='#e8705e',back=gback,body=gbody,front=gfront),
 conti=dict(fem=True,ex=['neutral','serious'],skin=('#d4a183','#f0c8a6','#94605a','#663c40'),hair=('#8d8a90','#d8d2cc','#4c4c5c'),browc='#5a5258',brow=6,iris='#56707a',lip=('#7a2a34','#96404a'),cloth=('#4a1d2c','#74344a','#260e18'),jaw=94,chin=424,old=1,body=lambda c,s:suit(c,235,shirt='#e9e4da',tie='#e9e4da',lap='#5a2538'),front=lambda c:hair_slick(c)+specs(c,'#c39a4a')),
 whitlock=dict(ex=['neutral','laugh'],skin=('#e2a78a','#f8d0b0','#b06a5a','#7a403c'),hair=('#9a5a2a','#d08a4a','#5a3018'),browc='#8a5024',brow=9,iris='#4a7a8a',lip=('#a0584c','#b8705f'),cloth=('#47603f','#6f8a60','#263624'),jaw=112,chin=430,blush='#f0604a',old=1,body=lambda c,s:coat(c,s,'#5b7650','#d8d0bc',False),front=lambda c:'<path d="M184 262 Q176 220,190 190 L410 190 Q424 220,416 262 Q404 226,390 214 L210 214 Q196 226,184 262Z" fill="url(#hr)"/><path d="M118 196 Q200 232,300 226 Q400 232,482 196 Q470 172,400 172 Q398 78,300 78 Q202 78,200 172 Q130 172,118 196Z" fill="#a98a5c"/><path d="M200 172 Q300 196,400 172 L401 150 Q300 172,199 150Z" fill="#4a3018"/><path d="M400 172 Q398 78,300 78 Q360 92,366 176Z" fill="#5a4526" opacity=".6"/><path d="M118 196 Q200 232,300 226 Q400 232,482 196 Q400 214,300 210 Q200 214,118 196Z" fill="#6d5532"/><path d="M262 372 Q282 356,300 366 Q318 356,338 372 Q318 378,300 374 Q282 378,262 372Z" fill="#b06a30"/>'),
 livia=dict(fem=True,ex=['neutral','smile'],skin=('#cf9a78','#eec09a','#8f5a50','#5f3638'),hair=('#c4beb4','#f2ebe0','#77758a'),browc='#8f867c',brow=6,iris='#3f6a5a',lip=('#9a3a3a','#b35450'),cloth=('#5b7f8d','#8ab0bc','#2c4450'),jaw=96,chin=424,old=1,back=lambda:'<circle cx="318" cy="98" r="44" fill="url(#hr)"/>',body=lambda c,s:coat(c,235,'#6d929e','#c9913a',True),front=lambda c:hair_slick(c)+'<path d="M212 330 l14 -5 4 12Z" fill="#3b8fc4"/><path d="M372 352 l12 3 -6 9Z" fill="#d8a03a"/>'),
 nando=dict(ex=['neutral','laugh'],skin=('#c78a62','#e8b184','#8a5040','#59302a'),hair=('#241a18','#5a4438','#100c10'),browc='#201512',brow=12,iris='#4a2c14',lip=('#8f4a40','#a8614f'),cloth=('#16161c','#3a3a46','#0a0a10'),jaw=116,chin=434,old=1,stubble=.18,body=lambda c,s:suit(c,s,lap='#121218',tie='#6d1420',bow=True),front=lambda c:hair_recede(c)+'<path d="M250 372 Q262 352,300 360 Q338 352,350 372 Q362 372,366 362 Q360 384,336 380 Q312 378,300 372 Q288 378,264 380 Q240 384,234 362 Q238 372,250 372Z" fill="#241714"/>'),
 reader=dict(ex=['neutral','serious'],skin=('#b8907a','#dcb498','#76565a','#4a3440'),hair=('#5b5853','#9a948a','#30303c'),browc='#403c3a',brow=9,iris='#7f97a4',lip=('#7a4a48','#8c5c56'),cloth=('#3a3531','#655c52','#1d1a1c'),jaw=104,chin=436,old=1,body=lambda c,s:coat(c,s,'#4b443d'),front=lambda c:hair_slick(c)+'<path d="M372 306 L388 352" stroke="#e8b8a4" stroke-width="4.5" stroke-linecap="round" opacity=".8"/>'),
)
if __name__=='__main__':
    out=sys.argv[1];os.makedirs(out,exist_ok=True);jobs={}
    for n,c in P.items():
        for x in c['ex']:open(f'/tmp/r/p_{n}_{x}.svg','w').write(person(c,x));jobs[f'{n}_{x}']=f'/tmp/r/p_{n}_{x}.svg'
    js="const{chromium}=require('playwright-core');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});const p=await b.newPage({viewport:{width:600,height:720}});const j="+json.dumps(jobs)+";for(const k in j){await p.setContent('<style>*{margin:0;background:transparent}svg{display:block}</style>'+require('fs').readFileSync(j[k],'utf8'));await p.screenshot({path:'/tmp/r/p_'+k+'.png',omitBackground:true})}await b.close()})()"
    open('/tmp/r/shot.cjs','w').write(js);subprocess.run(['node','/tmp/r/shot.cjs'],check=True,env=dict(os.environ,NODE_PATH=os.path.abspath('node_modules'),CHROME='/usr/bin/google-chrome'))
    from PIL import Image
    for k in jobs:Image.open(f'/tmp/r/p_{k}.png').resize((480,576),Image.LANCZOS).save(f'{out}/{k}.webp',quality=86,method=6)
