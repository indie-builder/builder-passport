import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Link2, Printer, Volume2, VolumeX } from "lucide-react";
import type { PassportState } from "../data/resume";
import type { MatTheme } from "./CuttingMat";
import { playMicroTick } from "../lib/sounds";

export type EngineMode = "css" | "three";

export interface FloatingChromeProps {
  state: PassportState; canPrev: boolean; canNext: boolean;
  matTheme: MatTheme; engineMode: EngineMode; soundEnabled?: boolean; showGestureHint?: boolean;
  onPrev: () => void; onNext: () => void; onJump: (s: PassportState) => void;
  onSelectMatTheme: (theme: MatTheme) => void; onSelectEngineMode: (mode: EngineMode) => void; onToggleSound?: () => void;
}

const CHAPTER_TICKS: readonly { state: PassportState; label: string }[] = [
  { state: 0, label: "00 封面" }, { state: 1, label: "01 个人档案" }, { state: 2, label: "02 十二年四段路" },
  { state: 3, label: "03 工程方法" }, { state: 4, label: "04 项目签证" }, { state: 5, label: "05 持续输入" },
  { state: 6, label: "06 入口与戳记" }, { state: 7, label: "07 联络" },
];
const ENGINE_OPTIONS = [
  { id: "css" as const, code: "CSS", title: "CSS 3D 轻量版（快捷键 V）" },
  { id: "three" as const, code: "3D", title: "Three.js WebGL 曲面版（快捷键 V）" },
];
const MAT_SWATCHES = [
  { id: "classic" as const, code: "CLASSIC", labelZh: "原版草绿", color: "#4F875D" },
  { id: "pine" as const, code: "PINE", labelZh: "深松绿", color: "#375948" },
  { id: "graphite" as const, code: "GRAPHITE", labelZh: "哑光石墨灰", color: "#33383D" },
];
const TICK_POS = [
  "-top-[4px] left-1/2 h-[4px] w-px -translate-x-1/2",
  "-bottom-[4px] left-1/2 h-[4px] w-px -translate-x-1/2",
  "top-1/2 -left-[4px] h-px w-[4px] -translate-y-1/2",
  "top-1/2 -right-[4px] h-px w-[4px] -translate-y-1/2",
] as const;

function SideNavButton({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  const isPrev = dir === "prev";
  const Icon = isPrev ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button" onClick={onClick} style={{ zIndex: 40 }}
      aria-label={isPrev ? "上一页" : "下一页"} title={isPrev ? "上一页 (←)" : "下一页 (→)"}
      className={`group fixed ${isPrev ? "left-[1.8%]" : "right-[1.8%]"} top-1/2 hidden -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5 select-none focus-visible:outline-none lg:flex`}
    >
      <span className="relative flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#EAF4EC]/26 bg-transparent text-[#EAF4EC]/75 transition-all duration-200 group-hover:border-[#F4FAF5]/70 group-hover:bg-[#F4FAF5]/[0.07] group-hover:text-[#F4FAF5] group-active:scale-95 group-focus-visible:ring-1 group-focus-visible:ring-[#F4FAF5]/85">
        {TICK_POS.map((cls) => (
          <span key={cls} aria-hidden="true" className={`pointer-events-none absolute ${cls} bg-[#EAF4EC]/34 transition-colors duration-200 group-hover:bg-[#F4FAF5]/75`} />
        ))}
        <Icon className={`h-[18px] w-[18px] ${isPrev ? "-ml-0.5 group-hover:-translate-x-0.5" : "ml-0.5 group-hover:translate-x-0.5"} transition-transform duration-200`} strokeWidth={1.6} />
      </span>
      <span className="font-mono-mrz text-[8.5px] font-medium uppercase tracking-[0.2em] text-[#EAF4EC]/40 transition-colors duration-200 group-hover:text-[#F4FAF5]/85">
        {isPrev ? "PREV" : "NEXT"}
      </span>
    </button>
  );
}

