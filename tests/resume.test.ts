import { describe, expect, test } from "bun:test";
import { resumeData } from "../src/data/resume";

describe("resumeData structural invariants", () => {
  test("identity metadata is complete and matches public timeline", () => {
    expect(resumeData.identity.nameZh).toBe("陈远");
    expect(resumeData.identity.nameEn).toBe("CHEN YUAN");
    expect(resumeData.identity.handle).toBe("indie-builder");
    expect(resumeData.identity.yearsCount).toBe(12);
    expect(resumeData.identity.companiesCount).toBe(4);
    expect(resumeData.identity.bioParagraphs.length).toBeGreaterThanOrEqual(1);
    expect(resumeData.identity.mrzLine1.length).toBeGreaterThan(20);
    expect(resumeData.identity.mrzLine2.length).toBeGreaterThan(20);
  });

  test("contains exactly 12 year stamps across valid era tones", () => {
    const validTones = new Set(["navy", "coral", "gold", "mint"]);
    expect(resumeData.yearStamps).toHaveLength(12);
    for (const stamp of resumeData.yearStamps) {
      expect(validTones.has(stamp.tone)).toBe(true);
      expect(stamp.year.length).toBeGreaterThan(0);
      expect(stamp.label.length).toBeGreaterThan(0);
      expect(stamp.detail.length).toBeGreaterThan(0);
    }
  });

  test("contains 4 career chapters matching the 12-year public arc", () => {
    expect(resumeData.career.totalYears).toBe(12);
    expect(resumeData.career.totalCompanies).toBe(4);
    expect(resumeData.career.chapters).toHaveLength(4);
    expect(resumeData.career.chapters.map((c) => c.company)).toEqual([
      "PLUS数字科技",
      "红星美凯龙",
      "喜马拉雅",
      "PayerMax",
    ]);
    for (const chapter of resumeData.career.chapters) {
      expect(chapter.highlights.length).toBeGreaterThanOrEqual(2);
      expect(chapter.stack.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("contains 4 flagship project visas with unique IDs and visa codes", () => {
    const validTones = new Set(["mint", "rose", "lavender", "yellow"]);
    expect(resumeData.visas.projects).toHaveLength(4);
    const ids = new Set(resumeData.visas.projects.map((p) => p.id));
    const codes = new Set(resumeData.visas.projects.map((p) => p.visaCode));
    expect(ids.size).toBe(4);
    expect(codes.size).toBe(4);
    for (const project of resumeData.visas.projects) {
      expect(validTones.has(project.visaTone)).toBe(true);
      expect(project.highlights.length).toBeGreaterThanOrEqual(2);
      expect(project.stack.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("preserves real public curation metrics and domain distributions", () => {
    expect(resumeData.signal.totalCurations).toBe(2551);
    expect(resumeData.signal.featuredNews).toBe(301);
    expect(resumeData.signal.totalNewsScanned).toBe(11666);
    expect(resumeData.signal.newsSources).toBe(405);
    expect(resumeData.signal.designSaves).toBe(499);
    expect(resumeData.signal.ossReposCount).toBe(10);
    expect(resumeData.signal.bars).toHaveLength(7);

    const shareSum = resumeData.signal.topicSlices.reduce(
      (sum, slice) => sum + slice.share,
      0,
    );
    expect(shareSum).toBeCloseTo(1, 2);
  });

  test("public links use https and quick Q&As are populated", () => {
    expect(resumeData.links.rows.length).toBeGreaterThanOrEqual(3);
    for (const row of resumeData.links.rows) {
      expect(row.url.startsWith("https://")).toBe(true);
    }
    expect(resumeData.contact.ctaUrl.startsWith("https://")).toBe(true);
    expect(resumeData.contact.quickQAs.length).toBeGreaterThanOrEqual(3);
  });
});

describe("resumeData privacy & zero-PII guard", () => {
  const serialized = JSON.stringify(resumeData);

  test("contains no phone numbers", () => {
    expect(serialized).not.toMatch(/\b1[3-9]\d{9}\b/);
    expect(serialized).not.toMatch(/\+86[\s-]?\d{11}/);
  });

  test("contains no email addresses", () => {
    expect(serialized).not.toMatch(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    );
  });

  test("contains no secrets, tokens, or credential patterns", () => {
    expect(serialized).not.toMatch(
      /\b(sk-[A-Za-z0-9]{12,}|ghp_[A-Za-z0-9]{12,}|gho_[A-Za-z0-9]{12,}|AKIA[0-9A-Z]{16})\b/,
    );
    expect(serialized).not.toMatch(
      /(private_key|secret_key|api_secret|password\s*[:=])/i,
    );
  });
});
