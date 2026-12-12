import { memo, useEffect, useState } from "react";
import { playCardSlide, playMicroTick } from "../lib/sounds";

const HELLO_ROLES = [
  "BUILDER · CLASS OF 2014",
  "ARCHITECT · 12 YRS",
  "AGENT PLATFORM · 2026",
  "FULL-STACK · MAKER",
] as const;

type EphemeronProps = {
  isActivePage: boolean;
  onJump: () => void;
};

/**
 * Leaf 1 front bottom-right: iconic red/white "HELLO my name is" sticker.
 * Protrudes ~20% past right edge on States 0-1, flips to show clean white
 * die-cut adhesive backing on the left edge across States 2-7.
 */
export const HelloSticker = memo(function HelloSticker({
  isActivePage,
  onJump,
}: EphemeronProps) {
  const [roleIdx, setRoleIdx] = useState(0);

  const handleFrontClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playMicroTick();
    if (isActivePage) {
      setRoleIdx((i) => (i + 1) % HELLO_ROLES.length);
    } else {
      onJump();
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playMicroTick();
    onJump();
  };

  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{
        bottom: "6.5%",
        right: "-7.8%",
        width: "37.5%",
        aspectRatio: "1.56 / 1",
        transform: "rotate(-11deg)",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Front face: Red HELLO sticker */}
      <button
        type="button"
        data-interactive="true"
        onClick={handleFrontClick}
        aria-label={isActivePage ? "切换身份标签" : "跳转到第 01 章 个人档案"}
        title={isActivePage ? "点击切换身份标签" : "跳转：01 个人档案"}
        className="group pointer-events-auto absolute inset-0 cursor-pointer rounded-[12%] p-[3%] text-left transition-transform duration-200 hover:scale-[1.035] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#394A8F]"
        style={{
          background: "#FCFBF7",
          boxShadow:
            "0 8px 18px rgba(18, 25, 22, 0.24), 0 2px 4px rgba(18, 25, 22, 0.16)",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "translateZ(0.9px)",
          contain: "layout style",
        }}
      >
        <div
          className="flex h-full w-full flex-col overflow-hidden rounded-[9%]"
          style={{
            background: "#D95D60",
            border: "1.5px solid #C84D51",
          }}
        >
          {/* Red header */}
          <div className="flex flex-col items-center justify-center pt-[4.5%] pb-[2.5%] leading-none text-[#FDFBF7]">
            <span
              className="font-black tracking-[0.06em]"
              style={{
                fontFamily: "'Oswald', 'Anton', sans-serif",
                fontSize: "clamp(13px, 1.85vw, 24px)",
                lineHeight: 0.96,
              }}
            >
              HELLO
            </span>
            <span
              className="mt-[1.5%] tracking-[0.04em] opacity-95"
              style={{
                fontFamily: "'Newsreader', Georgia, serif",
                fontSize: "clamp(7px, 0.72vw, 10.5px)",
              }}
            >
              my name is
            </span>
          </div>

          {/* White writing area */}
          <div className="mx-[4.5%] flex flex-1 flex-col items-center justify-center rounded-[5%] bg-[#FBF9F4] px-[4%]">
            <span
              className="font-bold text-[#1A1C1E]"
              style={{
                fontFamily: "'Caveat', 'Noto Serif SC', cursive",
                fontSize: "clamp(18px, 2.3vw, 31px)",
                lineHeight: 1.02,
                transform: "rotate(-2deg)",
              }}
            >
              陈远
            </span>
            <span
              className="mt-[1%] tracking-[0.05em] text-[#5B6066]"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "clamp(6px, 0.58vw, 8.5px)",
              }}
            >
              @indie-builder
            </span>
          </div>

          {/* Bottom red footer strip */}
          <div
            className="flex items-center justify-center py-[3.2%] text-center font-medium tracking-[0.11em] text-[#FDECEB]/90"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "clamp(5.5px, 0.5vw, 7.5px)",
            }}
          >
            {HELLO_ROLES[roleIdx]}
          </div>
        </div>
      </button>

      {/* Back face: Clean white adhesive backing peeking left on States 2-7 */}
      <button
        type="button"
        data-interactive="true"
        onClick={handleBackClick}
        aria-label="返回第 01 章 个人档案"
        title="返回：01 个人档案"
        className="pointer-events-auto absolute inset-0 cursor-pointer rounded-[12%] transition-transform duration-200 hover:scale-[1.03]"
        style={{
          background: "linear-gradient(135deg, #F5F3EC 0%, #EAE7DE 100%)",
          border: "1px solid rgba(130, 126, 114, 0.28)",
          boxShadow:
            "0 6px 14px rgba(18, 25, 22, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "rotateY(180deg) translateZ(-0.8px)",
          contain: "layout style",
        }}
      />
    </div>
  );
});

