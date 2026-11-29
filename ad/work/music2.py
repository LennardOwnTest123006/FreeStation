# Original-Musik v2: moderner Electronic-Trailer-Sound (A-Moll, 124 bpm). Aufruf: music2.py <20|120> <out.wav>
import numpy as np, sys, wave
from scipy.signal import sosfilt, butter, fftconvolve
mode=sys.argv[1]; out=sys.argv[2]; sr=44100; BPM=124; beat=60/BPM; bar=beat*4
rng=np.random.default_rng(7)
if mode=='20':
    dur=20.8; S=[('intro',0,2),('build',2,3),('drop',3,9),('hit',9,10)]
else:
    dur=114.0; S=[('intro',0,4),('build',4,8),('drop',8,16),('break',16,20),('build',20,24),('drop',24,36),('mid',36,44),('build',44,48),('drop',48,56),('hit',56,58)]
n=int(dur*sr); T=lambda s:int(s*sr)
def where(b):
    for nm,a,e in S:
        if a<=b<e: return nm
    return 'out'
midi=lambda k:440*2**((k-69)/12)
chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
roots=[45,41,36,43]
def lp(x,f,order=2): return sosfilt(butter(order,min(f,20000)/(sr/2),'low',output='sos'),x)
def hp(x,f): return sosfilt(butter(2,f/(sr/2),'high',output='sos'),x)
def sweep(x,f0,f1,hpf=False):
    out=np.zeros_like(x); blk=2048; zi=None
    for i in range(0,len(x),blk):
        f=f0*(f1/f0)**(i/max(1,len(x)))
        sos=butter(2,min(f,18000)/(sr/2),'high' if hpf else 'low',output='sos')
        if zi is None: zi=np.zeros((sos.shape[0],2))
        y,zi=sosfilt(sos,x[i:i+blk],zi=zi); out[i:i+blk]=y
    return out
def saw(f,m,det=(-0.012,-0.006,-0.002,0,0.002,0.006,0.012)):
    t=np.arange(m)/sr; return sum(((t*f*(1+d)+rng.random())%1)*2-1 for d in det)/len(det)
def adsr(m,a,d,s,r):
    e=np.ones(m)*s; ai=max(int(a*sr),1); di=int(d*sr); e[:ai]=np.linspace(0,1,ai); seg=e[ai:ai+di]; e[ai:ai+di]=np.linspace(1,s,len(seg))
    ri=int(r*sr)
    if 0<ri<m: e[m-ri:]*=np.linspace(1,0,ri)
    return e
buses={k:np.zeros(n) for k in ('pad','lead','arp','bass','kick','drums','fx')}
def put(bus,sig,at):
    i=T(at)
    if i<0 or i>=n: return
    s=sig[:n-i]; buses[bus][i:i+len(s)]+=s
def kick():
    m=T(0.45); t=np.arange(m)/sr; ph=2*np.pi*np.cumsum(46+130*np.exp(-t*30))/sr
    return np.sin(ph)*np.exp(-t/0.16)+rng.standard_normal(m)*np.exp(-t/0.004)*0.15
def clap():
    m=T(0.3); t=np.arange(m)/sr; return lp(hp(rng.standard_normal(m),900)*np.exp(-t/0.07),7000)*0.55
def hat(o=False):
    m=T(0.25 if o else 0.06); t=np.arange(m)/sr; return hp(rng.standard_normal(m),7500)*np.exp(-t/(0.09 if o else 0.012))*0.22
def snare_roll(start,end,dens):
    tt=start
    while tt<end:
        m=T(0.12); t=np.arange(m)/sr; v=(tt-start)/(end-start)
        put('fx',hp(rng.standard_normal(m),1800)*np.exp(-t/0.05)*(0.15+0.5*v),tt)
        tt+=beat/dens*(1-0.55*v)
def riser(start,end):
    m=T(end-start); t=np.arange(m)/sr; v=t/(end-start)
    put('fx',sweep(rng.standard_normal(m),300,9000,hpf=True)*v**2*0.5+np.sin(2*np.pi*np.cumsum(180+1500*v**2)/sr)*v**2*0.12,start)
def impact(at):
    m=T(2.4); t=np.arange(m)/sr
    put('fx',np.sin(2*np.pi*np.cumsum(70*np.exp(-t*1.2)+32)/sr)*np.exp(-t/0.9)*1.1+hp(rng.standard_normal(m),3000)*np.exp(-t/0.7)*0.28,at)
def revcrash(end):
    m=T(1.8); t=np.arange(m)/sr; put('fx',hp(rng.standard_normal(m),2500)*(t/1.8)**3*0.3,end-1.8)
lead_motif=[[0,2,4,2,0,2,4,7],[0,0,2,4,2,0,-1,0],[4,4,2,0,2,4,2,0],[2,2,0,-1,0,2,0,-1]]
pent=[57,60,62,64,67,69,72,74,76,79]
def pnote(deg):
    i=deg+3; return pent[i%len(pent)]
