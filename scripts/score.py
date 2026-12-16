"""Render the six original 16-bar loops. Optional authoring tool: numpy, scipy, ffmpeg."""
from functools import lru_cache
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(273)
TAU = 2 * np.pi
ROOT = Path(__file__).resolve().parents[1]
# Each character is an eighth note, '-' sustains, '.' rests. Numbers index a pentatonic scale.
scale = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79]
phrases = [
    '3-456-54 2--12-4. 3-45-64- 5---.543',
    '2.124-52 3--4568- 75.43542 1---..12',
    '6-8-975- 4-565-43 2-4-5421 3---.345',
    '8.867-65 4-54.321 2-35-432 1-----..',
    '5-3.2532 0--2.234 5.565-32 3---..34',
    '5--48-76 7-5.4-23 23.45321 2----.23',
    '4.344.56 7.57.54- 3.235.43 2---1.23',
    '4-678-76 5-6.5-43 2.354-32 1---..34',
    '3---45-4 2-1-2--. 3-4-5-6- 5---4-3-',
    '2--14-52 3--45-6- 7-5-432- 1-----..',
    '6-6.5-34 2.2.4-54 3-3.4564 5-55..43',
    '2-2.4-52 3.345.68 7.753542 1---1-2-',
    '8-6.4534 7-5.4-54 6-8.9764 5--4.345',
    '6-8-7.65 4-54.32. 2.353-42 1--.1234',
]
# name, tempo, transposition, lead, second lead, phrases, percussion density
scores = [
    ('home', 108, 2, 'zither', 'flute', [0,1,2,3], 1),
    ('dunhuang', 116, 2, 'lute', 'flute', [4,5,0,1], 2),
    ('guangzhou', 126, 5, 'lute', 'zither', [6,7,10,11], 3),
    ('nanchang', 102, 0, 'flute', 'zither', [8,9,2,3], 1),
    ('taiyuan', 122, 3, 'zither', 'flute', [10,11,6,7], 3),
    ('supernight', 130, 4, 'synth', 'lute', [12,13,2,3], 4),
]
# Bass and harmony for each bar.
chords = [
    [36,55,60,64,69], [43,55,59,62,69], [40,55,59,64,67], [33,52,57,60,64],
    [38,53,57,62,65], [36,52,55,60,64], [31,50,55,57,62], [36,55,60,64,67],
    [41,53,57,60,64], [40,52,55,59,64], [38,53,57,60,65], [33,52,57,60,64],
    [41,53,57,60,65], [40,55,60,64,67], [31,50,55,57,62], [36,52,55,60,64],
]

def filter_sound(signal, cutoff, kind='lowpass'):
    return sosfilt(butter(2, cutoff, kind, fs=SR, output='sos'), signal)

@lru_cache(maxsize=280)
def voice(name, note, length):
    f = 440 * 2**((note - 69)/12)
    t = np.arange(round((length + (1.25 if name in ['bell', 'zither', 'lute'] else .22))*SR))/SR
    p = f*TAU*t
    env = lambda attack, release: (1-np.exp(-t/attack))*np.exp(-np.maximum(t-length,0)/release)
    noise = rng.standard_normal(len(t))
    if name in ['lute','zither']:
        # Stiff string harmonics, tunable pluck position and a pitch scoop on the attack.
        y = np.zeros_like(t)
        decay = .46 if name=='lute' else .72
        for i in range(1,13):
            phase = i*(p*(1+.000052*i*i) - .44*np.exp(-t*78) + .12*np.sin(t*30)*np.minimum(1,t*2))
            y += np.sin(phase)*np.sin(.59*i)*np.exp(-t*(i**.63)/decay)/i**.98
        y += .19*filter_sound(noise,5000)*np.exp(-t*150)
        y *= env(.002, decay*.5)
    elif name=='flute':
        v = p + .35*np.exp(-t*43)+.38*np.sin(t*TAU*5.5)*np.minimum(t*3,1)
        y = (.68*np.sin(v)+.17*np.sin(2*v)+.1*np.sin(3*v)+.04*np.sin(4*v))
        y += .09*filter_sound(noise,[1500,5000],'bandpass')
        y *= env(.037,.042) * (.86+.045*np.sin(34*t))
    elif name=='bell':
        y = (np.sin(p)+.35*np.sin(p*2.006)+.21*np.sin(p*3.98)*np.exp(-t*12))*np.exp(-t*3.6)*env(.001,.3)
    elif name=='bass':
        y = (.85*np.sin(p)+.23*np.sin(p*2)+.1*np.sin(p*3))*env(.013,.044)*np.exp(-t*1.7)
    elif name=='synth':
        y = sum(np.sin(p*i*d)/i for d in [.997,1.003] for i in range(1,6))*.33
        y *= env(.006,.06)*np.exp(-t*2.5)
    elif name=='pad':
        y = (np.sin(p*.998)+np.sin(p*1.002)+.27*np.sin(p*2.001))*.4*env(.19,.065)
    elif name=='drum':
        v = p - 6*np.exp(-t*50)
        y = (np.sin(v)+.4*np.sin(v*1.57)+.21*np.sin(v*2.3))*np.exp(-t*9)
        y += filter_sound(noise,2600)*np.exp(-t*27)*.45
    elif name=='kick':
        y = np.sin(t*TAU*58-11*np.exp(-t*45))*np.exp(-t*11)
    elif name=='wood':
        y = (.7*np.sin(p)+.35*np.sin(p*1.44)+.22*noise)*np.exp(-t*40)
    elif name=='clap':
        y = filter_sound(noise,[780,6800],'bandpass')
        y *= sum(np.exp(-np.abs(t-i)*133) for i in [0,.013,.027])+.4*np.exp(-t*19)
    elif name=='hat':
        y = filter_sound(noise,7200,'highpass')*np.exp(-t*58)
    elif name=='crash':
        y = filter_sound(noise,6000,'highpass')*np.exp(-t*3)
    y[-800:] *= np.linspace(1,0,800)
    return y.astype('float32')

