import numpy as np, subprocess, pathlib
from scipy.signal import butter,sosfilt
sr=22050
out=pathlib.Path(__file__).resolve().parents[1]/'assets/audio';out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(81437)
# Four original 8-bar arrangements, in related keys. Tails wrap to the start.
themes={
 'home':(78,[[50,57,60,65],[46,53,57,62],[48,55,60,64],[45,52,55,60]],[[69,65,64,62],[65,62,60,57],[67,64,62,60],[64,60,57,60]],(0.15,0.12,0.04)),
 'island':(92,[[45,52,55,60],[48,55,59,64],[43,50,55,59],[46,53,57,62]],[[76,72,69,67],[71,74,72,67],[74,71,67,62],[69,65,67,72]],(0.13,0.11,0.09)),
 'city':(72,[[50,57,60,65],[51,58,62,65],[48,55,60,63],[45,52,58,61]],[[65,69,72,69],[70,67,65,62],[67,63,60,63],[64,61,58,57]],(0.12,0.13,0.035)),
 'caves':(64,[[45,52,60,64],[41,48,57,60],[43,50,58,62],[40,47,55,59]],[[76,72,69,72],[77,72,69,65],[74,70,67,70],[71,67,64,67]],(0.15,0.095,0.015)),
 'temple':(70,[[47,54,59,62],[43,50,55,59],[45,52,57,60],[42,49,54,57]],[[74,78,83,78],[79,74,71,74],[76,72,69,72],[73,69,66,69]],(0.13,0.12,0.028)),
}
def hz(n):return 440*2**((n-69)/12)
def note(n,dur,kind):
 t=np.arange(int(dur*sr))/sr;f=hz(n);p=2*np.pi*f*t
 if kind=='pad':
  env=np.minimum(1,t/.65)*np.minimum(1,(dur-t)/.8)
  a=(np.sin(p)+.30*np.sin(p*1.003)+.16*np.sin(p*2)+.08*np.sin(p*3))*env
 elif kind=='pluck':
  env=(1-np.exp(-t*100))*np.exp(-t*3.1)*np.minimum(1,(dur-t)/.08)
  a=(np.sin(p)+.45*np.sin(p*2.0)*np.exp(-t*5)+.2*np.sin(p*3.02)*np.exp(-t*9))*env
 else:
  env=(1-np.exp(-t*100))*np.exp(-14*t)*np.minimum(1,(dur-t)/.03)
  a=(np.sin(p)+.35*np.sin(p*1.6)+.25*np.sin(p*2.4))*env
 return a
for name,(bpm,chords,motifs,levels) in themes.items():
 if name=='temple': rng=np.random.default_rng(81437)
 beat=60/bpm;n=round(32*beat*sr);y=np.zeros((n,2))
 def put(a,at,vol,pan=0):
  i=(round(at*sr)+np.arange(len(a)))%n
  np.add.at(y[:,0],i,a*vol*np.sqrt((1-pan)/2));np.add.at(y[:,1],i,a*vol*np.sqrt((1+pan)/2))
 for b in range(8):
  chord=chords[b%4]; notes=motifs[b%4]; at=b*4*beat
  for j,m in enumerate(chord):
   put(note(m,4.35*beat,'pad'),at,levels[0]/4,(-.45+j*.3))
  for j,q in enumerate([0,1.5,2.5,3.25]):
   if b%2==1 and j==3:continue
   put(note(notes[j],1.9*beat,'pluck'),at+q*beat,levels[1],(-.28 if j%2==0 else .28))
  for q,m in [(0,chord[0]-12),(2,chord[1]-12)]:
   put(note(m,1.8*beat,'pluck'),at+q*beat,levels[0]*.9,0)
  for q in ([.5,1.5,2.5,3.5] if name=='island' else [1.5,3.5]):
   put(note(48 if q<2 else 55,.35,'perc'),at+q*beat,levels[2],.2)
 # periodic gentle air ambience, filtered and loop-crossfaded by wrapping
 noise=sosfilt(butter(2,[280,1800],btype='bandpass',fs=sr,output='sos'),rng.normal(size=n))
 noise*=.018/(noise.std()+1e-8)
 fade=min(sr,n//8);noise[:fade]*=np.linspace(0,1,fade);noise[-fade:]*=np.linspace(1,0,fade)
 y[:,0]+=noise*.45;y[:,1]+=np.roll(noise,173)*.45
 # short stereo space
 dry=y.copy()
 for delay,gain in [(.14,.14),(.29,.10),(.43,.065)]:
  y+=np.roll(dry[:,::-1],round(sr*delay),axis=0)*gain
 y=np.tanh(y*1.8); y*=.62/max(.62,np.max(np.abs(y)))
 pcm=(y*32767).astype('<i2')
 p=out/(name+'.mp3')
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(sr),'-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a','40k',str(p)],input=pcm.tobytes(),check=True)
 print(name,round(n/sr,2),p.stat().st_size,round(np.max(np.abs(y)),3))