/**
 * Leaf 4 front mid-right: charming crisp SVG die-cut vinyl builder sticker.
 * Protrudes ~25% past right edge on States 0-4, flips to show matching
 * die-cut white vinyl silhouette on the left edge across States 5-7.
 */
export const MascotSticker = memo(function MascotSticker({
  isActivePage,
  onJump,
}: EphemeronProps) {
  const handleFrontClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playMicroTick();
    onJump();
  };

  const handleBackClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playMicroTick();
    onJump();
  };

  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{
        top: "43.5%",
        right: "-8.2%",
        width: "26.5%",
        aspectRatio: "1 / 1.15",
        transform: "rotate(6deg)",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Front face: Die-cut vinyl builder badge */}
      <button
        type="button"
        data-interactive="true"
        onClick={handleFrontClick}
        aria-label={isActivePage ? "抽出首个项目签证附页" : "跳转到第 04 章 项目签证"}
        title={isActivePage ? "点击抽出项目签证附页" : "跳转：04 项目签证"}
        className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent p-0 transition-transform duration-200 hover:scale-[1.05] focus-visible:outline-2 focus-visible:outline-[#394A8F]"
        style={{
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "translateZ(0.9px)",
          contain: "layout style",
        }}
      >
        <svg
          viewBox="0 0 180 206"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Lightweight vector drop shadow (zero CSS filter rasterization during 3D flip) */}
          <g
            transform="translate(2, 6)"
            fill="#121916"
            stroke="#121916"
            strokeWidth="18"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.22"
          >
            <path d="M 24 24 L 156 16 L 160 48 L 28 56 Z" />
            <circle cx="90" cy="102" r="56" />
            <path d="M 142 74 L 166 64 L 152 94 Z" />
            <path d="M 34 86 L 14 98 L 34 112 Z" />
            <path d="M 24 150 L 154 160 L 148 190 L 18 180 Z" />
          </g>

          {/* Thick white die-cut vinyl outer silhouette */}
          <g
            fill="#FAF8F3"
            stroke="#FAF8F3"
            strokeWidth="16"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M 24 24 L 156 16 L 160 48 L 28 56 Z" />
            <circle cx="90" cy="102" r="56" />
            <path d="M 142 74 L 166 64 L 152 94 Z" />
            <path d="M 34 86 L 14 98 L 34 112 Z" />
            <path d="M 24 150 L 154 160 L 148 190 L 18 180 Z" />
          </g>

          {/* Subtle vinyl rim edge */}
          <g
            fill="none"
            stroke="rgba(40,46,56,0.12)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          >
            <circle cx="90" cy="102" r="63" />
          </g>

          {/* Top ribbon: 12 YRS · CRAFT */}
          <g transform="rotate(-4 90 36)">
            <rect
              x="24"
              y="18"
              width="132"
              height="30"
              rx="6"
              fill="#1E2430"
            />
            <rect
              x="28"
              y="22"
              width="124"
              height="22"
              rx="4"
              fill="#F1D262"
            />
            <text
              x="90"
              y="37.5"
              textAnchor="middle"
              fill="#1B1F26"
              fontFamily="'Oswald', sans-serif"
              fontWeight="700"
              fontSize="12.5"
              letterSpacing="0.9"
            >
              12 YRS · CRAFT
            </text>
          </g>

          {/* Center circular retro-builder vinyl art */}
          <circle cx="90" cy="102" r="52" fill="#2A3778" />
          <circle
            cx="90"
            cy="102"
            r="46"
            fill="none"
            stroke="#F1D262"
            strokeWidth="2"
            strokeDasharray="3 4"
          />

          {/* Cloud & code wave base */}
          <path
            d="M 48 122 C 48 111, 61 108, 67 115 C 73 105, 92 104, 98 113 C 106 106, 124 110, 128 122 C 132 134, 118 143, 90 143 C 62 143, 48 134, 48 122 Z"
            fill="#F6F2E8"
            stroke="#1E2430"
            strokeWidth="3"
          />

          {/* Cute pixel/terminal builder bot */}
          <rect
            x="64"
            y="69"
            width="52"
            height="42"
            rx="10"
            fill="#EA7773"
            stroke="#1E2430"
            strokeWidth="3.5"
          />
          {/* Antenna spark */}
          <line
            x1="90"
            y1="69"
            x2="90"
            y2="57"
            stroke="#1E2430"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="90" cy="54" r="5" fill="#F1D262" stroke="#1E2430" strokeWidth="2.5" />

          {/* Screen face */}
          <rect
            x="71"
            y="77"
            width="38"
            height="24"
            rx="5"
            fill="#192038"
          />
          {/* Glowing pixel eyes */}
          <rect x="78" y="84" width="6" height="6" rx="1.5" fill="#93DFC3" />
          <rect x="96" y="84" width="6" height="6" rx="1.5" fill="#93DFC3" />
          {/* Smile / terminal prompt */}
          <path
            d="M 85 95 Q 90 99 95 95"
            fill="none"
            stroke="#F1D262"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Sparkle star bursting right */}
          <path
            d="M 149 69 L 153 79 L 163 81 L 154 86 L 156 96 L 147 89 L 138 94 L 142 84 L 134 77 L 145 78 Z"
            fill="#F1D262"
            stroke="#1E2430"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Left mini code bracket burst */}
          <path
            d="M 32 91 L 22 98 L 32 105"
            fill="none"
            stroke="#93DFC3"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Bottom ribbon: INDIE BUILDER */}
          <g transform="rotate(4 90 170)">
            <rect
              x="22"
              y="153"
              width="136"
              height="31"
              rx="6"
              fill="#1E2430"
            />
            <rect
              x="26"
              y="157"
              width="128"
              height="23"
              rx="4"
              fill="#F6F2E8"
            />
            <text
              x="90"
              y="173.5"
              textAnchor="middle"
              fill="#1B1F26"
              fontFamily="'JetBrains Mono', monospace"
              fontWeight="700"
              fontSize="12.5"
              letterSpacing="0.8"
            >
              INDIE BUILDER
            </text>
          </g>
        </svg>
      </button>

      {/* Back face: Exact matching white vinyl die-cut backing */}
      <button
        type="button"
        data-interactive="true"
        onClick={handleBackClick}
        aria-label="返回第 04 章 项目签证"
        title="返回：04 项目签证"
        className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent p-0 transition-transform duration-200 hover:scale-[1.04]"
        style={{
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "rotateY(180deg) translateZ(-0.8px)",
          contain: "layout style",
        }}
      >
        <svg
          viewBox="0 0 180 206"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <g
            transform="translate(-2, 5)"
            fill="#121916"
            stroke="#121916"
            strokeWidth="17"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.18"
          >
            <path d="M 24 24 L 156 16 L 160 48 L 28 56 Z" />
            <circle cx="90" cy="102" r="56" />
            <path d="M 142 74 L 166 64 L 152 94 Z" />
            <path d="M 34 86 L 14 98 L 34 112 Z" />
            <path d="M 24 150 L 154 160 L 148 190 L 18 180 Z" />
          </g>
          <g
            fill="#F3F1EA"
            stroke="#F3F1EA"
            strokeWidth="16"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M 24 24 L 156 16 L 160 48 L 28 56 Z" />
            <circle cx="90" cy="102" r="56" />
            <path d="M 142 74 L 166 64 L 152 94 Z" />
            <path d="M 34 86 L 14 98 L 34 112 Z" />
            <path d="M 24 150 L 154 160 L 148 190 L 18 180 Z" />
          </g>
        </svg>
      </button>
    </div>
  );
});

