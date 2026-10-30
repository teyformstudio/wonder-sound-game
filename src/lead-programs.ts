import { STUDIO_LEAD } from './studio-bank';
import type { VoiceProgram } from './synthesis';
// A focused voice design per instrument: moving upper spectrum plus a stable body.
const detail: Record<string, Partial<VoiceProgram>> = {
  cowbell: {partials:[[1,1],[1.483,.7],[2,.16],[2.966,.11]],partialDecay:.85,decay:.19,release:.13,bodyLevel:.08},
  brightSaw: {detune:[-11,0,11],stereoSpread:.65,bodyLevel:.2,sustain:.72,filterSlope:24,cutoff:7200,sweep:3100,filterAttack:.014,release:.2},
  pulseLead: {detune:[-5,5],stereoSpread:.42,harmonics:[1,.2,.07],bodyLevel:.18,partialDecay:.42,filterAttack:.012,sweep:1900,sustain:.68},
  acidLead: {bodyLevel:.16,resonance:2.4,filterSlope:24,cutoff:7800,sweep:900,filterAttack:.008,decay:.2,sustain:.4},
  fmSpark: {fm:1.85,ratio:2.005,harmonics:[1,.16,.055],bodyLevel:.18,partialDecay:.8,decay:.26,release:.19},
  digitalBell: {partials:[[1,1],[2,.22],[2.76,.25],[4,.07],[5.4,.08]],bodyLevel:.14,partialDecay:1.15,decay:.38,release:.3},
  softMallet: {partials:[[1,1],[2,.18],[3.99,.2],[6.7,.035]],bodyLevel:.17,partialDecay:1.1,decay:.28,release:.2},
  glassPluck: {partials:[[1,1],[2.01,.36],[3.96,.13],[6.02,.045]],bodyLevel:.17,partialDecay:.9,detune:[-2,2],stereoSpread:.3,decay:.32,release:.23},
  hyperLead: {detune:[-16,0,16],stereoSpread:.75,bodyLevel:.24,cutoff:7800,sweep:3600,filterAttack:.012,sustain:.7,release:.18},
  vowelLead: {bodyLevel:.2,detune:[-6,6],stereoSpread:.45,cutoff:4100,sweep:2300,sustain:.72,formants:[650,1150,2550]},
  airyFlute: {harmonics:[1,.25,.11,.035],bodyLevel:.1,partialDecay:.5,attack:.028,sustain:.84,release:.2},
  ney: {harmonics:[1,.28,.14,.05],bodyLevel:.12,partialDecay:.65,cutoff:4100,attack:.03,sustain:.82},
  pluckedStrings: {harmonics:[1,.5,.24,.13,.055],bodyLevel:.2,partialDecay:1.2,decay:.25,release:.17,cutoff:5700,sweep:1900},
  electricGuitar: {}, nylonLead: {},
  orientalPluck: {harmonics:[1,.5,.3,.15,.07],bodyLevel:.19,partialDecay:1.3,decay:.32,release:.23,filterAttack:.006,sweep:2000},
  violinLead: {detune:[-3,3],stereoSpread:.26,harmonics:[1,.16],bodyLevel:.17,cutoff:4400,attack:.045,sustain:.85,filterAttack:.05,sweep:2800},
  brassStab: {detune:[-8,0,8],stereoSpread:.45,bodyLevel:.24,filterSlope:24,filterAttack:.018,cutoff:6100,sweep:1900,decay:.18,sustain:.58,release:.14},
  chiptunePulse: {harmonics:[1,.14],bodyLevel:.17,partialDecay:.45,sustain:.46,decay:.11,release:.055},
  whisperLead: {harmonics:[1,.25,.1],fm:.5,ratio:2.002,bodyLevel:.17,partialDecay:.6,detune:[-3,3],stereoSpread:.38,sustain:.8,release:.27},
};
export function leadProgram(voice: keyof typeof STUDIO_LEAD): VoiceProgram {
  return {...STUDIO_LEAD[voice].program,...detail[voice],drive:undefined};
}
