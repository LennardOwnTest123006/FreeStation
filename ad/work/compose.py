# Schnitt: baut aus den echten Aufnahmen (clips/), Karten, Sprecher (vo_t/) und Musik beide Werbefilme. Aufruf: compose.py 20|120
import subprocess, sys, os, json
W,H,FPS=1920,1080,30
FD='/usr/share/fonts/opentype/inter/'
SEMI=FD+'Inter-SemiBold.otf'; BOLD=FD+'InterDisplay-Bold.otf'; MED=FD+'Inter-Medium.otf'; LIGHT=FD+'InterDisplay-Light.otf'
ORANGE='0xff8a1f'
os.makedirs('seg',exist_ok=True)
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode())
def run(cmd): 
    r=subprocess.run(cmd,capture_output=True,text=True)
    if r.returncode: print(' '.join(cmd)); print(r.stderr[-1500:]); sys.exit(1)
def esc(s): return s.replace('\\','\\\\').replace(':','\\:').replace("'","\u2019").replace('%','\\%')
def cap_filter(text,d):
    if not text: return ''
    a=f"if(lt(t,0.35),0,if(lt(t,0.8),(t-0.35)/0.45,if(lt(t,{d-0.4:.2f}),1,max(0,({d:.2f}-t)/0.4))))"
    y=f"h-150+if(lt(t,0.8),(0.8-t)*22,0)"
    return (f",drawtext=fontfile={SEMI}:text='{esc(text.upper())}':fontsize=26:fontcolor=white:alpha='{a}':x=96:y='{y}':box=1:boxcolor=black@0.55:boxborderw=22"
            f",drawbox=x=96:y=h-100:w='60*min(1,max(0,(t-0.5)/0.5))*({a})':h=4:color={ORANGE}@1:t=fill")
def seg_clip(i,clip,ss,d,cap):
    out=f'seg/s{i:03d}.mp4'; src=f'clips/{clip}.mp4'; avail=dur(src)-ss
    # reicht der Clip nicht, wird er leicht gedehnt (max 1.35x), danach letztes Bild halten
    st=1.0
    if avail<d: st=min(1.35,d/max(avail,0.1))
    # sanfter Kameraflug: leichter Zoom + Drift (Crop auf vergrößertem Bild)
    z=1.0+0.06
    pan=f"crop={W}:{H}:x='(in_w-{W})*min(1,t/{d:.3f})*{0.35 if i%2 else 0.65}+(in_w-{W})*{0.325 if i%2 else 0.175}':y='(in_h-{H})*(0.5-0.35*min(1,t/{d:.3f}))'"
    vf=(f"setpts={st}*PTS,tpad=stop_mode=clone:stop_duration=3,scale={int(W*z)}:{int(H*z)}:flags=lanczos,{pan},fps={FPS},setsar=1,format=yuv420p"
        f",fade=t=in:st=0:d=0.10:color=black{cap_filter(cap,d)}")
    run(['ffmpeg','-v','error','-y','-ss',f'{ss:.3f}','-i',src,'-t',f'{d:.3f}','-vf',vf,'-an','-c:v','libx264','-preset','fast','-crf','16',out])
    return out
def seg_card(i,lines,d,sub=None):
    """Text-Karte: Hintergrund mit sanft wanderndem Licht, Zeilen blenden nacheinander ein (Editorial-Schrift)."""
    out=f'seg/s{i:03d}.mp4'
    f=f"[0:v]scale=2400:1350,crop={W}:{H}:x='(in_w-{W})*(0.3+0.4*t/{d:.2f})':y='(in_h-{H})*0.5',fps={FPS},format=yuv420p"
    y0=H//2-(len(lines)*130)//2
    for k,(txt,col) in enumerate(lines):
        t0=0.25+0.55*k; a=f"min(1,max(0,(t-{t0:.2f})/0.5))*min(1,max(0,({d:.2f}-t)/0.3))"
        f+=f",drawtext=fontfile={BOLD}:text='{esc(txt)}':fontsize=112:fontcolor={col}:alpha='{a}':x=(w-text_w)/2:y='{y0+130*k}+(1-min(1,max(0,(t-{t0:.2f})/0.5)))*40'"
    f+=",fade=t=in:st=0:d=0.1"
    run(['ffmpeg','-v','error','-y','-loop','1','-framerate',str(FPS),'-i','assets/bg.png','-t',f'{d:.3f}','-vf',f.replace('[0:v]',''),'-an','-c:v','libx264','-preset','fast','-crf','16',out])
    return out
