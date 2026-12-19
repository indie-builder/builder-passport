import { describe, expect, test } from "bun:test";
import { resumeData } from "../src/data/resume";
import {
  allocateDialSegments,
  buildScallopedSealPath,
  clamp,
  findProjectIdForTag,
  lerp,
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
});
