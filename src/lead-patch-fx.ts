import type { Engine } from './audio';
// Instrument voicing: audible stereo chorus, independent of the performance pads.
const AMOUNTS: Record<string, [number,number,number]> = {
  cowbell:[0.06,0.156,.035], brightSaw:[0.384,0.168,.06], pulseLead:[0.336,0.168,.055],
  acidLead:[0.144,0.132,.03], fmSpark:[0.216,0.204,.07], digitalBell:[0.156,0.228,.08],
  softMallet:[0.132,0.108,.085], glassPluck:[0.24,0.228,.08], hyperLead:[0.408,0.156,.055],
  vowelLead:[0.312,0.144,.06], airyFlute:[0.24,0.12,.11], ney:[0.168,0.12,.09],
  pluckedStrings:[0.18,0.156,.065], electricGuitar:[0.288,0.156,.055], nylonLead:[0.12,0.108,.065],
  orientalPluck:[0.168,0.204,.065], violinLead:[0.384,0.108,.1], brassStab:[0.228,0.096,.065],
  chiptunePulse:[0.18,0.144,.04], whisperLead:[0.36,0.156,.12],
};
type State={voices:Map<string,GainNode>;chorus:GainNode;echo:GainNode;room:GainNode;taps:DelayNode[];bpm:number};
const states=new WeakMap<Engine,State>();
export function leadPatchBus(e:Engine,voice:string):GainNode {
  const ctx=e.ctx;
  const gain=(v:number)=>{const g=ctx.createGain();g.gain.value=v;return g;};
  let state=states.get(e);
  if(!state){
    const chorus=gain(1),echo=gain(1),room=gain(1);
    // Two moving short taps: stereo thickness without detuning the dry centre.
    [-1,1].forEach((pan,i)=>{
      const tap=ctx.createDelay(.05),lfo=ctx.createOscillator(),depth=gain(.0022),side=ctx.createStereoPanner(),wet=gain(.65);
      tap.delayTime.value=.016+i*.005;lfo.frequency.value=.31+i*.12;side.pan.value=pan;
      lfo.connect(depth);depth.connect(tap.delayTime);chorus.connect(tap);tap.connect(side);side.connect(wet);wet.connect(e.leadBus);lfo.start();
    });
    const echoTone=ctx.createBiquadFilter();echoTone.type='lowpass';echoTone.frequency.value=5200;echo.connect(echoTone);
    const taps: DelayNode[] = [];
    [.25,.5,.75,1].forEach((beats,i)=>{
      const tap=ctx.createDelay(1),side=ctx.createStereoPanner(),wet=gain([.7,.5,.34,.22][i]);
      tap.delayTime.value=60/e.bpm*beats;side.pan.value=i%2 ? .65 : -.65;
      echoTone.connect(tap);tap.connect(side);side.connect(wet);wet.connect(e.leadBus);taps.push(tap);
    });
    const convolver=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.9),ctx.sampleRate);
    let seed=87301;
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);let low=0;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/2147483648-1;low+=(x-low)*.2;d[i]=low*Math.exp(-i/(ctx.sampleRate*.19))*Math.min(1,i/(ctx.sampleRate*.009));}}
    convolver.buffer=ir;const roomHP=ctx.createBiquadFilter();roomHP.type='highpass';roomHP.frequency.value=300;room.connect(roomHP);roomHP.connect(convolver);convolver.connect(e.leadBus);
    state={voices:new Map(),chorus,echo,room,taps,bpm:e.bpm};states.set(e,state);
  }
  if(state.bpm!==e.bpm){
    state.taps.forEach((tap,i)=>tap.delayTime.setTargetAtTime(60/e.bpm*[.25,.5,.75,1][i],ctx.currentTime,.04));
    state.bpm=e.bpm;
  }
  const cached=state.voices.get(voice);if(cached)return cached;
  const input=gain(1);input.connect(e.leadBus);
  const amounts=AMOUNTS[voice]??[.08,.055,.06];
  [state.chorus,state.echo,state.room].forEach((bus,i)=>{const send=gain(amounts[i]);input.connect(send);send.connect(bus);});
  state.voices.set(voice,input);return input;
}
