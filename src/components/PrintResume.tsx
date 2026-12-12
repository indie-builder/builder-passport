import type { ResumeData } from "../data/resume";

function formatPublicUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/**
 * Clean A4 Printable Online Resume rendered exclusively under @media print.
 * Consumes `ResumeData` directly with zero duplicated copy and zero PII.
 */
export function PrintResume({ data }: { data: ResumeData }) {
  const { identity, career, engineering, visas, signal, links } = data;

  return (
    <article
      className="hidden print:block mx-auto max-w-[780px] bg-white text-[#16191C]"
      aria-label="陈远可打印工程简历"
    >
      {/* Top Indigo Passport Accent Bar */}
      <div className="border-t-[3.5px] border-[#2C3A7A] pt-4 pb-3 border-b border-[#D7D4CC]">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1
                className="text-[26px] leading-tight font-bold tracking-tight text-[#121519]"
                style={{
                  fontFamily:
                    "'Newsreader', 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif",
                }}
              >
                {identity.nameZh}
              </h1>
              <span
                className="text-[14px] font-semibold tracking-[0.14em] text-[#2C3A7A] uppercase"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                {identity.nameEn}
              </span>
              <span
                className="text-[11px] text-[#5B6066]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                @{identity.handle}
              </span>
            </div>
            <p className="mt-1 text-[13px] font-medium text-[#2A2F35]">
              {identity.title}
            </p>
          </div>

          <div
            className="text-right text-[10.5px] leading-relaxed text-[#4E545B]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            <div className="font-semibold text-[#2C3A7A]">
              {identity.yearsCount}+ 年工程经验 · {identity.companiesCount} 段履历
            </div>
            <div>
              {identity.sinceYear} — {identity.currentYear} · BUILDER PASSPORT
            </div>
          </div>
        </div>

        {/* Public Links Strip */}
        <div
          className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#454B52]"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {links.rows.map((row) => (
            <span key={row.id}>
              <strong className="font-semibold text-[#1B1F24]">
                {row.title}:
              </strong>{" "}
              {formatPublicUrl(row.url)}
            </span>
          ))}
        </div>
      </div>

      {/* Positioning Bio & Engineering Beliefs */}
      <section className="mt-3.5 space-y-2 break-inside-avoid">
        <div className="space-y-1 text-[11.5px] leading-[1.62] text-[#262B30]">
          {identity.bioParagraphs.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {engineering.pillars.map((pillar, idx) => (
            <div
              key={pillar.title}
              className="rounded border border-[#DFDCD4] bg-[#FAF9F5] px-2.5 py-2"
            >
              <div
                className="text-[9.5px] font-semibold tracking-[0.08em] text-[#2C3A7A]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                0{idx + 1} · {pillar.title}
              </div>
              <p className="mt-0.5 text-[10.5px] leading-[1.45] text-[#43484E]">
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Work Experience */}
      <section className="mt-4">
        <h2
          className="border-b border-[#2C3A7A]/35 pb-1 text-[11px] font-bold tracking-[0.14em] text-[#2C3A7A] uppercase"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          工作经历 · CAREER ({identity.sinceYear}–{identity.currentYear})
        </h2>

        <div className="mt-2.5 space-y-3">
          {career.chapters.map((chapter) => (
            <div
              key={chapter.id}
              className="break-inside-avoid border-l-2 border-[#D4D0C6] pl-3"
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[13px] font-bold text-[#14171A]">
                    {chapter.company}
                  </h3>
                  <span className="text-[11.5px] font-semibold text-[#B84340]">
                    {chapter.role}
                  </span>
                </div>
                <span
                  className="shrink-0 text-[10px] text-[#5B6066]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {chapter.period} · {chapter.duration}
                </span>
              </div>

              <p className="mt-0.5 text-[11px] leading-[1.5] text-[#3F454C]">
                {chapter.focus}
              </p>

              <ul className="mt-1 space-y-0.5 text-[11px] leading-[1.52] text-[#23282D]">
                {chapter.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="mt-[6px] h-[3.5px] w-[3.5px] shrink-0 rounded-full bg-[#2C3A7A]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div
                className="mt-1 flex flex-wrap gap-1.5 text-[9.5px] text-[#525860]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {chapter.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-[#DDDAD2] bg-[#F7F6F1] px-1.5 py-[1px]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Selected Flagship Builds */}
      <section className="mt-4">
        <h2
          className="border-b border-[#2C3A7A]/35 pb-1 text-[11px] font-bold tracking-[0.14em] text-[#2C3A7A] uppercase"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          核心代表项目 · SELECTED BUILDS
        </h2>

        <div className="mt-2.5 grid grid-cols-1 gap-3">
          {visas.projects.map((project) => (
            <div
              key={project.id}
              className="break-inside-avoid rounded border border-[#DFDCD4] px-3 py-2.5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span
                    className="rounded bg-[#2C3A7A]/10 px-1.5 py-[1px] text-[9.5px] font-semibold text-[#2C3A7A]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {project.visaCode}
                  </span>
                  <h3 className="text-[12.5px] font-bold text-[#14171A]">
                    {project.name}
                  </h3>
                </div>
                <span
                  className="shrink-0 text-[10px] text-[#5B6066]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {project.org} · {project.period}
                </span>
              </div>

              <p className="mt-1 text-[11px] leading-[1.52] text-[#2B3036]">
                {project.summary}
              </p>

              <ul className="mt-1 space-y-0.5 text-[10.8px] leading-[1.5] text-[#23282D]">
                {project.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="mt-[5.5px] h-[3.5px] w-[3.5px] shrink-0 rounded-full bg-[#2C3A7A]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div
                className="mt-1.5 flex flex-wrap gap-1.5 text-[9.5px] text-[#525860]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-[#DDDAD2] bg-[#F7F6F1] px-1.5 py-[1px]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Signal & MRZ Passport Footer */}
      <footer className="mt-4 break-inside-avoid border-t border-[#D7D4CC] pt-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10.5px] text-[#353B41]">
          <div>
            <strong
              className="mr-2 text-[10px] tracking-[0.12em] text-[#2C3A7A] uppercase"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              持续输入与开源 · SIGNAL
            </strong>
            <span>
              {signal.totalCurations.toLocaleString()} 篇工程策展 ·{" "}
              {signal.designSaves.toLocaleString()} 条设计收藏 ·{" "}
              {signal.featuredNews.toLocaleString()} /{" "}
              {signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯 ·{" "}
              {signal.ossReposCount} 篇开源精读
            </span>
          </div>
          <span
            className="text-[9.5px] text-[#666C72]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            核心技术栈：{engineering.coreStack.join(" · ")}
          </span>
        </div>

        <div
          className="mt-2.5 rounded bg-[#F5F4EF] px-3 py-1.5 text-[9.5px] leading-[1.55] tracking-[0.12em] text-[#585E66]"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          <div>{identity.mrzLine1}</div>
          <div>{identity.mrzLine2}</div>
        </div>
      </footer>
    </article>
  );
}
