export const BASS_IDS = [
  "round",
  "picked",
  "sub808",
  "moog",
  "fm",
  "acid",
  "reese",
  "tranceBass",
  "slapHouse",
  "overdrive808",
  "reeseDeep",
  "reeseWide",
] as const;
export type CuratedBassId = (typeof BASS_IDS)[number];
export const BASS_LABELS: Record<
  CuratedBassId,
  { en: string; ru: string; es: string }
> = {
  round: { en: "Finger bass", ru: "Бас-гитара пальцами", es: "Bajo con dedos" },
  picked: {
    en: "Picked bass",
    ru: "Бас-гитара медиатором",
    es: "Bajo con púa",
  },
  sub808: { en: "Clean 808", ru: "Чистый 808", es: "808 limpio" },
  moog: { en: "Analog bass", ru: "Аналоговый бас", es: "Bajo analógico" },
  fm: { en: "FM bass", ru: "FM-бас", es: "Bajo FM" },
  acid: { en: "Acid bass", ru: "Кислотный бас", es: "Bajo ácido" },
  reese: { en: "Reese bass", ru: "Reese-бас", es: "Bajo Reese" },
  tranceBass: { en: "Trance pluck", ru: "Транс-щипок", es: "Punteo trance" },
  slapHouse: { en: "Slap house", ru: "Slap House", es: "Slap house" },
  overdrive808: {
    en: "Overdrive 808",
    ru: "808 с овердрайвом",
    es: "808 con overdrive",
  },
  reeseDeep: {
    en: "Deep DnB Reese",
    ru: "Глубокий DnB Reese",
    es: "Reese DnB profundo",
  },
  reeseWide: {
    en: "Wide DnB Reese",
    ru: "Широкий DnB Reese",
    es: "Reese DnB amplio",
  },
};
export const LEGACY_BASS_IDS = [
  "soft",
  "round",
  "disco",
  "tuba",
  "wood",
  "fm",
  "sub",
  "acid",
  "growl",
  "sub808",
  "reese",
  "pluck",
  "sinepluck",
  "slap",
  "picked",
  "moog",
  "wobble",
  "digital",
  "chip",
  "cello",
  "clean808",
  "dirty808",
  "long808",
  "logDrum",
  "deepPluck",
  "acidSquare",
  "rubberSub",
  "analogSaw",
  "octaveBass",
  "neuroBass",
  "hollowBass",
  "garageOrgan",
  "mutedBass",
  "fretless",
  "uprightDark",
  "electricPick",
  "synthBrassBass",
  "fmMetalBass",
  "tranceBass",
  "softTriangle",
];
export function normalizeBassVoice(id: string): CuratedBassId {
  if ((BASS_IDS as readonly string[]).includes(id)) return id as CuratedBassId;
  if (/808|^sub$|rubberSub/i.test(id)) return "sub808";
  if (/acid|electricPick/i.test(id)) return "acid";
  if (/reese|growl|neuro|wobble/i.test(id)) return "reese";
  if (/fm|digital|slap|logDrum/i.test(id)) return "fm";
  if (/pluck|muted|chip|disco/i.test(id)) return "tranceBass";
  if (/wood|upright|fretless/i.test(id)) return "round";
  return "moog";
}
