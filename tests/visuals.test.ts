import { describe, expect, test } from "bun:test";
import { resumeData } from "../src/data/resume";
import {
  allocateDialSegments,
  buildScallopedSealPath,
  clamp,
  findProjectIdForTag,
  lerp,
  PORTRAIT_STYLES,
  resolvePortraitStyle,
} from "../src/lib/visuals";

describe("visual helper utilities", () => {
  test("clamp and lerp handle bounds and interpolation", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(4, 0, 10)).toBe(4);
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
  });

  test("allocateDialSegments fills exact segment count and keeps every slice represented", () => {
    const owners = allocateDialSegments(resumeData.signal.topicSlices, 24);
    expect(owners).toHaveLength(24);
    for (let i = 0; i < resumeData.signal.topicSlices.length; i++) {
      expect(owners.filter((idx) => idx === i).length).toBeGreaterThanOrEqual(1);
    }
    const primaryCount = owners.filter((idx) => idx === 0).length;
    const lastCount = owners.filter((idx) => idx === resumeData.signal.topicSlices.length - 1).length;
    expect(primaryCount).toBeGreaterThan(lastCount);
    expect(allocateDialSegments([], 24)).toEqual([]);
  });

  test("findProjectIdForTag matches known stack tags and falls back to first project", () => {
    expect(findProjectIdForTag(resumeData, "OpenSpec")).toBe("seas");
    expect(findProjectIdForTag(resumeData, "Agno / RAG")).toBe("enterprise-assistant");
    expect(findProjectIdForTag(resumeData, "NonExistentTechXYZ")).toBe(resumeData.visas.projects[0].id);
  });

  test("buildScallopedSealPath emits a closed path with expected vertex count", () => {
    const path = buildScallopedSealPath(64, 64, 12, 50, 44);
    expect(path.startsWith("M ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);
    expect(path.split(" L ")).toHaveLength(24);
  });

  test("PORTRAIT_STYLES defines 8 valid full-portrait pixel styles inside safe viewport bounds", () => {
    expect(PORTRAIT_STYLES).toHaveLength(8);
    expect(new Set(PORTRAIT_STYLES.map((s) => s.id)).size).toBe(8);
    expect(new Set(PORTRAIT_STYLES.map((s) => s.label)).size).toBe(8);

    PORTRAIT_STYLES.forEach((style, idx) => {
      expect(style.id.length).toBeGreaterThan(0);
      expect(style.label.length).toBeGreaterThan(0);

      const grids = [style.head, style.body, ...(style.extra?.map((e) => e.grid) ?? [])];
      for (const grid of grids) {
        expect(grid.length).toBeGreaterThan(0);
        const width = grid[0].length;
        expect(width).toBeGreaterThan(0);
        for (const row of grid) {
          expect(row).toHaveLength(width);
          expect(row).toMatch(/^[.123]+$/);
        }
      }

      const resolved = resolvePortraitStyle(idx);
      expect(resolved.index).toBe(idx);
      expect(resolved.total).toBe(8);
      expect(resolved.style).toBe(style);
      expect(resolved.pixels.some((p) => p.y < 80)).toBe(true);
      expect(resolved.pixels.some((p) => p.y > 95)).toBe(true);

      for (const p of resolved.pixels) {
        expect(p.x).toBeGreaterThanOrEqual(10);
        expect(p.x + p.size).toBeLessThanOrEqual(110);
        expect(p.y).toBeGreaterThanOrEqual(10);
        expect(p.y + p.size).toBeLessThanOrEqual(133);
      }
    });
  });

  test("resolvePortraitStyle wraps negative and overflowing indices cleanly", () => {
    expect(resolvePortraitStyle(-1).index).toBe(7);
    expect(resolvePortraitStyle(0).index).toBe(0);
    expect(resolvePortraitStyle(8).index).toBe(0);
    expect(resolvePortraitStyle(11).index).toBe(3);
  });
});
