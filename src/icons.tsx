import type { CSSProperties } from "react";
export type IconName =
  | "help"
  | "settings"
  | "save"
  | "folder"
  | "close"
  | "chevron"
  | "undo"
  | "volume"
  | "muted"
  | "star"
  | "check"
  | "music"
  | "arrow"
  | "shuffle"
  | "download"
  | "play"
  | "pause"
  | "stop"
  | "globe";
const paths: Record<IconName, string> = {
  help: "M9.1 9a3 3 0 1 1 5.8 1c-.7 1-2.9 1.5-2.9 3m0 3h.01 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  settings:
    "M9 4.8 10 2h4l1 2.8 2.5 1.4 2.9-.5 2 3.5-2 2.2v2.8l2 2.2-2 3.5-2.9-.5-2.5 1.4-1 2.8h-4l-1-2.8-2.5-1.4-2.9.5-2-3.5 2-2.2v-2.8l-2-2.2 2-3.5 2.9.5Z M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0",
  save: "M5 3h13l3 3v15H3V3h2m2 0v6h10V3M7 21v-8h10v8",
  folder: "M3 6h7l2 2h9v12H3Zm0 0V4h7l2 2",
  close: "m6 6 12 12M18 6 6 18",
  chevron: "m8 10 4 4 4-4",
  undo: "M8 6 3 11l5 5m-5-5h10a7 7 0 0 1 7 7",
  volume: "M4 9h4l5-5v16l-5-5H4Zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  muted: "M4 9h4l5-5v16l-5-5H4Zm13 0 5 6m0-6-5 6",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z",
  check: "m5 12 4 4L19 6",
  music:
    "M8 18V6l12-3v12M8 6l12-3M8 16c-5-2-8 4-3 5 2 0 3-1 3-3m12-5c-5-2-8 4-3 5 2 0 3-1 3-3",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  shuffle: "M3 5h4l10 14h4m-4-4 4 4-4 3M3 19h4L17 5h4m-4-3 4 3-4 4",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  play: "m9 5 11 7-11 7Z",
  pause: "M8 5v14M16 5v14",
  stop: "M6 6h12v12H6Z",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18",
};
export function Icon({
  name,
  className = "",
  style,
}: {
  name: IconName;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={`icon ${className}`}
      style={style}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