for b in range(int(dur/bar)+2):
    sct=where(b); t0=b*bar; ch=chords[b%4]; r=roots[b%4]
    if t0>=dur: break
    if sct in ('intro','build','break','mid'):
        m=T(bar*1.05); pad=sum(saw(midi(k),m,(-0.004,0,0.004)) for k in ch)/3
        put('pad',lp(pad,1400 if sct!='break' else 2200)*adsr(m,0.35,0.3,0.8,0.5)*0.17,t0)
    if sct=='drop':
        for s in range(8):
            m=T(beat/2*1.6); ch2=[k+12 for k in ch]+[ch[0]]
            x=sum(saw(midi(k),m) for k in ch2)/len(ch2)
            put('pad',lp(x,5200)*adsr(m,0.004,0.12,0.55,0.08)*0.20,t0+s*beat/2)
        m=T(bar*1.02); put('pad',lp(sum(saw(midi(k),m,(-0.008,0,0.008)) for k in ch)/3,1800)*adsr(m,0.05,0.2,0.9,0.3)*0.10,t0)
    if sct in ('drop','mid','build'):
        for s in range(8):
            if sct=='build' and b%4<2: continue
            m=T(beat/2*0.92); f=midi(r)
            note=np.sin(2*np.pi*f*np.arange(m)/sr)+0.35*lp(saw(f,m,(0,)),420)
            put('bass',note*adsr(m,0.004,0.1,0.8,0.05)*(0.55 if s%2==0 else 0.4),t0+s*beat/2)
    if sct in ('intro','build','drop','mid','break'):
        step=beat/4
        for s in range(16):
            k=[ch[0],ch[1],ch[2],ch[1]+12][s%4]+(12 if sct!='mid' else 0)
            m=T(step*2.4); x=lp(saw(midi(k),m,(-0.003,0,0.003)),3200 if sct!='intro' else 1800)
            put('arp',x*adsr(m,0.002,0.07,0.15,0.05)*(0.20 if sct=='drop' else 0.15),t0+s*step)
    if sct in ('drop','break'):
        for s,deg in enumerate(lead_motif[b%4]):
            m=T(beat*0.75); f=midi(pnote(deg)+12)
            x=lp(saw(f,m,(-0.006,0,0.006))+0.3*np.sin(2*np.pi*f*np.arange(m)/sr),4800)
            put('lead',x*adsr(m,0.006,0.1,0.5,0.15)*(0.22 if sct=='drop' else 0.16),t0+s*beat/2)
    if sct in ('drop','mid'):
        for q in range(4):
            put('kick',kick(),t0+q*beat); put('drums',hat(True),t0+q*beat+beat/2)
            if q%2==1: put('drums',clap(),t0+q*beat)
        for s in range(16):
            if s%2==1: put('drums',hat(),t0+s*beat/4)
    if sct=='build' and b%4>=1:
        for q in range(4): put('kick',kick()*0.7,t0+q*beat)
    if sct=='intro' and b>=1:
        for q in (0,2): put('kick',kick()*0.5,t0+q*beat)
        for s in range(8): put('drums',hat(),t0+s*beat/2+beat/4)
for nm,a,e in S:
    if nm=='build':
        t0=a*bar; t1=e*bar; riser(t0,t1); snare_roll(t0+(t1-t0)*0.4,t1,2); revcrash(t1)
    if nm in ('drop','hit'): impact(a*bar)
def pump(bus,depth):
    env=np.ones(n)
    for q in range(int(dur/beat)+1):
        i=T(q*beat)
        if i>=n: break
        c=1-depth*np.exp(-np.arange(min(T(beat*0.9),n-i))/sr/0.11); env[i:i+len(c)]=np.minimum(env[i:i+len(c)],c)
    return buses[bus]*env
def verb(x,sec,mix):
    m=T(sec); ir=lp(rng.standard_normal(m)*np.exp(-np.arange(m)/sr/(sec/4)),6000)
    return x*(1-mix)+fftconvolve(x,ir*0.02)[:len(x)]*mix*6
pad=verb(pump('pad',0.7),2.4,0.35); lead=verb(pump('lead',0.45),1.6,0.3); arp=verb(pump('arp',0.5),1.0,0.2); fx=verb(buses['fx'],1.6,0.25)
bass=pump('bass',0.85)
d=T(0.014); L=np.zeros(n); R=np.zeros(n)
for x,g in ((pad,0.9),(arp,0.8),(lead,0.7)):
    L+=x*g; R+=np.concatenate([np.zeros(d),x[:-d]])*g
cen=bass+buses['kick']*1.1+buses['drums']*0.9+fx*0.9
L+=cen; R+=cen
t=np.arange(n)/sr; fade=np.minimum(1,t/0.4)*np.minimum(1,(dur-t)/(1.2 if mode=='20' else 3.0))
L*=fade; R*=fade
g=0.9/np.percentile(np.abs(np.concatenate([L,R])),99.5); L=np.tanh(L*g*1.15); R=np.tanh(R*g*1.15)
m=max(np.abs(L).max(),np.abs(R).max()); L/=m*1.02; R/=m*1.02
with wave.open(out,'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.stack([L,R],1)*32767).astype('<i2').tobytes())
print(out,dur)
