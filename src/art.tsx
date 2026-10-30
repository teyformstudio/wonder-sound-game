import { memo } from "react";
import type { InstrumentId } from "./music";
import type { GlyphKind } from "./effects";

const INK = "#3b2250";

export const LogoMark = memo(function LogoMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="19"
        fill="#ffd166"
        stroke={INK}
        strokeWidth="3"
      />
      <path
        d="M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M9 39l4-4M35 13l4-4"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M21 30V17l10-2.5V27"
        fill="none"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18.5" cy="30.5" r="3.2" fill={INK} />
      <circle cx="28.5" cy="27.5" r="3.2" fill={INK} />
    </svg>
  );
});

const CLOUD_BODY =
  "M44 94C20 94 8 77 21 65C13 46 34 33 54 42C60 20 92 12 108 31C122 12 158 16 166 41C189 34 210 53 198 69C216 78 206 94 184 94Z";

/** Пухлое облачко в стиле сказочной книжки. Спит, пока тихо; просыпается, когда играет музыка. */
export const Cloud = memo(function Cloud({
  id,
  face = false,
  tone = "lilac",
}: {
  id: string;
  face?: boolean;
  tone?: "lilac" | "peach" | "mint" | "blue";
}) {
  const shades = {
    lilac: ["#fff4ff", "#e5d2fa", "#aa91cc"],
    peach: ["#fff8e9", "#ffd6bd", "#d79b92"],
    mint: ["#f3fff0", "#c2edda", "#84bbac"],
    blue: ["#f0faff", "#c2e3fa", "#89a8d5"],
  }[tone];
  return (
    <svg className="cloud-svg" viewBox="0 0 224 112" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shades[0]} />
          <stop offset="0.55" stopColor={shades[1]} />
          <stop offset="1" stopColor={shades[2]} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={CLOUD_BODY} />
        </clipPath>
      </defs>
      <path d={CLOUD_BODY} fill={`url(#${id}-fill)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <ellipse
          cx="112"
          cy="108"
          rx="130"
          ry="24"
          fill={shades[2]}
          opacity="0.42"
        />
        <ellipse
          cx="170"
          cy="62"
          rx="34"
          ry="30"
          fill={shades[2]}
          opacity="0.2"
        />
      </g>
      <path
        d="M36 62c2-8 8-13 15-14M74 36c5-6 12-9 19-8M126 33c5-4 11-5 16-3M176 52c4-1 8 0 11 3"
        fill="none"
        stroke="#fff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d={CLOUD_BODY}
        fill="none"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {face && (
        <g className="cloud-face">
          <ellipse
            cx="78"
            cy="80"
            rx="8"
            ry="4.4"
            fill="#ff8fa3"
            opacity="0.85"
          />
          <ellipse
            cx="146"
            cy="80"
            rx="8"
            ry="4.4"
            fill="#ff8fa3"
            opacity="0.85"
          />
          <g
            className="cloud-eyes-closed"
            fill="none"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinecap="round"
          >
            <path d="M88 68q8 8 16 0" />
            <path d="M120 68q8 8 16 0" />
          </g>
          <g className="cloud-eyes-open">
            <ellipse
              cx="96"
              cy="68"
              rx="6.5"
              ry="8"
              fill="#fffdf8"
              stroke={INK}
              strokeWidth="2.6"
            />
            <ellipse
              cx="128"
              cy="68"
              rx="6.5"
              ry="8"
              fill="#fffdf8"
              stroke={INK}
              strokeWidth="2.6"
            />
            <circle cx="97.5" cy="69.5" r="3.2" fill={INK} />
            <circle cx="129.5" cy="69.5" r="3.2" fill={INK} />
          </g>
          <path
            d="M104 82q8 7 16 0"
            fill="none"
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
});

export function MagicGem() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path
        d="M40 6 49 25l20-6-8 20 14 12-22 4-7 18-9-16-20 6 8-20L9 22l21 2L40 6Z"
        fill="#ffd166"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="m40 22 12 17-12 16-12-16 12-17Z"
        fill="#fff8e6"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M34 38h12M40 32v12"
        stroke="#8c6bd6"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5 14.3 9l6.7 2.4-6.7 2.3L12 21l-2.3-7.3L3 11.4 9.7 9 12 2.5Z"
        fill="currentColor"
      />
      <path
        d="M19 2.5v4M17 4.5h4M4.5 16.5v4M2.5 18.5h4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DiceIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M4 7.5 12 12l8-4.5M12 12v9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="12.5" r="1.3" fill="currentColor" />
      <circle cx="16" cy="12.5" r="1.3" fill="currentColor" />
      <circle cx="12" cy="7.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function TempoIcon({ level }: { level: number }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M11 27 14 6h4l3 21H11Z"
        fill="#fff8e6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M8 27h16"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d={
          level === 0
            ? "M16 22 10 10"
            : level === 1
              ? "M16 22V8"
              : "M16 22l6-12"
        }
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle
        cx={level === 0 ? 10 : level === 1 ? 16 : 22}
        cy={level === 1 ? 8 : 10}
        r="2.6"
        fill="currentColor"
      />
    </svg>
  );
}

export function SoundIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m4 10 4 2-4 3v-5Zm8-6v16M16 7v10M20 10v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const TimedAura = memo(function TimedAura() {
  return (
    <span className="timed-aura" aria-hidden="true">
      <svg className="roll-confetti" viewBox="0 0 200 200">
        <path
          d="m20 68 13-5-5 18 14-6m111 54 14-5-6 18 14-6"
          fill="none"
          stroke="#ffcb56"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="153"
          y="31"
          width="15"
          height="15"
          rx="4"
          fill="#ffcb56"
          transform="rotate(18 160 38)"
        />
        <rect x="26" y="140" width="12" height="12" rx="3" fill="#ff9865" />
      </svg>
      <svg className="vinyl-disc" viewBox="0 0 200 200" aria-hidden="true">
        <g className="vinyl-record">
          <circle cx="31" cy="72" r="24" fill="#253747" stroke="#162734" strokeWidth="2" />
          <circle cx="31" cy="72" r="18" fill="none" stroke="#748795" strokeWidth="1" opacity=".55" />
          <circle cx="31" cy="72" r="14" fill="none" stroke="#748795" strokeWidth="1" opacity=".4" />
          <circle cx="31" cy="72" r="9" fill="#ffd786" />
          <path d="M28 68h6v3h-6z" fill="#e69c65" />
          <circle cx="31" cy="72" r="2" fill="#253747" />
          <path d="M14 67a18 18 0 0 1 8-10" fill="none" stroke="#d4e2e8" strokeWidth="2" strokeLinecap="round" opacity=".65" />
        </g>
      </svg>
      <svg
        className="reverse-trails"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m43 49-16 10 16 10m-16-10h31M163 119l-16 10 16 10m-16-10h31M75 28l-10 7 10 7m-10-7h21" />
      </svg>
    </span>
  );
});

export const EffectGlyph = memo(function EffectGlyph({ kind }: { kind: GlyphKind }) {
  if (kind === "wave")
    return (
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 5v22M16 5v22M26 5v22" />
        <path d="M3 12h6m4 9h6m4-12h6" strokeWidth="4" />
      </svg>
    );
  if (kind === "roll")
    return (
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 10a11 11 0 0 1 19-1l2 4m0-7v7h-7M26 22a11 11 0 0 1-19 1l-2-4m0 7v-7h7" />
        <path d="M12 14v5m4-7v9m4-7v5" />
      </svg>
    );
  if (kind === "sweep")
    return (
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="16" cy="16" r="10" /><circle cx="16" cy="16" r="2" /><path d="M11 11a7 7 0 0 1 10 0M21 21a7 7 0 0 1-10 0M8 3 4 7l4 4M4 7h8" />
      </svg>
    );
  if (kind === "reverse" || kind === "freeze")
    return (
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m14 8-9 8 9 8Zm13 0-9 8 9 8ZM5 5h22" />
      </svg>
    );
  if (kind === "pump")
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M4 8v16h24M5 9c2 16 5 16 8 1 3 15 7 15 11-1"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <path
          d="m21 9 4-3 3 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
      </svg>
    );
  if (kind === "tape")
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect
          x="4"
          y="6"
          width="24"
          height="20"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <circle
          cx="11"
          cy="15"
          r="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="21"
          cy="15"
          r="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="m10 26 3-6h7l3 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );

  if (kind === "echo") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="12" cy="16" r="4.5" fill="currentColor" />
        <path
          d="M19 10a8 8 0 0 1 0 12M23.5 6.5a13 13 0 0 1 0 19"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "cloud") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M10 23h12a5 5 0 0 0 .5-10 6.5 6.5 0 0 0-12.4-1.6A4.8 4.8 0 0 0 10 23Z"
          fill="#fff7ed"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M9 27.5h5M18 27.5h6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="m18 3-3 10h9L13 29l3-11H7L18 3Z"
        fill="currentColor"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
});

export const PlayGlyph = memo(function PlayGlyph({ paused }: { paused: boolean }) {
  return paused ? (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M11 7v18M21 7v18"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M11 7.2c0-.9 1-1.5 1.8-1l12.7 8.3c.7.5.7 1.5 0 2L12.8 24.8c-.8.5-1.8-.1-1.8-1V7.2Z"
        fill="currentColor"
      />
    </svg>
  );
});

function Eyes({ x, y, r = 8.5 }: { x: number; y: number; r?: number }) {
  const gap = r * 3.2;
  return (
    <g className="eyes">
      {[x, x + gap].map((cx) => (
        <g className="eye" key={cx}>
          <ellipse
            cx={cx}
            cy={y}
            rx={r}
            ry={r * 1.1}
            fill="#fffdf8"
            stroke={INK}
            strokeWidth="2.4"
          />
          <g className="pupils">
            <circle
              cx={cx + r * 0.2}
              cy={y + r * 0.12}
              r={r * 0.46}
              fill={INK}
            />
            <circle
              cx={cx + r * 0.38}
              cy={y - r * 0.18}
              r={r * 0.17}
              fill="#fff"
            />
          </g>
        </g>
      ))}
    </g>
  );
}

function Cheeks({ x, y, gap }: { x: number; y: number; gap: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx="6.5" ry="3.6" fill="#ff8fa3" opacity=".85" />
      <ellipse
        cx={x + gap}
        cy={y}
        rx="6.5"
        ry="3.6"
        fill="#ff8fa3"
        opacity=".85"
      />
    </g>
  );
}

function CharacterArt({ id }: { id: InstrumentId }) {
  if (id === "drums") {
    return (
      <svg
        className="character"
        viewBox="0 0 220 200"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        <g className="puppet">
          <circle
            className="ear ear-left"
            cx="58"
            cy="58"
            r="11"
            fill="#ff9f43"
            stroke={INK}
            strokeWidth="3.5"
          />
          <circle
            className="ear ear-right"
            cx="162"
            cy="58"
            r="11"
            fill="#ff9f43"
            stroke={INK}
            strokeWidth="3.5"
          />
          <ellipse
            cx="110"
            cy="100"
            rx="60"
            ry="56"
            fill="#ff9f43"
            stroke={INK}
            strokeWidth="4"
          />
          <ellipse cx="110" cy="116" rx="34" ry="28" fill="#ffd9a8" />
          <path
            d="M94 50c2-14 10-19 15-7 4-12 15-12 15 2-6 1-11 4-15 8-4-4-9-4-15-3Z"
            fill="#ff6b81"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <Eyes x={95} y={86} />
          <Cheeks x={82} y={104} gap={56} />
          <path
            className="mouth"
            d="M98 108 C103 116 117 116 122 108 C117 116 103 116 98 108 Z"
            data-mouth-closed="M98 108 C103 116 117 116 122 108 C117 116 103 116 98 108 Z"
            data-mouth-open="M98 108 C103 112 117 112 122 108 C119 125 101 125 98 108 Z"
            fill={INK}
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            className="mouth-sad"
            d="M98 113 Q110 101 122 113"
            fill="none"
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse
            className="mouth-open"
            cx="110"
            cy="112"
            rx="9"
            ry="10"
            fill={INK}
          />
          <ellipse
            className="mouth-tongue"
            cx="110"
            cy="117.0"
            rx="5.22"
            ry="2.7"
            fill="#ff8fa3"
          />
          <g className="drum">
            <path
              d="M60 158h100v26a10 10 0 0 1-10 10H70a10 10 0 0 1-10-10v-26Z"
              fill="#ff6b81"
              stroke={INK}
              strokeWidth="4"
            />
            <path
              d="M72 170v18M91 168v22M110 170v22M129 168v22M148 170v18"
              stroke="#c94a63"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <ellipse
              cx="110"
              cy="158"
              rx="50"
              ry="12"
              fill="#fff4dd"
              stroke={INK}
              strokeWidth="4"
            />
          </g>
          <g className="arm arm-l">
            <path
              d="M58 106c-16 10-18 26-8 38"
              fill="none"
              stroke={INK}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M50 144 84 160"
              stroke="#8a5a2b"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle
              cx="50"
              cy="144"
              r="9"
              fill="#ff9f43"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
          <g className="arm arm-r">
            <path
              d="M162 106c16 10 18 26 8 38"
              fill="none"
              stroke={INK}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="m170 144-34 16"
              stroke="#8a5a2b"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle
              cx="170"
              cy="144"
              r="9"
              fill="#ff9f43"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
        </g>
      </svg>
    );
  }

  if (id === "bass") {
    return (
      <svg
        className="character"
        viewBox="0 0 220 200"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        <g className="puppet">
          <g className="leg leg-left">
            <path
              d="M90 172v14"
              stroke={INK}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <ellipse cx="88" cy="190" rx="15" ry="6" fill={INK} />
          </g>
          <g className="leg leg-right">
            <path
              d="M130 172v14"
              stroke={INK}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <ellipse cx="132" cy="190" rx="15" ry="6" fill={INK} />
          </g>
          <path
            className="ear ear-left"
            d="M74 44 64 12l28 20Z"
            fill="#3ec9b6"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            className="ear ear-right"
            d="M146 44l10-32-28 20Z"
            fill="#3ec9b6"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect
            x="62"
            y="40"
            width="96"
            height="138"
            rx="46"
            fill="#3ec9b6"
            stroke={INK}
            strokeWidth="4"
          />
          <ellipse cx="110" cy="134" rx="30" ry="32" fill="#dff9f2" />
          <Eyes x={95} y={78} />
          <Cheeks x={82} y={96} gap={56} />
          <path
            className="mouth"
            d="M100 100 C104 106 116 106 120 100 C116 106 104 106 100 100 Z"
            data-mouth-closed="M100 100 C104 106 116 106 120 100 C116 106 104 106 100 100 Z"
            data-mouth-open="M100 100 C104 103 116 103 120 100 C117 116 103 116 100 100 Z"
            fill={INK}
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            className="mouth-sad"
            d="M100 105 Q110 93 120 105"
            fill="none"
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse
            className="mouth-open"
            cx="110"
            cy="104"
            rx="8"
            ry="9"
            fill={INK}
          />
          <ellipse
            className="mouth-tongue"
            cx="110"
            cy="108.5"
            rx="4.64"
            ry="2.43"
            fill="#ff8fa3"
          />
          <g className="arm arm-l neck-forearm">
            <path
              d="M148 103C170 105 183 123 176 139Q170 148 162 134L151 116"
              fill="none"
              stroke={INK}
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>
          <g className="guitar">
            <path
              d="M74 152 172 98"
              stroke={INK}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M74 152 172 98"
              stroke="#8a5a2b"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="m168 92 14-8 9 13-14 8Z"
              fill="#c94a63"
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <ellipse
              cx="80"
              cy="154"
              rx="31"
              ry="24"
              transform="rotate(-28 80 154)"
              fill="#ff6b81"
              stroke={INK}
              strokeWidth="4"
            />
            <circle cx="84" cy="150" r="7" fill={INK} />
            <g className="strings" stroke="#fff6df" strokeWidth="1.6">
              <path d="M70 150 170 95" />
              <path d="M76 157 176 101" />
            </g>
          </g>
          <g className="fret-hand">
            <circle
              cx="151"
              cy="112"
              r="8.5"
              fill="#3ec9b6"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
          <g className="arm arm-r">
            <path
              d="M68 106c-18 16-12 36 12 43"
              fill="none"
              stroke={INK}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle
              cx="83"
              cy="149"
              r="8.5"
              fill="#3ec9b6"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
        </g>
      </svg>
    );
  }

  if (id === "synth") {
    return (
      <svg
        className="character"
        viewBox="0 0 220 200"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        <g className="puppet">
          <g className="tail">
            <path
              d="M62 150c-30 2-44-14-34-36"
              fill="none"
              stroke={INK}
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M62 150c-30 2-44-14-34-36"
              fill="none"
              stroke="#9b7bff"
              strokeWidth="14"
              strokeLinecap="round"
            />
          </g>
          <g className="leg leg-left">
            <path
              d="M86 174v14"
              stroke={INK}
              strokeWidth="11"
              strokeLinecap="round"
            />
          </g>
          <g className="leg leg-right">
            <path
              d="M134 174v14"
              stroke={INK}
              strokeWidth="11"
              strokeLinecap="round"
            />
          </g>
          <ellipse
            cx="110"
            cy="134"
            rx="52"
            ry="46"
            fill="#9b7bff"
            stroke={INK}
            strokeWidth="4"
          />
          <ellipse cx="110" cy="148" rx="30" ry="24" fill="#e9dfff" />
          <g className="head">
            <path
              d="M116 98c0-30 14-46 40-46 20 0 30 14 30 30 0 20-14 28-34 28-14 0-26-4-36-12Z"
              fill="#9b7bff"
              stroke={INK}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <g className="spikes">
              <path
                d="m126 60 6-18 9 14zM142 50l6-18 9 14zM158 48l6-18 9 14z"
                fill="#ffd166"
                stroke={INK}
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>
            <Eyes x={146} y={76} r={7} />
            <ellipse cx="178" cy="92" rx="6" ry="3.4" fill="#ff8fa3" />
            <circle cx="182" cy="78" r="2" fill={INK} />
            <path
              className="mouth"
              d="M152 96 C157 102 168 102 174 96 C168 102 157 102 152 96 Z"
            data-mouth-closed="M152 96 C157 102 168 102 174 96 C168 102 157 102 152 96 Z"
            data-mouth-open="M152 96 C157 99 168 99 174 96 C171 110 155 110 152 96 Z"
              fill={INK}
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              className="mouth-sad"
              d="M152 101 Q163 89 174 101"
              fill="none"
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <ellipse
              className="mouth-open"
              cx="163"
              cy="98"
              rx="7"
              ry="8"
              fill={INK}
            />
            <ellipse
              className="mouth-tongue"
              cx="163"
              cy="102.0"
              rx="4.06"
              ry="2.16"
              fill="#ff8fa3"
            />
          </g>
          <g className="arm arm-r support-arm">
            <path
              d="M143 109C174 117 181 140 159 148"
              fill="none"
              stroke={INK}
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>

          <g className="keytar-motion">
            <g className="keytar" transform="rotate(-10 107 136)">
              <rect
                x="48"
                y="118"
                width="116"
                height="36"
                rx="12"
                fill="#ff6b81"
                stroke={INK}
                strokeWidth="4"
              />
              <rect
                x="60"
                y="125"
                width="76"
                height="22"
                rx="4"
                fill="#fff6df"
                stroke={INK}
                strokeWidth="2.5"
              />
              <path
                d="M72 125v22M84 125v22M96 125v22M108 125v22M120 125v22"
                stroke={INK}
                strokeWidth="2"
              />
              <circle
                cx="150"
                cy="136"
                r="6"
                fill="#ffd166"
                stroke={INK}
                strokeWidth="2.5"
              />
            </g>
          </g>
          <path
            className="playing-forearm"
            d="M69 111Q55 129 85 138"
            fill="none"
            stroke={INK}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <g className="playing-hand">
            <g className="key-fingers">
              <circle
                cx="85"
                cy="138"
                r="8.5"
                fill="#9b7bff"
                stroke={INK}
                strokeWidth="3"
              />
            </g>
          </g>
          <g className="support-hand">
            <circle
              cx="159"
              cy="148"
              r="8.5"
              fill="#9b7bff"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="character"
      viewBox="0 0 220 200"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      <g className="puppet">
        <ellipse
          className="puddle"
          cx="110"
          cy="184"
          rx="82"
          ry="10"
          fill="#8fd3f4"
        />
        <g className="spout">
          <path
            d="M104 62c-2-14-8-24-18-32M104 62c0-16 2-26 8-36M104 62c4-14 12-24 22-30"
            fill="none"
            stroke="#8fd3f4"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="86" cy="28" r="4.5" fill="#8fd3f4" />
          <circle cx="112" cy="24" r="4.5" fill="#8fd3f4" />
          <circle cx="126" cy="30" r="4.5" fill="#8fd3f4" />
        </g>
        <g className="tail">
          <path
            d="M176 130c18-8 28-18 32-34 2 20 6 34 14 46-20-4-34-2-46 6Z"
            fill="#5aaef5"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M30 122c2-56 36-64 80-64 50 0 74 20 76 66 2 32-30 50-76 50S28 160 30 122Z"
          fill="#5aaef5"
          stroke={INK}
          strokeWidth="4"
        />
        <g className="whale-keyboard">
          <path
            d="M48 132c20-14 104-14 124 0 2 24-22 40-62 40s-64-16-62-40Z"
            fill="#fff6df"
            stroke={INK}
            strokeWidth="3"
          />
          <g className="keys">
            <path
              d="M62 140h96v22H62z"
              fill="#fff"
              stroke={INK}
              strokeWidth="2.2"
            />
            <path
              d="M74 140v22M86 140v22M98 140v22M110 140v22M122 140v22M134 140v22M146 140v22"
              stroke={INK}
              strokeWidth="2"
            />
            <path
              d="M70 140h7v12h-7zM82 140h7v12h-7zM106 140h7v12h-7zM118 140h7v12h-7zM130 140h7v12h-7z"
              fill={INK}
            />
          </g>
        </g>
        <g className="fin">
          {" "}
          <path
            className="fin-tip"
            d="M105 158c-5-15-15-21-24-14-4 7 2 17 16 22 5 2 7-1 8-8Z"
            fill="#3f8fd8"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
        <Eyes x={68} y={104} r={8} />
        <Cheeks x={56} y={120} gap={52} />
        <path
          className="mouth"
          d="M68 124 C78 134 92 134 102 124 C92 134 78 134 68 124 Z"
            data-mouth-closed="M68 124 C78 134 92 134 102 124 C92 134 78 134 68 124 Z"
            data-mouth-open="M68 124 C78 129 92 129 102 124 C98 146 72 146 68 124 Z"
          fill={INK}
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          className="mouth-sad"
          d="M70 131 Q85 119 100 131"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse
          className="mouth-open"
          cx="85"
          cy="128"
          rx="11"
          ry="8"
          fill={INK}
        />
        <ellipse
          className="mouth-tongue"
          cx="85"
          cy="132.0"
          rx="6.38"
          ry="2.16"
          fill="#ff8fa3"
        />
      </g>
    </svg>
  );
}

export const Character = memo(CharacterArt);

export const VoiceRandomIcon = memo(function VoiceRandomIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M4 13v6M10 8v16M16 4v24M22 10v12M28 14v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
});
export const PatternRandomIcon = memo(function PatternRandomIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {[0, 1, 2].flatMap((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={3 + col * 7}
            y={6 + row * 8}
            width="4.5"
            height="4.5"
            rx="1.1"
            fill="currentColor"
            opacity={
              [
                [1, 0.2, 0.2, 1],
                [0.2, 1, 1, 0.2],
                [1, 0.2, 1, 0.2],
              ][row][col]
            }
          />
        )),
      )}
    </svg>
  );
});
