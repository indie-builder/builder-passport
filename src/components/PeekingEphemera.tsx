import { memo, useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { playCardSlide, playMicroTick } from "../lib/sounds";
import { HELLO_ROLES } from "../lib/visuals";

type EphemeronProps = { isActivePage: boolean; onJump: () => void };

const FACE_BASE: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", contain: "layout style" };
const FRONT_FACE: CSSProperties = { ...FACE_BASE, transform: "translateZ(0.9px)" };
const BACK_FACE: CSSProperties = { ...FACE_BASE, transform: "rotateY(180deg) translateZ(-0.8px)" };

export const HelloSticker = memo(function HelloSticker({ isActivePage, onJump }: EphemeronProps) {
  const [roleIdx, setRoleIdx] = useState(0);
  const onFront = (e: MouseEvent) => {
    e.stopPropagation(); playMicroTick();
    if (isActivePage) setRoleIdx((i) => (i + 1) % HELLO_ROLES.length); else onJump();
  };
  const onBack = (e: MouseEvent) => { e.stopPropagation(); playMicroTick(); onJump(); };

  return (
    <div className="pointer-events-none absolute select-none" style={{ bottom: "6.5%", right: "-6.4%", width: "35.5%", aspectRatio: "1.56 / 1", transform: "rotate(-11deg)", transformStyle: "preserve-3d" }}>
      <button
        type="button" data-interactive="true" onClick={onFront}
        aria-label={isActivePage ? "切换身份标签" : "跳转到第 01 章 个人档案"} title={isActivePage ? "点击切换身份标签" : "跳转：01 个人档案"}
        className="group pointer-events-auto absolute inset-0 cursor-pointer rounded-[12%] p-[3%] text-left transition-transform duration-200 hover:scale-[1.035] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#394A8F]"
        style={{ ...FRONT_FACE, background: "#FCFBF7", boxShadow: "0 8px 18px rgba(18,25,22,0.24), 0 2px 4px rgba(18,25,22,0.16)" }}
      >
        <div className="flex h-full w-full flex-col overflow-hidden rounded-[9%] border-[1.5px] border-[#C84D51] bg-[#D95D60]">
          <div className="flex shrink-0 flex-col items-center justify-center pt-[3%] pb-[1.5%] leading-none text-[#FDFBF7]">
            <span className="font-display font-black tracking-[0.06em]" style={{ fontSize: "clamp(11px, 1.45vw, 19px)", lineHeight: 0.94 }}>HELLO</span>
            <span className="font-editorial mt-[1%] tracking-[0.04em] opacity-95" style={{ fontSize: "clamp(6.5px, 0.62vw, 9px)" }}>my name is</span>
          </div>
          <div className="mx-[4.5%] flex min-h-0 flex-1 flex-col items-center justify-center rounded-[5%] bg-[#FBF9F4] px-[4%]">
            <span className="font-marker font-bold text-[#1A1C1E]" style={{ fontSize: "clamp(14px, 1.85vw, 25px)", lineHeight: 1.0, transform: "rotate(-2deg)" }}>陈远</span>
            <span className="font-mono-mrz mt-[1%] tracking-[0.05em] text-[#5B6066]" style={{ fontSize: "clamp(5.5px, 0.52vw, 7.5px)" }}>@indie-builder</span>
          </div>
          <div className="font-mono-mrz flex shrink-0 items-center justify-center px-[4%] py-[2.2%] text-center font-medium tracking-[0.1em] whitespace-nowrap text-[#FDECEB]/95" style={{ fontSize: "clamp(5px, 0.46vw, 7px)", lineHeight: 1.1 }}>
            {HELLO_ROLES[roleIdx]}
          </div>
        </div>
      </button>
      <button
        type="button" data-interactive="true" onClick={onBack} aria-label="返回第 01 章 个人档案" title="返回：01 个人档案"
        className="pointer-events-auto absolute inset-0 cursor-pointer rounded-[12%] transition-transform duration-200 hover:scale-[1.03]"
        style={{ ...BACK_FACE, background: "linear-gradient(135deg, #F5F3EC 0%, #EAE7DE 100%)", border: "1px solid rgba(130,126,114,0.28)", boxShadow: "0 6px 14px rgba(18,25,22,0.22), inset 0 1px 0 rgba(255,255,255,0.7)" }}
      />
    </div>
  );
});

function MascotSilhouette({ fill, strokeWidth, transform, opacity }: { fill: string; strokeWidth: number; transform?: string; opacity?: number }) {
  return (
    <g transform={transform} fill={fill} stroke={fill} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" opacity={opacity}>
      <path d="M 24 24 L 156 16 L 160 48 L 28 56 Z" />
      <circle cx="90" cy="102" r="56" />
      <path d="M 142 74 L 166 64 L 152 94 Z" />
      <path d="M 34 86 L 14 98 L 34 112 Z" />
      <path d="M 24 150 L 154 160 L 148 190 L 18 180 Z" />
    </g>
  );
}

export const MascotSticker = memo(function MascotSticker({ isActivePage, onJump }: EphemeronProps) {
  const onClick = (e: MouseEvent) => { e.stopPropagation(); playMicroTick(); onJump(); };
  return (
    <div className="pointer-events-none absolute select-none" style={{ top: "43.5%", right: "-6.8%", width: "24.8%", aspectRatio: "1 / 1.15", transform: "rotate(6deg)", transformStyle: "preserve-3d" }}>
      <button
        type="button" data-interactive="true" onClick={onClick}
        aria-label={isActivePage ? "抽出首个项目签证附页" : "跳转到第 04 章 项目签证"} title={isActivePage ? "点击抽出项目签证附页" : "跳转：04 项目签证"}
        className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent p-0 transition-transform duration-200 hover:scale-[1.05] focus-visible:outline-2 focus-visible:outline-[#394A8F]"
        style={FRONT_FACE}
      >
        <svg viewBox="0 0 180 206" className="h-full w-full overflow-visible" aria-hidden="true">
          <MascotSilhouette fill="#121916" strokeWidth={18} transform="translate(2, 6)" opacity={0.22} />
          <MascotSilhouette fill="#FAF8F3" strokeWidth={16} />
          <circle cx="90" cy="102" r="63" fill="none" stroke="rgba(40,46,56,0.12)" strokeWidth="1.2" />
          <g transform="rotate(-4 90 36)">
            <rect x="24" y="18" width="132" height="30" rx="6" fill="#1E2430" />
            <rect x="28" y="22" width="124" height="22" rx="4" fill="#F1D262" />
            <text x="90" y="37.5" textAnchor="middle" fill="#1B1F26" fontFamily="'Oswald', sans-serif" fontWeight="700" fontSize="12.5" letterSpacing="0.9">12 YRS · CRAFT</text>
          </g>
          <circle cx="90" cy="102" r="52" fill="#2A3778" />
          <circle cx="90" cy="102" r="46" fill="none" stroke="#F1D262" strokeWidth="2" strokeDasharray="3 4" />
          <path d="M 48 122 C 48 111, 61 108, 67 115 C 73 105, 92 104, 98 113 C 106 106, 124 110, 128 122 C 132 134, 118 143, 90 143 C 62 143, 48 134, 48 122 Z" fill="#F6F2E8" stroke="#1E2430" strokeWidth="3" />
          <rect x="64" y="69" width="52" height="42" rx="10" fill="#EA7773" stroke="#1E2430" strokeWidth="3.5" />
          <line x1="90" y1="69" x2="90" y2="57" stroke="#1E2430" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="90" cy="54" r="5" fill="#F1D262" stroke="#1E2430" strokeWidth="2.5" />
          <rect x="71" y="77" width="38" height="24" rx="5" fill="#192038" />
          <rect x="78" y="84" width="6" height="6" rx="1.5" fill="#93DFC3" />
          <rect x="96" y="84" width="6" height="6" rx="1.5" fill="#93DFC3" />
          <path d="M 85 95 Q 90 99 95 95" fill="none" stroke="#F1D262" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 149 69 L 153 79 L 163 81 L 154 86 L 156 96 L 147 89 L 138 94 L 142 84 L 134 77 L 145 78 Z" fill="#F1D262" stroke="#1E2430" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 32 91 L 22 98 L 32 105" fill="none" stroke="#93DFC3" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <g transform="rotate(4 90 170)">
            <rect x="22" y="153" width="136" height="31" rx="6" fill="#1E2430" />
            <rect x="26" y="157" width="128" height="23" rx="4" fill="#F6F2E8" />
            <text x="90" y="173.5" textAnchor="middle" fill="#1B1F26" fontFamily="'JetBrains Mono', monospace" fontWeight="700" fontSize="12.5" letterSpacing="0.8">INDIE BUILDER</text>
          </g>
        </svg>
      </button>
      <button
        type="button" data-interactive="true" onClick={onClick} aria-label="返回第 04 章 项目签证" title="返回：04 项目签证"
        className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent p-0 transition-transform duration-200 hover:scale-[1.04]"
        style={BACK_FACE}
      >
        <svg viewBox="0 0 180 206" className="h-full w-full overflow-visible" aria-hidden="true">
          <MascotSilhouette fill="#121916" strokeWidth={17} transform="translate(-2, 5)" opacity={0.18} />
          <MascotSilhouette fill="#F3F1EA" strokeWidth={16} />
        </svg>
      </button>
    </div>
  );
});

export const ArchivePostcard = memo(function ArchivePostcard({ isActivePage, onJump }: EphemeronProps) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => { if (!isActivePage) setFlipped(false); }, [isActivePage]);

  const onFront = (e: MouseEvent) => {
    e.stopPropagation();
    if (isActivePage) { playCardSlide(true); setFlipped(true); } else { playMicroTick(); onJump(); }
  };
  const onBack = (e?: { stopPropagation: () => void }) => {
    e?.stopPropagation();
    if (isActivePage && flipped) { playCardSlide(false); setFlipped(false); } else { playMicroTick(); onJump(); }
  };

  return (
    <div className="pointer-events-none absolute select-none" style={{ top: "-5.0%", right: "8.8%", width: "28.5%", aspectRatio: "0.78 / 1", transform: "rotate(-3.5deg)", transformStyle: "preserve-3d" }}>
      <div
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d", transform: flipped ? "translateZ(6px) rotateY(180deg)" : "translateZ(0px) rotateY(0deg)", transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      >
        <button
          type="button" data-interactive="true" onClick={onFront}
          aria-label={isActivePage ? "翻转查看小站明信片背面寄语" : "跳转到第 05 章 持续输入"} title={isActivePage ? "点击翻看明信片背面寄语" : "跳转：05 持续输入"}
          className="pointer-events-auto absolute inset-0 cursor-pointer overflow-hidden rounded-[4%] p-[4.5%] text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#394A8F]"
          style={{ ...FRONT_FACE, background: "#F5F2E9", border: "1px solid rgba(90,96,92,0.2)", boxShadow: "0 8px 18px rgba(18,25,22,0.24), 0 2px 4px rgba(18,25,22,0.14)" }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[2%] bg-[#DCE4DF]">
            <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="pcSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CEDBD6" /><stop offset="42%" stopColor="#EFE3C6" /><stop offset="68%" stopColor="#E9C79B" /><stop offset="100%" stopColor="#263B48" />
                </linearGradient>
                <radialGradient id="pcSun" cx="68%" cy="46%" r="28%">
                  <stop offset="0%" stopColor="#FFF7DC" /><stop offset="55%" stopColor="#F5CA7A" /><stop offset="100%" stopColor="#F5CA7A" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="200" height="250" fill="url(#pcSky)" />
              <circle cx="136" cy="112" r="46" fill="url(#pcSun)" />
              <circle cx="136" cy="112" r="20" fill="#F8D88C" opacity="0.92" />
              <path d="M 0 144 Q 36 106 72 126 T 144 118 T 200 132 L 200 250 L 0 250 Z" fill="#6D8A91" opacity="0.72" />
              <path d="M 0 162 Q 46 122 92 148 T 174 134 L 200 146 L 200 250 L 0 250 Z" fill="#3A5965" />
              <rect x="0" y="164" width="200" height="32" fill="#2A4452" opacity="0.65" />
              <line x1="110" y1="173" x2="158" y2="173" stroke="#F8D88C" strokeWidth="2" opacity="0.65" />
              <line x1="120" y1="179" x2="148" y2="179" stroke="#F8D88C" strokeWidth="1.5" opacity="0.5" />
              <path d="M 0 182 Q 42 164 88 186 T 200 176 L 200 250 L 0 250 Z" fill="#192832" />
              <path d="M 22 186 L 29 158 L 36 186 Z" fill="#132029" /><path d="M 35 189 L 40 168 L 45 189 Z" fill="#132029" />
              <path d="M 164 182 L 172 150 L 180 182 Z" fill="#132029" /><path d="M 178 184 L 184 162 L 190 184 Z" fill="#132029" />
              <rect x="0" y="192" width="200" height="58" fill="#18232C" />
            </svg>
            <div className="relative z-10 px-[8%] pt-[6%]">
              <p className="font-editorial font-semibold tracking-[0.01em] text-[#1F272B]" style={{ fontSize: "clamp(8.5px, 0.92vw, 13px)", lineHeight: 1.05 }}>Greetings from</p>
            </div>
            <div className="flex-1" />
            <div className="relative z-10 flex flex-col items-center px-[6%] pb-[7%] text-center">
              <span className="font-display font-black tracking-[0.05em] text-[#F4D27A]" style={{ fontSize: "clamp(10px, 1.12vw, 15.5px)", lineHeight: 1.05 }}>小站 ARCHIVE</span>
              <span className="font-mono-mrz mt-[2%] whitespace-nowrap tracking-[0.05em] text-[#D7E2DE]/90" style={{ fontSize: "clamp(5px, 0.44vw, 6.8px)" }}>EST. 2014 · 2,551+ NOTES</span>
            </div>
          </div>
        </button>

        <div
          role="button" tabIndex={0} data-interactive="true" onClick={onBack}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onBack(e); } }}
          aria-label={isActivePage && flipped ? "翻回明信片正面" : "返回第 05 章 持续输入"} title={isActivePage && flipped ? "点击翻回正面" : "返回：05 持续输入"}
          className="pointer-events-auto absolute inset-0 cursor-pointer overflow-hidden rounded-[4%] text-left"
          style={{ ...BACK_FACE, background: "linear-gradient(180deg, #F5F2E8 0%, #EBE7DA 100%)", border: "1px solid rgba(118,114,102,0.28)", boxShadow: "0 8px 18px rgba(18,25,22,0.24), inset 0 1px 0 rgba(255,255,255,0.7)" }}
        >
          <div className={`flex h-full w-full flex-col justify-between px-[8%] pt-[22%] pb-[7%] transition-opacity duration-200 ${isActivePage && flipped ? "opacity-100" : "opacity-0"}`}>
            <div className="flex items-start justify-between gap-[6%]">
              <div className="font-mono-mrz flex h-[28px] w-[28px] shrink-0 flex-col items-center justify-center rounded-full border border-dashed border-[#394A8F]/60 text-center leading-none text-[#394A8F]">
                <span style={{ fontSize: "clamp(4px, 0.34vw, 5.2px)", fontWeight: 700 }}>SHANGHAI</span>
                <span style={{ fontSize: "clamp(4.5px, 0.38vw, 5.8px)" }}>2026</span>
              </div>
              <div className="font-mono-mrz rounded-[2px] border border-dashed border-[#B8504D]/65 bg-[#E9D1D1]/55 px-[5%] py-[3%] text-center leading-tight text-[#7D2B28]" style={{ fontSize: "clamp(4.5px, 0.38vw, 6px)" }}>
                <div className="font-bold">POST</div><div>2026</div>
              </div>
            </div>
            <div className="my-auto border-y border-dashed border-[#C7C0B0] py-[7%]">
              <p className="font-editorial leading-[1.45] text-[#22272D]" style={{ fontSize: "clamp(7px, 0.66vw, 9.8px)" }}>把真实工程做成经得起长期使用的作品。</p>
              <p className="font-marker mt-[4%] text-right text-[#585E66]" style={{ fontSize: "clamp(7.5px, 0.72vw, 10.5px)" }}>— 陈远</p>
            </div>
            <div className="font-mono-mrz flex items-center justify-between gap-1">
              <a href="https://default-coder.lovemyrmb.cn/" target="_blank" rel="noreferrer" onClick={(e) => { e.stopPropagation(); playMicroTick(); }} className="font-semibold text-[#2E3E85] underline decoration-[#2E3E85]/40 underline-offset-2 hover:text-[#1A2557]" style={{ fontSize: "clamp(5.5px, 0.5vw, 7.8px)" }}>访问小站 →</a>
              <span className="text-[#6B7075]" style={{ fontSize: "clamp(5px, 0.45vw, 7px)" }}>↺ 翻回正面</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
