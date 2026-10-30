import {TRACK_META} from "./i18n";
import type {InstrumentId} from "./music";
type NoteMotion={position:number;length:number;strike:number};
type MotionInput={hero:HTMLElement;id:InstrumentId;strength:number;step:number;note?:NoteMotion;lit:boolean;bpm:number;theme:string;crunch:boolean;braking:boolean;expressionAt:Partial<Record<InstrumentId,number>>};
export function animateInstrument({hero,id,strength,step,note,lit,bpm,theme,crunch,braking,expressionAt}:MotionInput){
    hero.querySelectorAll<HTMLElement>(".echo-copy").forEach((copy, n) => {
      const side = n === 0 ? -1 : 1;
      copy.animate(
        [
          { opacity: 0, transform: "translateX(0) scale(.98)" },
          {
            opacity: 0.48,
            transform: `translateX(${side * 18}%) scale(.95)`,
            offset: 0.22,
          },
          { opacity: 0, transform: `translateX(${side * 34}%) scale(.88)` },
        ],
        {
          duration: (60 / bpm) * 0.75 * 1000,
          delay: (60 / bpm) * 0.75 * 1000 * (n + 1),
          easing: "ease-out",
        },
      );
    });
    hero.querySelector<SVGElement>(".figure>.character")?.animate(
      [
        {
          filter:
            `brightness(${1.15 + strength * 0.3}) saturate(1.3) drop-shadow(0 0 ${14 + strength * 16}px ` +
            TRACK_META[id].color +
            ")",
        },
        {
          filter: lit
            ? "brightness(.94) saturate(1.04)"
            : "brightness(.55) saturate(.65)",
        },
      ],
      { duration: 480, easing: "ease-out" },
    );
    hero
      .querySelector<HTMLElement>(".spotlight")
      ?.animate([{ opacity: 1 }, { opacity: lit ? (theme === "light" ? 0.65 : 0.25) : 0 }], {
        duration: 520,
        easing: "ease-out",
      });
    hero.querySelector<HTMLElement>(".footlight")?.animate(
      [
        { opacity: 1, transform: "scaleX(1.1)" },
        { opacity: lit ? 0.3 : 0, transform: "scaleX(1)" },
      ],
      {
        duration: 520,
        easing: "ease-out",
      },
    );
    const part =
      id === "drums"
        ? step % 2
          ? ".arm-l"
          : ".arm-r"
        : id === "bass"
          ? ".arm-r"
          : id === "synth"
            ? ".key-fingers"
            : ".fin-tip";
    const moving = hero.querySelector<SVGElement>(part);
    if (id !== "drums" || !note || note.strike > 0.02)
      moving?.getAnimations().forEach((a) => a.cancel());
    const handFrames =
      id === "drums"
        ? [
            { transform: `rotate(${step % 2 ? -14 : 14}deg)` },
            { transform: "rotate(0deg)", offset: 0.1 },
            { transform: `rotate(${step % 2 ? -23 : 23}deg)`, offset: 0.55 },
            { transform: `rotate(${step % 2 ? -14 : 14}deg)` },
          ]
        : id === "bass"
          ? [
              { transform: "rotate(-5deg)" },
              { transform: "rotate(9deg)", offset: 0.2 },
              { transform: "rotate(-3deg)", offset: 0.65 },
              { transform: "rotate(0deg)" },
            ]
          : [
              { transform: "translateY(0)" },
              { transform: "translateY(1.5px)", offset: 0.18 },
              { transform: "translateY(-1px)", offset: 0.65 },
              { transform: "translateY(0)" },
            ];
    if (id !== "drums" || !note || note.strike > 0.02)
      moving?.animate(handFrames, {
        duration:
          id === "drums"
            ? Math.max(130, 220 * (note?.strike ?? 1))
            : id === "bass"
              ? Math.min(360, Math.max(170, (note?.length ?? 0.3) * 800))
              : Math.min(650, Math.max(220, (note?.length ?? 0.35) * 750)),
        easing: "cubic-bezier(.2,.7,.2,1)",
      });
    if (id === "synth" || id === "keys") {
      const hand = hero.querySelector<SVGElement>(
        id === "synth" ? ".playing-hand" : ".fin",
      );
      if (hand) {
        const pitch = note?.position ?? step;
        const pitchClass = ((pitch % 12) + 12) % 12;
        const x =
          id === "synth"
            ? -6 + (pitchClass / 11) * 20
            : -7 + (pitchClass / 11) * 25;
        const y = id === "synth" ? -x * 0.16 : 0;
        const before = getComputedStyle(hand).transform;
        hand.getAnimations().forEach((a) => a.cancel());
        const target = `translate(${x}px,${y}px)`;
        const duration = Math.max(
          200,
          Math.min(1100, (note?.length ?? 0.6) * 850),
        );
        hand.style.transform = target;
        hand.animate([{ transform: before }, { transform: target }], {
          duration,
          easing: "cubic-bezier(.25,.5,.4,1)",
        });
        if (id === "synth") {
          const arm = hero.querySelector<SVGElement>(".playing-forearm");
          if (arm) {
            const beforeD = getComputedStyle(arm).d;
            const d = `path("M69 111 Q${55 + x * 0.25} 129 ${85 + x} ${138 + y}")`;
            arm.getAnimations().forEach((a) => a.cancel());
            arm.style.setProperty("d", d);
            arm.animate([{ d: beforeD }, { d }], {
              duration,
              easing: "cubic-bezier(.25,.5,.4,1)",
            });
          }
        }
      }
    }
    const instrument = hero.querySelector<SVGElement>(
      id === "bass"
        ? ".guitar"
        : id === "synth"
          ? ".keytar-motion"
          : id === "keys"
            ? ".whale-keyboard"
            : ".drum",
    );
    instrument?.getAnimations().forEach((a) => a.cancel());
    instrument?.animate(
      [
        { transform: "translateY(0) rotate(0deg)" },
        {
          transform: `translateY(${strength * 1.5}px) rotate(${id === "bass" ? -1.2 : 1}deg)`,
          offset: 0.25,
        },
        { transform: "translateY(0) rotate(0deg)" },
      ],
      { duration: 360, easing: "ease-out" },
    );
    if (id === "bass")
      hero.querySelector<SVGElement>(".fret-hand")?.animate(
        [
          { transform: "translate(0,0)" },
          {
            transform: `translate(${step % 2 ? 1.5 : -1.5}px,${step % 2 ? -0.8 : 0.8}px)`,
          },
          { transform: "translate(0,0)" },
        ],
        { duration: 320 },
      );
    const now = performance.now();
    if (expressionAt[id] === undefined)
      expressionAt[id] = now + 1200 + Math.random() * 2800;
    const crunchFace = crunch && (id === "drums" || id === "bass");
    if (lit && !braking && !crunchFace && now > (expressionAt[id] ?? 0)) {
      const duration = 1900 + Math.random() * 1300;
      expressionAt[id] = now + duration + 2200 + Math.random() * 5000;
      const mouth = hero.querySelector<SVGPathElement>(".mouth");
      const closed = mouth?.dataset.mouthClosed, opened = mouth?.dataset.mouthOpen;
      if (mouth && closed && opened) {
        mouth.animate(
          [
            { d: `path("${closed}")` },
            { d: `path("${opened}")`, offset: .46 },
            { d: `path("${opened}")`, offset: .57 },
            { d: `path("${closed}")` },
          ],
          { duration, easing: "cubic-bezier(.45,0,.55,1)" },
        );
      }
    }
    hero.querySelector<HTMLElement>(".halo")?.animate(
      [
        { opacity: 0.5 * strength, transform: "scale(.85)" },
        { opacity: 0, transform: "scale(1.3)" },
      ],
      { duration: 500 },
    );
    const layer = hero.querySelector<HTMLElement>(".notes");
    if (layer && layer.childElementCount < 5 && strength > 0.5) {
      const note = document.createElement("i");
      note.textContent = step % 2 ? "♪" : "♫";
      note.style.setProperty("--drift", `${(Math.random() - 0.5) * 60}px`);
      layer.appendChild(note);
      note.addEventListener("animationend", () => note.remove(), {
        once: true,
      });
    }

}
