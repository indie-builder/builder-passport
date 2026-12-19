import type { ResumeData } from "../data/resume";

const formatUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function StackChips({ items }: { items: string[] }) {
  return (
    <div className="font-mono-mrz mt-1 flex flex-wrap gap-1.5 text-[9.5px] text-[#525860]">
      {items.map((tech) => (
        <span key={tech} className="rounded border border-[#DDDAD2] bg-[#F7F6F1] px-1.5 py-[1px]">{tech}</span>
      ))}
    </div>
  );
}

function BulletList({ items, cls }: { items: string[]; cls: string }) {
  return (
    <ul className={`mt-1 space-y-0.5 text-[#23282D] ${cls}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-1.5">
          <span className="mt-[6px] h-[3.5px] w-[3.5px] shrink-0 rounded-full bg-[#2C3A7A]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function PrintResume({ data }: { data: ResumeData }) {
  const { identity, career, engineering, visas, signal, links } = data;
  return (
    <article className="hidden print:block mx-auto max-w-[780px] bg-white text-[#16191C]" aria-label="陈远可打印工程简历">
      <div className="border-t-[3.5px] border-b border-t-[#2C3A7A] border-b-[#D7D4CC] pt-4 pb-3">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-editorial text-[26px] leading-tight font-bold tracking-tight text-[#121519]">{identity.nameZh}</h1>
              <span className="font-display text-[14px] font-semibold tracking-[0.14em] text-[#2C3A7A] uppercase">{identity.nameEn}</span>
              <span className="font-mono-mrz text-[11px] text-[#5B6066]">@{identity.handle}</span>
            </div>
            <p className="mt-1 text-[13px] font-medium text-[#2A2F35]">{identity.title}</p>
          </div>
          <div className="font-mono-mrz text-right text-[10.5px] leading-relaxed text-[#4E545B]">
            <div className="font-semibold text-[#2C3A7A]">{identity.yearsCount}+ 年工程经验 · {identity.companiesCount} 段履历</div>
            <div>{identity.sinceYear} — {identity.currentYear} · BUILDER PASSPORT</div>
          </div>
        </div>
        <div className="font-mono-mrz mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#454B52]">
          {links.rows.map((r) => (
            <span key={r.id}><strong className="font-semibold text-[#1B1F24]">{r.title}:</strong> {formatUrl(r.url)}</span>
          ))}
        </div>
      </div>

      <section className="mt-3.5 space-y-2 break-inside-avoid">
        <div className="space-y-1 text-[11.5px] leading-[1.62] text-[#262B30]">
          {identity.bioParagraphs.map((p) => <p key={p}>{p}</p>)}
        </div>
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {engineering.pillars.map((pillar, idx) => (
            <div key={pillar.title} className="rounded border border-[#DFDCD4] bg-[#FAF9F5] px-2.5 py-2">
              <div className="font-mono-mrz text-[9.5px] font-semibold tracking-[0.08em] text-[#2C3A7A]">0{idx + 1} · {pillar.title}</div>
              <p className="mt-0.5 text-[10.5px] leading-[1.45] text-[#43484E]">{pillar.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4">
        <h2 className="font-mono-mrz border-b border-[#2C3A7A]/35 pb-1 text-[11px] font-bold tracking-[0.14em] text-[#2C3A7A] uppercase">
          工作经历 · CAREER ({identity.sinceYear}–{identity.currentYear})
        </h2>
        <div className="mt-2.5 space-y-3">
          {career.chapters.map((ch) => (
            <div key={ch.id} className="break-inside-avoid border-l-2 border-[#D4D0C6] pl-3">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[13px] font-bold text-[#14171A]">{ch.company}</h3>
                  <span className="text-[11.5px] font-semibold text-[#B84340]">{ch.role}</span>
                </div>
                <span className="font-mono-mrz shrink-0 text-[10px] text-[#5B6066]">
                  {ch.period.includes(ch.duration) ? ch.period : `${ch.period} · ${ch.duration}`}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-[1.5] text-[#3F454C]">{ch.focus}</p>
              <BulletList items={ch.highlights} cls="text-[11px] leading-[1.52]" />
              <StackChips items={ch.stack} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4">
        <h2 className="font-mono-mrz border-b border-[#2C3A7A]/35 pb-1 text-[11px] font-bold tracking-[0.14em] text-[#2C3A7A] uppercase">
          核心代表项目 · SELECTED BUILDS
        </h2>
        <div className="mt-2.5 grid grid-cols-1 gap-3">
          {visas.projects.map((p) => (
            <div key={p.id} className="break-inside-avoid rounded border border-[#DFDCD4] px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-mrz rounded bg-[#2C3A7A]/10 px-1.5 py-[1px] text-[9.5px] font-semibold text-[#2C3A7A]">{p.visaCode}</span>
                  <h3 className="text-[12.5px] font-bold text-[#14171A]">{p.name}</h3>
                </div>
                <span className="font-mono-mrz shrink-0 text-[10px] text-[#5B6066]">{p.org} · {p.period}</span>
              </div>
              <p className="mt-1 text-[11px] leading-[1.52] text-[#2B3036]">{p.summary}</p>
              <BulletList items={p.highlights} cls="text-[10.8px] leading-[1.5]" />
              <StackChips items={p.stack} />
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-4 break-inside-avoid border-t border-[#D7D4CC] pt-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10.5px] text-[#353B41]">
          <div>
            <strong className="font-mono-mrz mr-2 text-[10px] tracking-[0.12em] text-[#2C3A7A] uppercase">持续输入与开源 · SIGNAL</strong>
            <span>
              {signal.totalCurations.toLocaleString()} 篇工程策展 · {signal.designSaves.toLocaleString()} 条设计收藏 ·{" "}
              {signal.featuredNews.toLocaleString()} / {signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯 · {signal.ossReposCount} 篇开源精读
            </span>
          </div>
          <span className="font-mono-mrz text-[9.5px] text-[#666C72]">核心技术栈：{engineering.coreStack.join(" · ")}</span>
        </div>
        <div className="font-mono-mrz mt-2.5 rounded bg-[#F5F4EF] px-3 py-1.5 text-[9.5px] leading-[1.55] tracking-[0.12em] text-[#585E66]">
          <div>{identity.mrzLine1}</div>
          <div>{identity.mrzLine2}</div>
        </div>
      </footer>
    </article>
  );
}
