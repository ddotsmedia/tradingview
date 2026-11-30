import { describe, expect, it } from "vitest";
import { certCode, certificateEligible, grade, inReminderWindow, moduleComplete, videoEmbedUrl } from "@/lib/learn";

describe("learning rules", () => {
  it("grades and applies the 70% pass mark", () => {
    expect(grade([0, 1, 2], [0, 1, 2])).toEqual({ scorePct: 100, passed: true });
    expect(grade([0, 1, 0], [0, 1, 2])).toEqual({ scorePct: 67, passed: false });
    expect(grade([0, null, 2, 3], [0, 1, 2, 3])).toEqual({ scorePct: 75, passed: true });
  });
  it("module completes only when lessons are done and the quiz is passed", () => {
    expect(moduleComplete({ lessons: 3, done: 3, hasQuiz: true, quizPassed: false })).toBe(false);
    expect(moduleComplete({ lessons: 3, done: 3, hasQuiz: true, quizPassed: true })).toBe(true);
    expect(moduleComplete({ lessons: 3, done: 2, hasQuiz: false, quizPassed: false })).toBe(false);
    expect(moduleComplete({ lessons: 0, done: 0, hasQuiz: false, quizPassed: false })).toBe(false);
  });
  it("certificate needs all 11 modules", () => {
    expect(certificateEligible(10)).toBe(false);
    expect(certificateEligible(11)).toBe(true);
  });
  it("certificate codes are stable and 10 hex chars", () => {
    expect(certCode("u1")).toBe(certCode("u1"));
    expect(certCode("u1")).toMatch(/^[0-9A-F]{10}$/);
    expect(certCode("u1")).not.toBe(certCode("u2"));
  });
  it("reminder window is 25–35 minutes ahead", () => {
    const now = new Date("2027-01-04T14:00:00Z");
    expect(inReminderWindow(new Date("2027-01-04T14:30:00Z"), now)).toBe(true);
    expect(inReminderWindow(new Date("2027-01-04T14:40:00Z"), now)).toBe(false);
    expect(inReminderWindow(new Date("2027-01-04T14:20:00Z"), now)).toBe(false);
  });
  it("builds YouTube and Bunny embed URLs", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbedUrl(null)).toBeNull();
    process.env.BUNNY_LIBRARY_ID = "123";
    process.env.BUNNY_TOKEN_KEY = "k";
    expect(videoEmbedUrl("abc", 0)).toMatch(/^https:\/\/iframe\.mediadelivery\.net\/embed\/123\/abc\?token=[0-9a-f]{64}&expires=10800$/);
    delete process.env.BUNNY_LIBRARY_ID;
    delete process.env.BUNNY_TOKEN_KEY;
  });
});