def render(name,bpm,key,lead,answer,sections,energy):
    beat = 60/bpm
    n = round(SR*beat*64)
    mix = np.zeros((n,2))
    def play(inst,note,start,length,gain,pan=0):
        pitch = note+key if inst in ['bass','lute','zither','flute','synth','pad','bell'] else note
        y = voice(inst,pitch,round(length*beat,3))
        index = round(start*beat*SR) % n
        part = y[:,None]*np.sqrt([1-pan,1+pan])*gain
        count = min(n-index,len(part))
        mix[index:index+count] += part[:count]
        mix[:len(part)-count] += part[count:]
    for bar,notes in enumerate(chords):
        pos = bar*4
        for j,note in enumerate(notes[1:]):
            play('pad',note,pos,3.92,.085,(-1)**j*.55)
        for j in range(8):
            time = pos + j*.5
            if j in [0,4,7] or (energy>1 and j==3):
                play('bass',notes[0]+(12 if j==7 else 0),time,.39 if j%2 else 1.35,.32)
            if j in ([0,2,3,5,6,7] if bar%2 else [0,1,3,4,6]):
                arp = notes[1+[0,1,2,3,1,2,3,2][j]]
                play('lute' if lead!='lute' else 'zither',arp,time+.016,.46,.14+(.03 if j%2 else 0),(-1)**j*.48)
            if j%2 or energy==4:
                play('hat',0,time+.014,.15,.066 if j%2 else .03,.26)
            if j in [0,4] or (energy>=3 and j in [2,6]):
                play('kick',0,time,.55,.37 if energy==4 else .25)
            if j in [2,6]:
                play('clap',0,time+.01,.35,.155 if energy>=3 else .09,-.17)
            if j in [3,6] and bar%2:
                play('wood',78 if j==3 else 81,time,.17,.114,.52)
            if energy>=2 and (j in [0,3,4] or (bar%4==3 and j>=5)):
                play('drum',45 if j%2 else 41,time,.56,.15 if j else .21,-.25)
        if bar%4==0:
            play('crash',0,pos,1.8,.07)
        if bar%4==3:
            for j in range(4):
                play('bell',scale[[3,4,5,6][j]]+12,pos+3+j*.25,.35,.055,-.32)
    for block,section in enumerate(sections):
        melody = phrases[section].replace(' ','')
        assert len(melody)==32
        for i,char in enumerate(melody):
            if not char.isdigit(): continue
            steps = 1
            while i+steps<32 and melody[i+steps]=='-': steps+=1
            pitch = scale[int(char)]
            start = block*16+i*.5
            chosen = lead if block%2==0 else answer
            play(chosen,pitch,start,steps*.485,.34 if chosen=='flute' else .44,.07)
            if block>=2 and i%4==0:
                play('bell',pitch+12,start,.48,.075,-.18)
            if steps>=3:
                play('zither',pitch-12,start+1,.6,.135,.44)
    # One short stereo room. Fold the tail over the start for seamless looping.
    for side in [0,1]:
        t = np.arange(SR)/SR
        ir = filter_sound(rng.normal(size=len(t)),6800)*np.exp(-t*6)
        ir[:850]=0
        ir /= np.linalg.norm(ir)
        wet = fftconvolve(mix[:,side],ir)
        wet[:len(wet)-n] += wet[n:]
        mix[:,side] += wet[:n]*.17
    mix = filter_sound(mix.T,36,'highpass').T
    mix = .87*np.tanh(mix*(.19/np.std(mix)))
    path = ROOT/'public'/'sound'/f'{name}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
                    '-c:a','libmp3lame','-b:a','112k',str(path)],input=mix.astype('<f4').tobytes(),check=True)
    print(name,round(n/SR,2),'s',path.stat().st_size,'bytes',flush=True)

if __name__=='__main__':
    for score in scores:
        if len(sys.argv)<2 or score[0] in sys.argv[1:]:
            render(*score)
