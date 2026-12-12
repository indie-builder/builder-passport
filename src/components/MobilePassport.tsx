import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PassportState, ResumeData } from "../data/resume";
import { FrontCover } from "./spreads/FrontCover";
import { Spread01Left, Spread01Right } from "./spreads/Spread01Identity";
import {
  Spread02Flap,
  Spread02Left,
  Spread02Right,
} from "./spreads/Spread02Career";
import { Spread03Left, Spread03Right } from "./spreads/Spread03Projects";
import { Spread04Left, Spread04Right } from "./spreads/Spread04Visas";
import { Spread05Left, Spread05Right } from "./spreads/Spread05Curation";
import { Spread06Left, Spread06Right } from "./spreads/Spread06Links";
import { CompanionCard } from "./spreads/BackCoverCard";

type MobileCard = {
  id: string;
  chapter: PassportState;
  title: string;
  isCover?: boolean;
  isSandCard?: boolean;
};

const MOBILE_CARDS: readonly MobileCard[] = [
  { id: "cover", chapter: 0, title: "封面 · Passport", isCover: true },
  { id: "01-bio", chapter: 1, title: "01 个人档案" },
  { id: "01-timeline", chapter: 1, title: "01 十二年印章" },
  { id: "02-career", chapter: 2, title: "02 十二年四段路" },
  { id: "02-chapters", chapter: 2, title: "02 履历章节" },
  { id: "02-receipt", chapter: 2, title: "02 履历小票" },
  { id: "03-craft", chapter: 3, title: "03 工程方法" },
  { id: "03-bib", chapter: 3, title: "03 工程凭据" },
  { id: "04-platforms", chapter: 4, title: "04 全链路交付" },
  { id: "04-visas", chapter: 4, title: "04 项目签证" },
  { id: "05-signal", chapter: 5, title: "05 信号雷达" },
  { id: "05-archive", chapter: 5, title: "05 工程策展" },
  { id: "06-links", chapter: 6, title: "06 公开入口" },
  { id: "06-seal", chapter: 6, title: "06 印戳与近况" },
  { id: "contact", chapter: 7, title: "封底 · 联系与问答", isSandCard: true },
];

type MobilePassportProps = {
  state: PassportState;
  data: ResumeData;
  onStateChange: (state: PassportState) => void;
};

