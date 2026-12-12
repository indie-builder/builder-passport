import { useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import type { PassportState } from "../data/resume";
import type { MatTheme } from "./CuttingMat";

export type EngineMode = "css" | "three";

export interface FloatingChromeProps {
  state: PassportState;
  canPrev: boolean;
  canNext: boolean;
  matTheme: MatTheme;
  engineMode: EngineMode;
  soundEnabled?: boolean;
  showGestureHint?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onJump: (s: PassportState) => void;
  onSelectMatTheme: (theme: MatTheme) => void;
  onSelectEngineMode: (mode: EngineMode) => void;
  onToggleSound?: () => void;
}

const CHAPTER_TICKS: readonly { state: PassportState; label: string }[] = [
  { state: 0, label: "00 封面" },
  { state: 1, label: "01 个人档案" },
  { state: 2, label: "02 十二年四段路" },
  { state: 3, label: "03 工程方法" },
  { state: 4, label: "04 项目签证" },
  { state: 5, label: "05 持续输入" },
  { state: 6, label: "06 入口与戳记" },
  { state: 7, label: "07 联络" },
];

const ENGINE_OPTIONS: readonly {
  id: EngineMode;
  code: string;
  title: string;
}[] = [
  { id: "css", code: "CSS", title: "CSS 3D 轻量版（快捷键 V）" },
  { id: "three", code: "3D", title: "Three.js WebGL 曲面版（快捷键 V）" },
];

const MAT_SWATCHES: readonly {
  id: MatTheme;
  code: string;
  labelZh: string;
  color: string;
}[] = [
  { id: "classic", code: "CLASSIC", labelZh: "原版草绿", color: "#4F875D" },
  { id: "pine", code: "PINE", labelZh: "深松绿", color: "#375948" },
  { id: "graphite", code: "GRAPHITE", labelZh: "哑光石墨灰", color: "#33383D" },
];

function CrosshairTicks() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[4px] left-1/2 h-[4px] w-px -translate-x-1/2 bg-[#EAF4EC]/34 transition-colors duration-200 group-hover:bg-[#F4FAF5]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[4px] left-1/2 h-[4px] w-px -translate-x-1/2 bg-[#EAF4EC]/34 transition-colors duration-200 group-hover:bg-[#F4FAF5]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-[4px] h-px w-[4px] -translate-y-1/2 bg-[#EAF4EC]/34 transition-colors duration-200 group-hover:bg-[#F4FAF5]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -right-[4px] h-px w-[4px] -translate-y-1/2 bg-[#EAF4EC]/34 transition-colors duration-200 group-hover:bg-[#F4FAF5]/75"
      />
    </>
  );
}

