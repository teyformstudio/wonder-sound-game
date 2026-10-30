export const DRUM_KIT_IDS = [
  "acoustic",
  "rock",
  "house",
  "punchy",
  "trap",
  "techno",
  "techTrance",
  "hardstyle1",
  "dnb",
  "dubstepA",
  "dubstepB",
] as const;
export type SampleKitId = (typeof DRUM_KIT_IDS)[number];
export const DRUM_LABELS: Record<
  SampleKitId,
  { en: string; ru: string; es: string }
> = {
  acoustic: { en: "Acoustic", ru: "Акустика", es: "Acústica" },
  rock: { en: "Rock", ru: "Рок", es: "Rock" },
  house: { en: "House", ru: "Хауз", es: "House" },
  punchy: { en: "Pop Punch", ru: "Поп", es: "Pop" },
  techno: { en: "Techno", ru: "Техно", es: "Techno" },
  techTrance: { en: "Techno / Trance", ru: "Техно / Транс", es: "Techno / Trance" },
  hardstyle1: { en: "Hardstyle", ru: "Хардстайл", es: "Hardstyle" },
  trap: { en: "Trap", ru: "Трэп", es: "Trap" },
  dnb: { en: "DnB", ru: "ДнБ", es: "DnB" },
  dubstepA: { en: "Dubstep A", ru: "Дабстеп A", es: "Dubstep A" },
  dubstepB: { en: "Dubstep B", ru: "Дабстеп B", es: "Dubstep B" },
};
export const LEGACY_DRUM_IDS = [
  "hardstyle2",
  "soft",
  "punchy",
  "dub",
  "march",
  "bossa",
  "lofi",
  "space",
  "toy",
  "tribal",
  "jungle",
  "trap",
  "house",
  "retro",
  "dnb",
  "garage",
  "hiphop",
  "afro",
  "latin",
  "electro",
  "acoustic",
  "bitcrush",
  "phonkKit",
  "drillKit",
  "technoKit",
  "deepKit",
  "jerseyKit",
  "amapianoKit",
  "reggaetonKit",
  "hyperKit",
  "liquidKit",
  "neuroKit",
  "futureGarageKit",
  "breaksKit",
  "tropicalKit",
  "acousticDry",
  "acousticRoom",
  "brushJazz",
  "boomBapDust",
  "ukBassKit",
  "futurePopKit",
  "cinemaKit",
];
export function normalizeDrumKit(id: string): SampleKitId {
  if (id === "hardstyle2") return "hardstyle1";
  if ((DRUM_KIT_IDS as readonly string[]).includes(id))
    return id as SampleKitId;
  if (/trap|phonk|drill|808/i.test(id)) return "trap";
  if (/techno/i.test(id)) return "techno";
  if (id === "dub") return "dubstepA";
  if (/dnb|jungle|garage|break|liquid|neuro|ukBass/i.test(id)) return "dnb";
  if (/house|techno|deep|jersey|amapiano|reggaeton|electro|afro/i.test(id))
    return "house";
  if (/soft|acoustic|brush|bossa|march|tribal|latin|tropical/i.test(id))
    return "acoustic";
  return "punchy";
}