export function MobilePassport({
  state,
  data,
  onStateChange,
}: MobilePassportProps) {
  const [cardIdx, setCardIdx] = useState(() => {
    const idx = MOBILE_CARDS.findIndex((c) => c.chapter === state);
    return idx >= 0 ? idx : 0;
  });
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const currentCard = MOBILE_CARDS[cardIdx] ?? MOBILE_CARDS[0];

  // Sync external chapter jumps (e.g. URL hash or back-to-cover button) to mobile deck
  useEffect(() => {
    if (MOBILE_CARDS[cardIdx]?.chapter !== state) {
      const target = MOBILE_CARDS.findIndex((c) => c.chapter === state);
      if (target >= 0) setCardIdx(target);
    }
  }, [state, cardIdx]);

  // Reset inline detail views when navigating away from their pages
  useEffect(() => {
    if (currentCard.id !== "02-chapters" && currentCard.id !== "02-receipt") {
      setActiveChapterId(null);
    }
    if (currentCard.id !== "04-visas") {
      setActiveProjectId(null);
    }
  }, [currentCard.id]);

  const goToCard = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(MOBILE_CARDS.length - 1, nextIdx));
    setCardIdx(clamped);
    const nextChapter = MOBILE_CARDS[clamped].chapter;
    if (nextChapter !== state) {
      onStateChange(nextChapter);
    }
  };

  const handleSelectChapterFromOverview = (id: string | null) => {
    setActiveChapterId(id);
    if (id) {
      const receiptIdx = MOBILE_CARDS.findIndex((c) => c.id === "02-receipt");
      if (receiptIdx >= 0) goToCard(receiptIdx);
    }
  };

  const handleInspectVisa = (projectId: string) => {
    const visasIdx = MOBILE_CARDS.findIndex((c) => c.id === "04-visas");
    if (visasIdx >= 0) {
      goToCard(visasIdx);
      setActiveProjectId(projectId);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) goToCard(cardIdx + 1);
      else goToCard(cardIdx - 1);
    }
  };

  const renderCardContent = (id: string) => {
    switch (id) {
      case "cover":
        return <FrontCover data={data} onOpen={() => goToCard(1)} />;
      case "01-bio":
        return <Spread01Left data={data} />;
      case "01-timeline":
        return <Spread01Right data={data} />;
      case "02-career":
        return <Spread02Left data={data} />;
      case "02-chapters":
        return (
          <Spread02Right
            data={data}
            activeChapterId={activeChapterId}
            onSelectChapter={handleSelectChapterFromOverview}
          />
        );
      case "02-receipt":
        return (
          <Spread02Flap
            data={data}
            isOpen={true}
            activeChapterId={activeChapterId}
            onSelectChapter={setActiveChapterId}
          />
        );
      case "03-craft":
        return <Spread03Left data={data} />;
      case "03-bib":
        return (
          <Spread03Right data={data} onInspectVisa={handleInspectVisa} />
        );
      case "04-platforms":
        return <Spread04Left data={data} />;
      case "04-visas":
        return (
          <Spread04Right
            data={data}
            activeProjectId={activeProjectId}
            onSelectProject={setActiveProjectId}
          />
        );
      case "05-signal":
        return <Spread05Left data={data} />;
      case "05-archive":
        return <Spread05Right data={data} />;
      case "06-links":
        return <Spread06Left data={data} />;
      case "06-seal":
        return <Spread06Right data={data} />;
      case "contact":
        return (
          <CompanionCard
            data={data}
            onJump={(s) => {
              const target = MOBILE_CARDS.findIndex((c) => c.chapter === s);
              if (target >= 0) goToCard(target);
            }}
          />
        );
      default:
        return null;
    }
  };

  const canPrev = cardIdx > 0;
  const canNext = cardIdx < MOBILE_CARDS.length - 1;

  return (
    <div
      className="relative z-15 flex h-dvh w-screen flex-col items-center justify-between px-4 pt-18 pb-5"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Single-page portrait passport card */}
      <div className="flex w-full flex-1 items-center justify-center">
        <div
          key={currentCard.id}
          className={`relative h-[min(70dvh,590px)] w-[min(90vw,calc(min(70dvh,590px)*0.715))] overflow-hidden transition-all duration-300 ${
            currentCard.isCover
              ? "rounded-[18px] shadow-[0_18px_42px_rgba(10,22,16,0.44)]"
              : currentCard.isSandCard
                ? "rounded-[14px] shadow-[0_18px_40px_rgba(10,22,16,0.34)]"
                : "rounded-[16px] p-[3.5px] shadow-[0_18px_42px_rgba(10,22,16,0.42)]"
          }`}
          style={
            !currentCard.isCover && !currentCard.isSandCard
              ? {
                  background:
                    "linear-gradient(135deg, #324285 0%, #243065 100%)",
                }
              : undefined
          }
        >
          <div
            className={`relative h-full w-full overflow-hidden ${
              !currentCard.isCover && !currentCard.isSandCard
                ? "rounded-[13px]"
                : ""
            }`}
          >
            {renderCardContent(currentCard.id)}
          </div>
        </div>
      </div>

      {/* Bottom cutting-mat silkscreen navigation bar + chapter ticks */}
      <div className="relative z-40 mt-3 flex w-[min(90vw,420px)] flex-col items-center gap-2.5">
        <div className="flex w-full items-center justify-between gap-3 rounded-full border border-[#EAF4EC]/22 bg-[#111C15]/40 px-2.5 py-1.5 text-[#F2F7F3]">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => goToCard(cardIdx - 1)}
            aria-label="上一页"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EAF4EC]/28 text-[#EAF4EC]/85 transition-all hover:border-[#F4FAF5]/70 hover:text-[#F4FAF5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-28"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="flex flex-col items-center text-center">
            <span className="text-[11.5px] font-medium tracking-[0.06em] text-[#F4FAF5]">
              {currentCard.title}
            </span>
            <span
              className="text-[9.5px] tracking-[0.14em] text-[#EAF4EC]/60 uppercase"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {String(cardIdx + 1).padStart(2, "0")} /{" "}
              {String(MOBILE_CARDS.length).padStart(2, "0")} · 滑动翻页
            </span>
          </div>

          <button
            type="button"
            disabled={!canNext}
            onClick={() => goToCard(cardIdx + 1)}
            aria-label="下一页"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EAF4EC]/28 text-[#EAF4EC]/85 transition-all hover:border-[#F4FAF5]/70 hover:text-[#F4FAF5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-28"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* 8 silkscreen chapter ticks */}
        <div className="flex items-center gap-1.5">
          {([0, 1, 2, 3, 4, 5, 6, 7] as const).map((chapter) => {
            const active = currentCard.chapter === chapter;
            return (
              <button
                key={chapter}
                type="button"
                aria-label={`跳至第 ${chapter} 章`}
                onClick={() => {
                  const target = MOBILE_CARDS.findIndex(
                    (c) => c.chapter === chapter,
                  );
                  if (target >= 0) goToCard(target);
                }}
                className={`h-[3px] cursor-pointer rounded-full transition-all ${
                  active
                    ? "w-6 bg-[#F4FAF5]"
                    : "w-2 bg-[#EAF4EC]/30 hover:bg-[#EAF4EC]/65"
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
