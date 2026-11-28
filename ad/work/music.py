# Originale Musik (keine Fremdrechte): Synth-Pad, Arpeggio, Bass, Kick, Hi-Hat. Nutzung: music.py <sekunden> <bpm> <out.wav>
import numpy as np, sys, wave
dur=float(sys.argv[1]); bpm=float(sys.argv[2]); out=sys.argv[3]; sr=44100
n=int(dur*sr); t=np.arange(n)/sr; beat=60/bpm
L=np.zeros(n); R=np.zeros(n)
def add(sig,at,pan=0.5,g=1.0):
    i=int(at*sr); 
    if i>=n: return
    s=sig[:n-i]*g; L[i:i+len(s)]+=s*(1-pan)*1.4; R[i:i+len(s)]+=s*pan*1.4
def env(m,a,d): x=np.arange(m)/sr; return np.minimum(1,x/a)*np.exp(-x/d)
mid=lambda k:440*2**((k-69)/12)
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
bar=beat*4
# Pad
for b in range(int(dur/bar)+1):
    ch=prog[b%4]; m=int(bar*sr*1.02); x=np.arange(m)/sr
    pad=sum(np.sin(2*np.pi*mid(k)*(1+d)*x)+0.5*np.sin(2*np.pi*mid(k)*2*(1+d)*x) for k in ch for d in (-0.003,0.003))
    pad*=np.minimum(1,x/0.6)*np.minimum(1,(bar*1.02-x)/0.5)*0.05
    add(pad,b*bar,0.5)
# Bass (Achtel)
for s in range(int(dur/(beat/2))+1):
    ch=prog[(s//8)%4]; k=ch[0]-24; m=int(beat*0.5*sr); x=np.arange(m)/sr
    add(np.sin(2*np.pi*mid(k)*x)*env(m,0.005,0.2)*0.30,s*beat/2,0.5)
# Arpeggio
for s in range(int(dur/(beat/4))+1):
    ch=prog[(s//16)%4]; k=ch[[0,1,2,1][s%4]]+12; m=int(beat*0.5*sr); x=np.arange(m)/sr
    tone=(np.sin(2*np.pi*mid(k)*x)+0.4*np.sin(2*np.pi*mid(k)*2*x))*env(m,0.003,0.12)*0.10
    add(tone,s*beat/4,0.25+0.5*((s%8)/8))
# Kick + Hat + Clap
rng=np.random.default_rng(3)
for s in range(int(dur/beat)+1):
    m=int(0.30*sr); x=np.arange(m)/sr
    add(np.sin(2*np.pi*(46+90*np.exp(-x*28))*x)*np.exp(-x/0.12)*0.9,s*beat,0.5)
    h=rng.standard_normal(int(0.05*sr))*np.exp(-np.arange(int(0.05*sr))/sr/0.012)*0.07
    add(h,s*beat+beat/2,0.62)
    if s%2==1:
        c=rng.standard_normal(int(0.18*sr))*np.exp(-np.arange(int(0.18*sr))/sr/0.05)*0.12; add(c,s*beat,0.45)
# Riser vor dem Ende
r=int(2.5*sr); rs=np.cumsum(rng.standard_normal(r))*0; x=np.arange(r)/sr
ris=np.sin(2*np.pi*(200+900*(x/2.5)**2)*x)*(x/2.5)**2*0.10+rng.standard_normal(r)*(x/2.5)**3*0.04
add(ris,max(0,dur-4.8),0.5)
# Intro-/Outro-Blende
fade=np.minimum(1,t/1.5)*np.minimum(1,(dur-t)/1.2)
L*=fade; R*=fade
m=max(np.abs(L).max(),np.abs(R).max()); L/=m*1.15; R/=m*1.15
with wave.open(out,'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.stack([L,R],1)*32767).astype('<i2').tobytes())
print(out)
