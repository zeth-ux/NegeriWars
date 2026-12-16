import { describe, expect, it } from "vitest";
import { toBoard } from "./board";
import { newsFor, pushNews, type News } from "./ticker";

const b = (...kv: (string | number)[]) => toBoard(kv.map(String));

describe("ticker news", () => {
  it("says nothing on the first board", () => {
    expect(newsFor([], null, b("PHG", 10), "KDH", 0)).toEqual([]);
    expect(newsFor([], b(), b("PHG", 10, "SBH", 5), "KDH", 0)).toEqual([]);
  });

  it("reports a new leader first", () => {
    const n = newsFor([], b("PHG", 100, "SBH", 90), b("PHG", 110, "SBH", 130), "KDH", 1);
    expect(n[0].text).toBe("👑 Sabah rampas #1!");
  });

  it("reports overtakes between other states, not mine", () => {
    const prev = b("PHG", 500, "SGR", 300, "JHR", 290, "KDH", 200);
    expect(newsFor([], prev, b("PHG", 510, "SGR", 310, "JHR", 330, "KDH", 205), "KDH", 1).map((x) => x.text)).toContain(
      "Johor potong Selangor!",
    );
    // Kedah passing Johor is the Potong! popup's job
    expect(newsFor([], prev, b("PHG", 510, "SGR", 310, "JHR", 290, "KDH", 295), "KDH", 1).some((x) => x.key.startsWith("pass"))).toBe(false);
  });

  it("reports milestones", () => {
    expect(newsFor([], b("KTN", 9_950, "PHG", 1), b("KTN", 10_020, "PHG", 1), "KDH", 1)[0].text).toBe("🎉 Kelantan tembus 10,000!");
  });

  it("reports the fastest state per minute", () => {
    const hist = [{ t: 0, board: b("JHR", 1000, "PHG", 5000) }];
    const n = newsFor(hist, b("JHR", 1900, "PHG", 5040), b("JHR", 2000, "PHG", 5050), "KDH", 60_000);
    expect(n.find((x) => x.key === "surge:JHR")?.text).toBe("🔥 Johor +1,000 seminit!");
    // too slow to be news
    expect(newsFor(hist, b("JHR", 1010), b("JHR", 1020), "KDH", 60_000)).toEqual([]);
  });

  it("queues without repeats and drops stale news", () => {
    const n = (key: string, t: number): News => ({ key, text: key, t, prio: 1 });
    let q = pushNews([], [n("a", 0), n("b", 0)], 0);
    q = pushNews(q, [n("a", 10_000), n("c", 10_000)], 10_000);
    expect(q.map((x) => x.key)).toEqual(["c", "a", "b"]);
    expect(pushNews(q, [], 200_000)).toEqual([]);
  });
});