/**
 * Leaf 5 front top-right: vintage illustrated landscape/desk postcard.
 * Protrudes ~16% above the top edge so "Greetings from" peeks out on States 0-4,
 * flips 180deg in-place on State 5 to reveal the vintage Postcard Back (stamp, postmark,
 * handwritten note & site link), and shows clean cream stock peeking top-left on States 6-7.
 */
export const ArchivePostcard = memo(function ArchivePostcard({
  isActivePage,
  onJump,
}: EphemeronProps) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!isActivePage) {
      setFlipped(false);
    }
  }, [isActivePage]);

  const handleFrontClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isActivePage) {
      playCardSlide(true);
      setFlipped(true);
    } else {
      playMicroTick();
      onJump();
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isActivePage && flipped) {
      playCardSlide(false);
      setFlipped(false);
    } else {
      playMicroTick();
      onJump();
    }
  };

  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{
        top: "-6.2%",
        right: "5.2%",
        width: "31%",
        aspectRatio: "0.78 / 1",
        transform: "rotate(-3.5deg)",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Inner 3D flipper: stays flush when not flipped, lifts + flips 180deg in-place on State 5 */}
      <div
        className="relative h-full w-full"
        style={{
          transformStyle: "preserve-3d",
          transform: flipped
            ? "translateZ(6px) rotateY(180deg)"
            : "translateZ(0px) rotateY(0deg)",
          transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Front face: Vintage illustrated archive postcard */}
        <button
          type="button"
          data-interactive="true"
          onClick={handleFrontClick}
          aria-label={
            isActivePage
              ? "翻转查看小站明信片背面寄语"
              : "跳转到第 05 章 持续输入"
          }
          title={
            isActivePage ? "点击翻看明信片背面寄语" : "跳转：05 持续输入"
          }
          className="pointer-events-auto absolute inset-0 cursor-pointer overflow-hidden rounded-[4%] p-[4.5%] text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#394A8F]"
          style={{
            background: "#F5F2E9",
            border: "1px solid rgba(90, 96, 92, 0.2)",
            boxShadow:
              "0 8px 18px rgba(18, 25, 22, 0.24), 0 2px 4px rgba(18, 25, 22, 0.14)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "translateZ(0.9px)",
            contain: "layout style",
          }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[2%] bg-[#DCE4DF]">
            {/* SVG vintage landscape + sunrise horizon */}
            <svg
              viewBox="0 0 200 250"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="pcSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CEDBD6" />
                  <stop offset="42%" stopColor="#EFE3C6" />
                  <stop offset="68%" stopColor="#E9C79B" />
                  <stop offset="100%" stopColor="#263B48" />
                </linearGradient>
                <radialGradient id="pcSun" cx="68%" cy="46%" r="28%">
                  <stop offset="0%" stopColor="#FFF7DC" />
                  <stop offset="55%" stopColor="#F5CA7A" />
                  <stop offset="100%" stopColor="#F5CA7A" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect width="200" height="250" fill="url(#pcSky)" />
              <circle cx="136" cy="112" r="46" fill="url(#pcSun)" />
              <circle cx="136" cy="112" r="20" fill="#F8D88C" opacity="0.92" />

              {/* Distant misty ridge */}
              <path
                d="M 0 144 Q 36 106 72 126 T 144 118 T 200 132 L 200 250 L 0 250 Z"
                fill="#6D8A91"
                opacity="0.72"
              />
              {/* Mid ridge */}
              <path
                d="M 0 162 Q 46 122 92 148 T 174 134 L 200 146 L 200 250 L 0 250 Z"
                fill="#3A5965"
              />
              {/* Water shimmer */}
              <rect
                x="0"
                y="164"
                width="200"
                height="32"
                fill="#2A4452"
                opacity="0.65"
              />
              <line
                x1="110"
                y1="173"
                x2="158"
                y2="173"
                stroke="#F8D88C"
                strokeWidth="2"
                opacity="0.65"
              />
              <line
                x1="120"
                y1="179"
                x2="148"
                y2="179"
                stroke="#F8D88C"
                strokeWidth="1.5"
                opacity="0.5"
              />

              {/* Foreground silhouette hills & pines */}
              <path
                d="M 0 182 Q 42 164 88 186 T 200 176 L 200 250 L 0 250 Z"
                fill="#192832"
              />
              {/* Crisp pine tree silhouettes */}
              <path d="M 22 186 L 29 158 L 36 186 Z" fill="#132029" />
              <path d="M 35 189 L 40 168 L 45 189 Z" fill="#132029" />
              <path d="M 164 182 L 172 150 L 180 182 Z" fill="#132029" />
              <path d="M 178 184 L 184 162 L 190 184 Z" fill="#132029" />

              {/* Bottom dark poster footer band */}
              <rect x="0" y="192" width="200" height="58" fill="#18232C" />
            </svg>

            {/* Top "Greetings from" label — sits right inside the protruding 16% top edge! */}
            <div className="relative z-10 px-[8%] pt-[6%]">
              <p
                className="font-semibold tracking-[0.01em] text-[#1F272B]"
                style={{
                  fontFamily: "'Newsreader', Georgia, serif",
                  fontSize: "clamp(8.5px, 0.92vw, 13px)",
                  lineHeight: 1.05,
                }}
              >
                Greetings from
              </p>
            </div>

            <div className="flex-1" />

            {/* Bottom poster typography */}
            <div className="relative z-10 flex flex-col items-center px-[6%] pb-[7%] text-center">
              <span
                className="font-black tracking-[0.05em] text-[#F4D27A]"
                style={{
                  fontFamily: "'Oswald', 'Noto Sans SC', sans-serif",
                  fontSize: "clamp(10px, 1.12vw, 15.5px)",
                  lineHeight: 1.05,
                }}
              >
                小站 ARCHIVE
              </span>
              <span
                className="mt-[2%] whitespace-nowrap tracking-[0.05em] text-[#D7E2DE]/90"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "clamp(5px, 0.44vw, 6.8px)",
                }}
              >
                EST. 2014 · 2,551+ NOTES
              </span>
            </div>
          </div>
        </button>

        {/* Back face: Clean cream top edge (visible on States 6-7) + rich vintage Postcard Back when flipped on State 5 */}
        <div
          role="button"
          tabIndex={0}
          data-interactive="true"
          onClick={handleBackClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleBackClick(
                e as unknown as React.MouseEvent<HTMLDivElement>,
              );
            }
          }}
          aria-label={
            isActivePage && flipped ? "翻回明信片正面" : "返回第 05 章 持续输入"
          }
          title={isActivePage && flipped ? "点击翻回正面" : "返回：05 持续输入"}
          className="pointer-events-auto absolute inset-0 cursor-pointer overflow-hidden rounded-[4%] text-left"
          style={{
            background: "linear-gradient(180deg, #F5F2E8 0%, #EBE7DA 100%)",
            border: "1px solid rgba(118, 114, 102, 0.28)",
            boxShadow:
              "0 8px 18px rgba(18, 25, 22, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(-0.8px)",
            contain: "layout style",
          }}
        >
          {/* Keep outer top ~21% completely clean cream so States 6-7 peeking tab stays pure cream stock */}
          <div
            className={`flex h-full w-full flex-col justify-between px-[8%] pt-[22%] pb-[7%] transition-opacity duration-200 ${
              isActivePage && flipped ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Top row: postmark + vintage stamp */}
            <div className="flex items-start justify-between gap-[6%]">
              <div className="flex h-[28px] w-[28px] shrink-0 flex-col items-center justify-center rounded-full border border-dashed border-[#394A8F]/60 text-center leading-none text-[#394A8F]">
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "clamp(4px, 0.34vw, 5.2px)",
                    fontWeight: 700,
                  }}
                >
                  SHANGHAI
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "clamp(4.5px, 0.38vw, 5.8px)",
                  }}
                >
                  2026
                </span>
              </div>

              <div
                className="rounded-[2px] border border-dashed border-[#B8504D]/65 bg-[#E9D1D1]/55 px-[5%] py-[3%] text-center leading-tight text-[#7D2B28]"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "clamp(4.5px, 0.38vw, 6px)",
                }}
              >
                <div className="font-bold">POST</div>
                <div>2026</div>
              </div>
            </div>

            {/* Handwritten-style archival message */}
            <div className="my-auto border-y border-dashed border-[#C7C0B0] py-[7%]">
              <p
                className="leading-[1.45] text-[#22272D]"
                style={{
                  fontFamily:
                    "'Newsreader', 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif",
                  fontSize: "clamp(7px, 0.66vw, 9.8px)",
                }}
              >
                把真实工程做成经得起长期使用的作品。
              </p>
              <p
                className="mt-[4%] text-right text-[#585E66]"
                style={{
                  fontFamily: "'Caveat', 'Songti SC', serif",
                  fontSize: "clamp(7.5px, 0.72vw, 10.5px)",
                }}
              >
                — 陈远
              </p>
            </div>

            {/* Footer: clickable site link + flip back cue */}
            <div className="flex items-center justify-between gap-1">
              <a
                href="https://default-coder.lovemyrmb.cn/"
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  playMicroTick();
                }}
                className="font-semibold text-[#2E3E85] underline decoration-[#2E3E85]/40 underline-offset-2 hover:text-[#1A2557]"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "clamp(5.5px, 0.5vw, 7.8px)",
                }}
              >
                访问小站 →
              </a>
              <span
                className="text-[#6B7075]"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "clamp(5px, 0.45vw, 7px)",
                }}
              >
                ↺ 翻回正面
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