def seg_end(i,d,short=False):
    out=f'seg/s{i:03d}.mp4'
    qr=f"[1:v]format=rgba,fade=t=in:st=0.6:d=0.5:alpha=1,fade=t=out:st={d-0.01:.2f}:d=0.01:alpha=1[q]"
    f=(f"[0:v]scale=2400:1350,crop={W}:{H}:x='(in_w-{W})*(0.5+0.2*t/{d:.2f})':y='(in_h-{H})*0.5',fps={FPS},format=yuv420p[b];{qr};[b][q]overlay=x=W-w-190:y=(H-h)/2:format=auto"
       f",drawtext=fontfile={BOLD}:text='FreeStation':fontsize=150:fontcolor=white:alpha='min(1,max(0,(t-0.2)/0.5))':x=140:y='300+(1-min(1,max(0,(t-0.2)/0.5)))*40'"
       f",drawtext=fontfile={LIGHT}:text='Free. Forever.':fontsize=72:fontcolor={ORANGE}:alpha='min(1,max(0,(t-0.7)/0.5))':x=146:y=480"
       f",drawtext=fontfile={SEMI}:text='DOWNLOAD FOR WINDOWS':fontsize=28:fontcolor=white:alpha='min(1,max(0,(t-1.1)/0.5))':x=148:y=640"
       f",drawtext=fontfile={MED}:text='github.com/LennardOwnTest123006/FreeStation/releases':fontsize=30:fontcolor=white@0.9:alpha='min(1,max(0,(t-1.3)/0.5))':x=146:y=690"
       f",drawtext=fontfile={MED}:text='Made by Lennard Pahl  ·  CC BY-NC 4.0':fontsize=24:fontcolor=white@0.55:alpha='min(1,max(0,(t-1.6)/0.5))':x=148:y=H-110"
       f",fade=t=out:st={d-0.6:.2f}:d=0.6")
    run(['ffmpeg','-v','error','-y','-loop','1','-framerate',str(FPS),'-i','assets/bg.png','-loop','1','-framerate',str(FPS),'-i','assets/qrcard.png','-t',f'{d:.3f}','-filter_complex',f,'-an','-c:v','libx264','-preset','fast','-crf','16',out])
    return out

def build(name,segs,vo,music,total):
    """segs: Liste von Segment-Dateien in Reihenfolge; vo: [(Datei, Startzeit)]"""
    with open(f'seg/{name}.txt','w') as f:
        for s in segs: f.write(f"file '{os.path.abspath(s)}'\n")
    run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'seg/{name}.txt','-c','copy',f'seg/{name}_v.mp4'])
    ins=['-i',music]; fl=[]; lab=[]
    for k,(wav,at) in enumerate(vo):
        ins+=['-i',wav]; fl.append(f"[{k+1}:a]adelay={int(at*1000)}|{int(at*1000)},apad,atrim=0:{total}[v{k}]"); lab.append(f'[v{k}]')
    fl.append(''.join(lab)+f"amix=inputs={len(vo)}:normalize=0,volume=1.0[vo]")
    fl.append("[vo]asplit=2[vo1][vo2]")
    fl.append(f"[0:a]atrim=0:{total},volume=0.55[m];[m][vo1]sidechaincompress=threshold=0.02:ratio=9:attack=15:release=450[md]")
    fl.append(f"[md][vo2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=9,afade=t=out:st={total-1.0:.2f}:d=1.0[a]")
    run(['ffmpeg','-v','error','-y']+ins+['-filter_complex',';'.join(fl),'-map','[a]',f'seg/{name}_a.wav'])
    out=f'../FreeStation-ad-{name}.mp4'
    run(['ffmpeg','-v','error','-y','-i',f'seg/{name}_v.mp4','-i',f'seg/{name}_a.wav','-t',f'{total}','-c:v','copy','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',out])
    print(name,'->',out,dur(out),'s')