export function FloatingChrome({
  state, canPrev, canNext, matTheme, engineMode, soundEnabled = true, showGestureHint = false,
  onPrev, onNext, onJump, onSelectMatTheme, onSelectEngineMode, onToggleSound,
}: FloatingChromeProps) {
  const [hoveredChapter, setHoveredChapter] = useState<PassportState | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);
  const handleShare = () => {
    playMicroTick();
    void navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 1800);
  };
  const handlePrint = () => { playMicroTick(); window.print(); };
  const activeSwatch = MAT_SWATCHES.find((s) => s.id === matTheme) ?? MAT_SWATCHES[0];
  const displayChapter = CHAPTER_TICKS[hoveredChapter ?? state] ?? CHAPTER_TICKS[0];

  return (
    <>
      {state > 0 && (
        <button
          type="button" onClick={() => onJump(0)} aria-label="返回封面" title="返回封面（Home）" style={{ zIndex: 40 }}
          className="group fixed top-4 left-4 lg:top-[12px] lg:left-[6%] flex cursor-pointer items-center gap-1.5 border-b border-[#EAF4EC]/25 pb-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.18em] text-[#EAF4EC]/68 transition-colors duration-200 select-none hover:border-[#F4FAF5]/70 hover:text-[#F4FAF5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4FAF5]/85"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" strokeWidth={1.75} />
          <span>COVER</span>
          <span aria-hidden="true" className="hidden text-[#EAF4EC]/32 sm:inline">·</span>
          <span className="hidden text-[#EAF4EC]/48 transition-colors duration-200 group-hover:text-[#F4FAF5]/85 sm:inline">{String(state).padStart(2, "0")} / 07</span>
        </button>
      )}

      <nav aria-label="护照章节标尺" style={{ zIndex: 40 }} onMouseLeave={() => setHoveredChapter(null)} className="group/chapters fixed top-[12px] right-[6%] hidden items-center gap-2.5 select-none lg:flex">
        <span className="font-mono-mrz text-[10px] font-medium tracking-[0.14em] text-[#EAF4EC]/55 transition-colors duration-150 group-hover/chapters:text-[#F4FAF5]/85">
          {displayChapter.label}
        </span>
        <div className="flex items-center">
          {CHAPTER_TICKS.map((t) => {
            const active = t.state === state;
            return (
              <button
                key={t.state} type="button" onClick={() => onJump(t.state)}
                onMouseEnter={() => setHoveredChapter(t.state)} onFocus={() => setHoveredChapter(t.state)} onBlur={() => setHoveredChapter(null)}
                aria-label={`跳转到 ${t.label}`} aria-current={active ? "step" : undefined} title={t.label}
                className="group/tick flex h-5 cursor-pointer items-center justify-center px-[4px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4FAF5]/85"
              >
                <span aria-hidden="true" className={`rounded-full transition-all duration-200 ${active ? "h-[2.5px] w-4 bg-[#F4FAF5]/90" : "h-[5px] w-[5px] bg-[#EAF4EC]/30 group-hover/tick:bg-[#EAF4EC]/80"}`} />
              </button>
            );
          })}
        </div>
      </nav>

      <div style={{ zIndex: 40 }} className="fixed top-4 right-4 lg:top-auto lg:bottom-[10px] lg:right-[6%] flex items-center gap-1.5 sm:gap-2.5 lg:gap-3 select-none">
        <button
          type="button" onClick={handleShare} aria-label="复制当前页链接" title="复制当前页链接"
          className="flex cursor-pointer items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em] text-[#EAF4EC]/68 transition-colors duration-150 hover:text-[#F4FAF5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#93DFC3]" strokeWidth={2} /> : <Link2 className="h-3.5 w-3.5" strokeWidth={1.8} />}
          <span className="hidden lg:inline">{copied ? "COPIED" : "SHARE"}</span>
        </button>

        <button
          type="button" onClick={handlePrint} aria-label="导出或打印 PDF 简历" title="导出 PDF（Cmd+P）"
          className="flex cursor-pointer items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em] text-[#EAF4EC]/68 transition-colors duration-150 hover:text-[#F4FAF5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85"
        >
          <Printer className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span className="hidden lg:inline">PDF</span>
        </button>

        <span aria-hidden="true" className="h-2.5 w-px bg-[#EAF4EC]/25" />

        {onToggleSound && (
          <>
            <button
              type="button" onClick={onToggleSound} aria-label="翻页音效开/关（快捷键 S）" aria-pressed={soundEnabled} title="翻页音效开/关（快捷键 S）"
              className={`group/sfx flex cursor-pointer items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85 ${soundEnabled ? "text-[#EAF4EC]/75 hover:text-[#F4FAF5]" : "text-[#EAF4EC]/38 hover:text-[#EAF4EC]/75"}`}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" strokeWidth={1.85} /> : <VolumeX className="h-3.5 w-3.5" strokeWidth={1.85} />}
              <span className={`hidden lg:inline ${soundEnabled ? "" : "line-through"}`}>SFX</span>
            </button>
            <span aria-hidden="true" className="h-2.5 w-px bg-[#EAF4EC]/25" />
          </>
        )}

        <div role="group" aria-label="切换渲染引擎" className="group/engine flex items-center gap-1.5">
          <span className="hidden lg:inline font-mono-mrz text-[10px] font-medium uppercase tracking-[0.16em] text-[#EAF4EC]/50 transition-colors duration-150 group-hover/engine:text-[#EAF4EC]/80">ENGINE</span>
          <div className="flex items-center gap-1 font-mono-mrz text-[10px] font-medium uppercase tracking-[0.14em]">
            {ENGINE_OPTIONS.map((opt, idx) => {
              const active = opt.id === engineMode;
              return (
                <span key={opt.id} className="inline-flex items-center gap-1">
                  {idx > 0 && <span aria-hidden="true" className="text-[#EAF4EC]/30">/</span>}
                  <button
                    type="button" onClick={() => onSelectEngineMode(opt.id)} aria-label={opt.title} aria-pressed={active} title={opt.title}
                    className={`cursor-pointer border-b pb-[1px] leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85 ${active ? "border-[#F4FAF5]/85 text-[#F4FAF5]" : "border-transparent text-[#EAF4EC]/45 hover:text-[#EAF4EC]/80"}`}
                  >
                    {opt.code}
                  </button>
                </span>
              );
            })}
          </div>
        </div>

        <span aria-hidden="true" className="h-2.5 w-px bg-[#EAF4EC]/25" />

        <div role="group" aria-label="切换切割垫桌面材质" className="group/mat flex items-center gap-1 sm:gap-2">
          <span className="hidden lg:inline font-mono-mrz text-[10px] font-medium uppercase tracking-[0.16em] text-[#EAF4EC]/55 transition-colors duration-150 group-hover/mat:text-[#EAF4EC]/85">MAT · {activeSwatch.code}</span>
          <div className="flex items-center gap-1">
            {MAT_SWATCHES.map((s) => {
              const active = s.id === matTheme;
              return (
                <button
                  key={s.id} type="button" onClick={() => onSelectMatTheme(s.id)}
                  aria-label={`切换桌面：${s.labelZh}`} aria-pressed={active} title={`${s.labelZh}（按 M 切换）`}
                  className="group/dot flex h-6 w-6 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F7F3]/85"
                >
                  <span
                    aria-hidden="true"
                    className="h-[14px] w-[14px] rounded-full transition-transform duration-150 group-hover/dot:scale-110 group-active/dot:scale-95"
                    style={{
                      backgroundColor: s.color,
                      boxShadow: "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -1px 1px rgba(0,0,0,0.35)",
                      outline: active ? "1.5px solid rgba(242,247,243,0.88)" : "1px solid rgba(242,247,243,0.3)",
                      outlineOffset: active ? "2.5px" : "0px",
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        aria-hidden={!showGestureHint} style={{ zIndex: 40 }}
        className={`pointer-events-none fixed bottom-[14px] left-1/2 hidden -translate-x-1/2 items-center font-mono-mrz text-[10px] tracking-[0.2em] text-[#EAF4EC]/52 transition-opacity duration-500 select-none lg:flex ${showGestureHint ? "opacity-100" : "opacity-0"}`}
      >
        拖拽书角 · 滚轮 · ← → 翻阅
      </div>

      {canPrev && <SideNavButton dir="prev" onClick={onPrev} />}
      {canNext && <SideNavButton dir="next" onClick={onNext} />}
    </>
  );
}