export function FloatingChrome({
  state,
  canPrev,
  canNext,
  matTheme,
  engineMode,
  soundEnabled = true,
  showGestureHint = false,
  onPrev,
  onNext,
  onJump,
  onSelectMatTheme,
  onSelectEngineMode,
  onToggleSound,
}: FloatingChromeProps) {
  const [hoveredChapter, setHoveredChapter] = useState<PassportState | null>(null);
  const activeSwatch =
    MAT_SWATCHES.find((swatch) => swatch.id === matTheme) ?? MAT_SWATCHES[0];
  const displayChapter =
    CHAPTER_TICKS[hoveredChapter ?? state] ?? CHAPTER_TICKS[0];

  return (
    <>
      {/* Top-Left: Silkscreen Margin Return & Page Index Mark (only shown past cover) */}
      {state > 0 && (
        <button
          type="button"
          onClick={() => onJump(0)}
          aria-label="返回封面"
          title="返回封面（Home）"
          style={{ zIndex: 40 }}
          className="group fixed top-4 left-4 lg:top-[24px] lg:left-[6%] flex cursor-pointer items-center gap-1.5 border-b border-[#EAF4EC]/25 pb-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.18em] text-[#EAF4EC]/68 transition-colors duration-200 select-none hover:border-[#F4FAF5]/70 hover:text-[#F4FAF5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4FAF5]/85"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
            strokeWidth={1.75}
          />
          <span>COVER</span>
          <span aria-hidden="true" className="text-[#EAF4EC]/32">
            ·
          </span>
          <span className="text-[#EAF4EC]/48 transition-colors duration-200 group-hover:text-[#F4FAF5]/85">
            {String(state).padStart(2, "0")} / 07
          </span>
        </button>
      )}

      {/* Desktop Top-Right: 8-Dot Silkscreen Chapter Ruler */}
      <nav
        aria-label="护照章节标尺"
        style={{ zIndex: 40 }}
        onMouseLeave={() => setHoveredChapter(null)}
        className="group/chapters fixed top-[24px] right-[6%] hidden items-center gap-2.5 select-none lg:flex"
      >
        <span className="font-mono-mrz text-[10px] font-medium tracking-[0.14em] text-[#EAF4EC]/55 transition-colors duration-150 group-hover/chapters:text-[#F4FAF5]/85">
          {displayChapter.label}
        </span>

        <div className="flex items-center">
          {CHAPTER_TICKS.map((tick) => {
            const isActive = tick.state === state;
            return (
              <button
                key={tick.state}
                type="button"
                onClick={() => onJump(tick.state)}
                onMouseEnter={() => setHoveredChapter(tick.state)}
                onFocus={() => setHoveredChapter(tick.state)}
                onBlur={() => setHoveredChapter(null)}
                aria-label={`跳转到 ${tick.label}`}
                aria-current={isActive ? "step" : undefined}
                title={tick.label}
                className="group/tick flex h-5 cursor-pointer items-center justify-center px-[4px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4FAF5]/85"
              >
                <span
                  aria-hidden="true"
                  className={`rounded-full transition-all duration-200 ${
                    isActive
                      ? "h-[2.5px] w-4 bg-[#F4FAF5]/90"
                      : "h-[5px] w-[5px] bg-[#EAF4EC]/30 group-hover/tick:bg-[#EAF4EC]/80"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Diegetic Cutting-Mat Silkscreen Strip: SFX + Engine Switcher + Mat Swatches */}
      <div
        style={{ zIndex: 40 }}
        className="fixed top-4 right-4 lg:top-auto lg:bottom-[26px] lg:right-[6%] flex items-center gap-2 sm:gap-3 select-none"
      >
        {/* Tactile Foley SFX Silkscreen Toggle */}
        {onToggleSound && (
          <>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label="翻页音效开/关（快捷键 S）"
              aria-pressed={soundEnabled}
              title="翻页音效开/关（快捷键 S）"
              className={`group/sfx flex cursor-pointer items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85 ${
                soundEnabled
                  ? "text-[#EAF4EC]/75 hover:text-[#F4FAF5]"
                  : "text-[#EAF4EC]/38 hover:text-[#EAF4EC]/75"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.85} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.85} />
              )}
              <span className={`hidden sm:inline ${soundEnabled ? "" : "line-through"}`}>
                SFX
              </span>
            </button>
            <span aria-hidden="true" className="h-2.5 w-px bg-[#EAF4EC]/25" />
          </>
        )}

        {/* Engine Mode Silkscreen Toggle */}
        <div
          role="group"
          aria-label="切换渲染引擎"
          className="group/engine flex items-center gap-1.5"
        >
          <span className="hidden sm:inline font-mono-mrz text-[10px] font-medium uppercase tracking-[0.16em] text-[#EAF4EC]/50 transition-colors duration-150 group-hover/engine:text-[#EAF4EC]/80">
            ENGINE
          </span>
          <div className="flex items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em]">
            {ENGINE_OPTIONS.map((option, idx) => {
              const isActive = option.id === engineMode;
              return (
                <span key={option.id} className="inline-flex items-center gap-1">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#EAF4EC]/30">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectEngineMode(option.id)}
                    aria-label={option.title}
                    aria-pressed={isActive}
                    title={option.title}
                    className={`cursor-pointer border-b pb-[1px] leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85 ${
                      isActive
                        ? "border-[#F4FAF5]/85 text-[#F4FAF5]"
                        : "border-transparent text-[#EAF4EC]/45 hover:text-[#EAF4EC]/80"
                    }`}
                  >
                    {option.code}
                  </button>
                </span>
              );
            })}
          </div>
        </div>

        <span aria-hidden="true" className="h-2.5 w-px bg-[#EAF4EC]/25" />

        {/* Cutting-Mat Swatch Strip */}
        <div
          role="group"
          aria-label="切换切割垫桌面材质"
          className="group/mat flex items-center gap-1.5 sm:gap-2"
        >
          <span className="font-mono-mrz text-[10px] font-medium uppercase tracking-[0.16em] text-[#EAF4EC]/55 transition-colors duration-150 group-hover/mat:text-[#EAF4EC]/85">
            MAT · {activeSwatch.code}
          </span>

          <div className="flex items-center gap-1">
            {MAT_SWATCHES.map((swatch) => {
              const isActive = swatch.id === matTheme;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onSelectMatTheme(swatch.id)}
                  aria-label={`切换桌面：${swatch.labelZh}`}
                  aria-pressed={isActive}
                  title={`${swatch.labelZh}（按 M 切换）`}
                  className="group/dot flex h-6 w-6 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85"
                >
                  <span
                    aria-hidden="true"
                    className="h-[14px] w-[14px] rounded-full transition-transform duration-150 group-hover/dot:scale-110 group-active/dot:scale-95"
                    style={{
                      backgroundColor: swatch.color,
                      boxShadow:
                        "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -1px 1px rgba(0,0,0,0.35)",
                      outline: isActive
                        ? "1.5px solid rgba(242, 247, 243, 0.88)"
                        : "1px solid rgba(242, 247, 243, 0.3)",
                      outlineOffset: isActive ? "2.5px" : "0px",
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop First-Visit Centered Bottom Silkscreen Gesture Hint */}
      <div
        aria-hidden={!showGestureHint}
        style={{ zIndex: 40 }}
        className={`pointer-events-none fixed bottom-[26px] left-1/2 hidden -translate-x-1/2 items-center font-mono-mrz text-[10px] tracking-[0.2em] text-[#EAF4EC]/52 transition-opacity duration-500 select-none lg:flex ${
          showGestureHint ? "opacity-100" : "opacity-0"
        }`}
      >
        拖拽书角 · 滚轮 · ← → 翻阅
      </div>

      {/* Desktop Mid-Left & Mid-Right Silkscreen Technical Crosshair Navigation Marks */}
      {canPrev && (
        <button
          type="button"
          onClick={onPrev}
          aria-label="上一页"
          title="上一页 (←)"
          style={{ zIndex: 40 }}
          className="group fixed left-[1.8%] top-1/2 hidden -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5 select-none focus-visible:outline-none lg:flex"
        >
          <span className="relative flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#EAF4EC]/26 bg-transparent text-[#EAF4EC]/75 transition-all duration-200 group-hover:border-[#F4FAF5]/70 group-hover:bg-[#F4FAF5]/[0.07] group-hover:text-[#F4FAF5] group-active:scale-95 group-focus-visible:ring-1 group-focus-visible:ring-[#F4FAF5]/85">
            <CrosshairTicks />
            <ChevronLeft
              className="h-[18px] w-[18px] -ml-0.5 transition-transform duration-200 group-hover:-translate-x-0.5"
              strokeWidth={1.6}
            />
          </span>
          <span className="font-mono-mrz text-[8.5px] font-medium uppercase tracking-[0.2em] text-[#EAF4EC]/40 transition-colors duration-200 group-hover:text-[#F4FAF5]/85">
            PREV
          </span>
        </button>
      )}

      {canNext && (
        <button
          type="button"
          onClick={onNext}
          aria-label="下一页"
          title="下一页 (→)"
          style={{ zIndex: 40 }}
          className="group fixed right-[1.8%] top-1/2 hidden -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5 select-none focus-visible:outline-none lg:flex"
        >
          <span className="relative flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#EAF4EC]/26 bg-transparent text-[#EAF4EC]/75 transition-all duration-200 group-hover:border-[#F4FAF5]/70 group-hover:bg-[#F4FAF5]/[0.07] group-hover:text-[#F4FAF5] group-active:scale-95 group-focus-visible:ring-1 group-focus-visible:ring-[#F4FAF5]/85">
            <CrosshairTicks />
            <ChevronRight
              className="h-[18px] w-[18px] ml-0.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.6}
            />
          </span>
          <span className="font-mono-mrz text-[8.5px] font-medium uppercase tracking-[0.2em] text-[#EAF4EC]/40 transition-colors duration-200 group-hover:text-[#F4FAF5]/85">
            NEXT
          </span>
        </button>
      )}
    </>
  );
}
