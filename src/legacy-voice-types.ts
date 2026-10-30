// Compatibility IDs retained without shipping retired synthesis recipes.
export type StudioDrumId =
  | "phonkKit"
  | "drillKit"
  | "technoKit"
  | "deepKit"
  | "jerseyKit"
  | "amapianoKit"
  | "reggaetonKit"
  | "hyperKit"
  | "liquidKit"
  | "neuroKit"
  | "futureGarageKit"
  | "breaksKit"
  | "tropicalKit"
  | "acousticDry"
  | "acousticRoom"
  | "brushJazz"
  | "boomBapDust"
  | "ukBassKit"
  | "futurePopKit"
  | "cinemaKit";
export type StudioBassId =
  | "clean808"
  | "dirty808"
  | "long808"
  | "logDrum"
  | "deepPluck"
  | "acidSquare"
  | "rubberSub"
  | "analogSaw"
  | "octaveBass"
  | "neuroBass"
  | "hollowBass"
  | "garageOrgan"
  | "mutedBass"
  | "fretless"
  | "uprightDark"
  | "electricPick"
  | "synthBrassBass"
  | "fmMetalBass"
  | "tranceBass"
  | "softTriangle";
export type LegacyStudioKeysId =
  | "grandPiano"
  | "feltPiano"
  | "uprightPiano"
  | "honkyPiano"
  | "suitcaseEP"
  | "wurli"
  | "dxPiano"
  | "softOrgan"
  | "gospelOrgan"
  | "churchOrgan"
  | "cloudPad"
  | "airPad"
  | "chorusPad"
  | "futureChords"
  | "nylonChords"
  | "steelGuitar"
  | "dreamBells"
  | "dulcimer"
  | "malletChords"
  | "retroPoly"
  | "slowStrings"
  | "pizzStrings"
  | "choirPad"
  | "analogPad"
  | "shimmerPad"
  | "organPluck";

export const LEGACY_STUDIO_KEY_IDS = [
  "grandPiano",
  "feltPiano",
  "uprightPiano",
  "honkyPiano",
  "suitcaseEP",
  "wurli",
  "dxPiano",
  "softOrgan",
  "gospelOrgan",
  "churchOrgan",
  "cloudPad",
  "airPad",
  "chorusPad",
  "futureChords",
  "nylonChords",
  "steelGuitar",
  "dreamBells",
  "dulcimer",
  "malletChords",
  "retroPoly",
  "slowStrings",
  "pizzStrings",
  "choirPad",
  "analogPad",
  "shimmerPad",
  "organPluck",
] as const;
