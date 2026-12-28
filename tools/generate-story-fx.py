"""Generate original, non-musical foley for the hidden story prologue."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
import subprocess,tempfile
SR=22050
rng=np.random.default_rng(141)
def noise(n,lo,hi):
    return sosfilt(butter(3,[lo,hi],fs=SR,btype='bandpass',output='sos'),rng.normal(0,1,n))
def time(sec):
    return np.arange(int(SR*sec))/SR
def thud(t,at=.0,decay=18):
    d=np.maximum(t-at,0)
    return (t>=at)*np.exp(-d*decay)*(1-np.exp(-d*130))*(.47*noise(len(t),45,160)+.65*noise(len(t),180,1900))
def write_fx(name,x,peak):
    x=x/max(1e-8,np.max(np.abs(x)))*peak
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'foley.wav';write(path,SR,(x*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-b:a','64k',str(Path(__file__).resolve().parents[1]/'assets'/('story-'+name+'.mp3'))],check=True)
t=time(.60);x=thud(t,.012)+.23*thud(t,.15,24)+.10*thud(t,.31,18);write_fx('step',x,.36)
t=time(4.0);env=np.minimum(t/.55,1)*np.exp(-t*.52)*np.minimum((4-t)/.3,1);x=(noise(len(t),24,110)*.75+noise(len(t),130,560)*.24)*env;write_fx('wake',x,.44)
t=time(1.65);env=np.minimum(t/.035,1)*np.minimum((1.65-t)/.12,1)*(0.35+0.65*(np.sin(2*np.pi*7.7*t)>.22));x=env*(noise(len(t),190,6500)*.62+noise(len(t),42,390)*.4);write_fx('static',x,.38)
t=time(1.15);env=np.minimum(t/.18,1)*np.exp(-np.maximum(t-.20,0)*5.5);x=env*(noise(len(t),60,550)*.8+noise(len(t),550,3000)*.6)+thud(t,.28,13)*.5;write_fx('grab',x,.60)
t=time(.70);env=np.minimum(t/.012,1)*np.minimum((.7-t)/.12,1)*np.exp(-t*3.5);x=env*noise(len(t),420,3500)+thud(t,.02,35)*.45;write_fx('comms',x,.29)
t=time(2.4);x=np.zeros(len(t))
for at,a in [(0.08,.7),(.41,.5),(.92,.9),(1.26,.55),(1.61,.7),(1.92,.5)]:
    x+=a*thud(t,at,26)
x=sosfilt(butter(2,680,fs=SR,output='sos'),x);write_fx('prep',x,.33)
