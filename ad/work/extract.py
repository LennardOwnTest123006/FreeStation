import json,base64,glob,sys,os,re
# usage: extract.py <prefix> "<text1>" "<text2>" ...  -> ordnet die neuesten N Synthese-Dateien nach Dateizeit den Texten zu
prefix=sys.argv[1]; texts=sys.argv[2:]
files=sorted(glob.glob('/root/.claude/projects/-home-user-FreeStation/07a2ef76-95e3-58b5-ade0-4cc0882d05f6/tool-results/mcp-Speko-audio_synthesize-*.txt'), key=lambda f:int(re.search(r'synthesize-(\d+)-',f).group(1)))
files=files[-len(texts):]
os.makedirs('vo',exist_ok=True)
for i,(f,t) in enumerate(zip(files,texts)):
    d=json.load(open(f)); j=None
    for it in d:
        try: j=json.loads(it['text']); break
        except Exception: pass
    out=f'vo/{prefix}{i+1:02d}.wav'; open(out,'wb').write(base64.b64decode(j['audio_base64']))
    words=len(t.split()); print(out, round(j['duration_seconds'],2),'s',words,'Wörter', round(words/j['duration_seconds'],2),'w/s', '|', t)