V=lambda n: f'vo_t/{n}.wav'
which=sys.argv[1]
if which=='20':
    plan=[('boot',0.2,3.0,None),('home',1.2,3.2,'Pick a game'),('play_vektor',0.6,2.3,'Free games'),('play_hop',1.5,2.0,None),('play_snake',1.0,2.0,None),('store',2.5,2.2,'The store'),('tv',3.0,2.5,'On your TV')]
    segs=[seg_clip(i,*p) for i,p in enumerate(plan)]; segs.append(seg_end(len(segs),2.8))
    build('20s',segs,[(V('a01'),0.5),(V('a02'),3.3),(V('n01'),6.3),(V('n02'),12.6),(V('n03'),17.5)],'assets/music20.wav',20.0)
else:
    GAP=0.85
    # b01..b17: (Clips mit Startzeit, Beschriftung)
    plan={1:('card',[('Every PC is already',  'white'),('a gaming machine.','white')]),
          2:('card',[('It just doesn\u2019t feel',  'white'),('like one.',ORANGE)]),
          3:('clips',[('boot',0.0),('home',0.6)],'This is FreeStation'),
          4:('clips',[('home',2.5),('hero',0.0)],'Controller · keyboard · mouse · phone'),
          5:('clips',[('hero',0.0),('play_hop',1.5),('play_vektor',0.6)],'Pick. Play.'),
          6:('clips',[('play_vektor',3.0),('play_snake',1.0),('play_prism',1.0)],'No ads · No purchases · No tracking'),
          7:('clips',[('store',0.0)],'The store'),
          8:('clips',[('account',0.5),('play_2048',1.5)],'Saves follow you'),
          9:('clips',[('play_orbit',0.5)],'Leaderboards'),
          10:('clips',[('pc',0.3),('play_snake',3.5)],'Steam · Epic · your own games'),
          11:('clips',[('tv',0.0),('setup',0.5)],'Console setup'),
          12:('clips',[('osk',0.4),('quick',0.2)],'Controller ready'),
          13:('clips',[('media',0.0),('play_2048',3.5)],'YouTube · Web in dark mode'),
          14:('clips',[('lang',0.0)],'44 languages'),
          15:('clips',[('about',0.0),('home',3.0)],'Updates itself'),
          16:('clips',[('play_prism',2.5),('play_hop',3.5),('hero',0.5)],'Your PC finally feels like a console'),
          17:('end',)}
    segs=[]; vo=[]; t=0.0; i=0
    segs.append(seg_card(i,[('FreeStation','white')],1.4)); i+=1; t+=1.4
    for n in range(1,18):
        d=dur(V(f'b{n:02d}'))+GAP; p=plan[n]
        if n==17: d=dur(V('b17'))+3.2
        vo.append((V(f'b{n:02d}'),t+0.2))
        if p[0]=='card': segs.append(seg_card(i,p[1],d)); i+=1
        elif p[0]=='end': segs.append(seg_end(i,d)); i+=1
        else:
            k=len(p[1]); piece=d/k
            for j,(c,ss) in enumerate(p[1]): segs.append(seg_clip(i,c,ss,piece,p[2] if j==0 else None)); i+=1
        t+=d
    print('Gesamt',t)
    build('2min',segs,vo,'assets/music120.wav',round(t,2))
