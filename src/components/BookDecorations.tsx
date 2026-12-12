import { memo } from "react";

/** 5x7 dot-matrix glyphs for vertical laser-perforated right margin mark "CHEN YUAN" */
const DOT_GLYPHS: Record<string, readonly string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

export const PerforatedMarginMark = memo(function PerforatedMarginMark({
  text = "CHEN YUAN",
  darkSurface = false,
}: {
  text?: string;
  darkSurface?: boolean;
}) {
  const chars = text.split("");
  const cell = 3.2;
  const charGap = 5;
  const charHeight = 7 * cell;
  const totalHeight = chars.length * (charHeight + charGap);
  const totalWidth = 5 * cell + 2;

  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      className="pointer-events-none absolute top-[11.5%] right-[1.9%] z-20 h-[36%] w-auto select-none"
      aria-hidden="true"
    >
      {chars.map((ch, ci) => {
        const glyph = DOT_GLYPHS[ch] ?? DOT_GLYPHS[" "];
        const yOffset = ci * (charHeight + charGap);
        return glyph.map((row, ri) =>
          row.split("").map((bit, col) =>
            bit === "1" ? (
              <g key={`${ci}-${ri}-${col}`}>
                <circle
                  cx={col * cell + 1.6}
                  cy={yOffset + ri * cell + 1.8}
                  r={0.85}
                  fill={
                    darkSurface
                      ? "rgba(255, 255, 255, 0.25)"
                      : "rgba(255, 255, 255, 0.65)"
                  }
                />
                <circle
                  cx={col * cell + 1.4}
                  cy={yOffset + ri * cell + 1.4}
                  r={0.82}
                  fill={
                    darkSurface
                      ? "rgba(22, 16, 16, 0.42)"
                      : "rgba(38, 42, 46, 0.44)"
                  }
                />
              </g>
            ) : null,
          ),
        );
      })}
    </svg>
  );
});

const STAPLE_POSITIONS = [17, 33.5, 50, 66.5, 83] as const;

export const SaddleStitchStaples = memo(function SaddleStitchStaples({
  visible,
}: {
  visible: boolean;
}) {
  return (
    <div
      className={`pointer-events-none absolute top-[4px] bottom-[4px] left-1/2 z-30 w-0 transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      style={{ transform: "translateX(-50%) translateZ(28px)" }}
      aria-hidden="true"
    >
      {STAPLE_POSITIONS.map((pct) => (
        <div
          key={pct}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ top: `${pct}%` }}
        >
          <div className="mx-auto h-[2px] w-[3px] rounded-full bg-black/45" />
          <div
            className="mx-auto -my-[0.5px] h-[22px] w-[2.8px] rounded-full"
            style={{
              background:
                "linear-gradient(180deg, #8B929E 0%, #EFF2F7 28%, #FFFFFF 50%, #C0C6D0 74%, #6D7480 100%)",
              boxShadow:
                "0 0 2px rgba(0, 0, 0, 0.45), 1px 0 1px rgba(0, 0, 0, 0.22)",
            }}
          />
          <div className="mx-auto h-[2px] w-[3px] rounded-full bg-black/45" />
        </div>
      ))}
    </div>
  );
});
