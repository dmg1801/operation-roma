"""Character sheets: materials and proportions of everyone in the prologue."""
import math
from geo import mat
def materials():
    m=dict(gold2=mat('gold2','#c9913a',.6),coatA=mat('coatA','#7a2f2a',.7),coatB=mat('coatB','#35506e',.7),screen=mat('screen','#9fe8ff',.3,emit='#8fe0ff',estr=3),
    suit=mat('suit','#191d2b',.6,sheen=.1),suitl=mat('suitl','#2a3047',.35),shirt=mat('shirt','#f1ede2',.6),tie=mat('tie','#08080b',.35),
    skinD=mat('skinD','#c98f6b',.5,sss=.12),hairD=mat('hairD','#1c120d',.42),shoe=mat('shoe','#0b0a0c',.18),black=mat('black','#0d0d11',.4),
    eye=mat('eye','#120c0a',.2),gold=mat('gold','#e0ac4a',.25,metal=1),steel=mat('steel','#b9bfca',.25,metal=1),
    skinG=mat('skinG','#dba583',.45,sss=.12),hairG=mat('hairG','#2a150e',.38),dress=mat('dress','#14121d',.42,sheen=.18),red=mat('red','#9c1626',.45,sheen=.4),lip=mat('lip','#a01c2a',.35),
    tights=mat('tights','#17131a',.4),
    ordo=mat('ordo','#3a3531',.8),ordol=mat('ordol','#544c45',.7),turtle=mat('turtle','#17161a',.8),glove=mat('glove','#0f0d0d',.35),skinO=mat('skinO','#b98a70',.55,sss=.1),hairO=mat('hairO','#5a5550',.6),
    beige=mat('beige','#a98a5c',.8),beiged=mat('beiged','#7d6440',.8),denim=mat('denim','#31496b',.8),stripe=mat('stripe','#d8d3c4',.8),green=mat('green','#47603f',.8),skinP=mat('skinP','#e0ac90',.55,sss=.1),hairP=mat('hairP','#a5642c',.5),
    smock=mat('smock','#5b7f8d',.8),skirtp=mat('skirtp','#8a4a2c',.8),hairV=mat('hairV','#c9c2b5',.6),leather=mat('leather','#5a3218',.4),wine=mat('wine','#4d1420',.7),grey=mat('grey','#7b7a78',.8),glass=mat('glass','#0a0d12',.08),paper=mat('paper','#ddd5c0',.9),
    )
    return m
PI=math.pi
def shirtfront(shirt,tie,lapel):
    v=lambda t:.03+.50*t**1.15
    return [(shirt,.24,.60,v,.004,0,10),(tie,.24,.585,lambda t:.10-.05*t+(.05 if t>.9 else 0),.012,0,6),
            (lapel,.22,.585,lambda t:.09+.10*math.sin(PI*min(1,t*1.1)),.012,lambda t:v(t)+.08,5),(lapel,.22,.585,lambda t:.09+.10*math.sin(PI*min(1,t*1.1)),.012,lambda t:-v(t)-.08,5)]
CAST={
 'touristA':dict(fem=True,top='coatA',leg='denim',legr=(.075,.058,.045),arm='coatA',shoe='leather',skin='skinP',hair='hairP',hairstyle='long',eye='eye',lip='lip',coat=.2,W=1.02,scarf='beige'),
 'touristB':dict(top='coatB',leg='beiged',arm='coatB',shoe='leather',skin='skinD',hair='hairD',hairstyle='short',eye='eye',W=1.04,coat=.08,patches=[('stripe',.10,.60,lambda t:.06+.3*t,.005,0,8)]),
 'diego':dict(top='suit',leg='suit',arm='suit',shoe='shoe',skin='skinD',cuff='shirt',hair='hairD',hairstyle='short',eye='eye',W=1.0,patches=shirtfront('shirt','tie','suitl')),
 'gozde':dict(fem=True,top='dress',leg='tights',legr=(.068,.050,.036),arm='dress',shoe='shoe',heel=True,skin='skinG',hair='hairG',hairstyle='long',eye='eye',lip='lip',ear='gold',skirt=(.50,.10),skirtm='dress',scarf='red',bust=.030,hs=1.04,
    patches=[('gold',.185,.225,lambda t:PI,.006,0,40),('skinG',.50,.60,lambda t:.10+.75*t,.003,0,8)]),
 'ordo':dict(top='ordo',leg='black',arm='ordo',shoe='shoe',skin='skinO',hand='glove',hair='hairO',hairstyle='grey',eye='eye',W=1.08,coat=.38,patches=[('turtle',.30,.64,lambda t:.12+.6*t,.006,0,10),('ordol',.05,.56,lambda t:.09,.010,.28,4),('ordol',.05,.56,lambda t:.09,.010,-.28,4)]),
 'photographer':dict(top='green',leg='beige',arm='stripe',shoe='leather',skin='skinP',hair='hairP',hairstyle='short',eye='eye',W=1.12,hat='beiged',patches=[('stripe',-.12,.60,lambda t:.10+.35*t,.005,0,10),('leather',.02,.56,lambda t:.07,.012,lambda t:-.5+1.0*t,4)]),
 'painter':dict(fem=True,top='smock',leg='tights',legr=(.07,.055,.04),arm='smock',shoe='leather',skin='skinO',hair='hairV',hairstyle='bun',eye='eye',lip='lip',skirt=(.62,.17),skirtm='skirtp',scarf='gold2',bust=.03,W=1.08),
 'waiter':dict(top='shirt',leg='black',arm='shirt',shoe='shoe',skin='skinD',hair='hairD',hairstyle='bald',eye='eye',W=1.1,patches=[('black',-.05,.50,lambda t:PI*.999,.008,PI,40),('shirt',.24,.60,lambda t:.03+.45*t,.014,0,8),('tie',.545,.585,lambda t:.30-.18*math.sin(PI*t),.022,0,6)]),
}
