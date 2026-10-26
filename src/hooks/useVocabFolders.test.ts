import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({}) }));
import { chunkUniqueIds } from "./useVocabFolders";

describe("chunkUniqueIds", () => {
  it("splits 500 words into 25 folders of 20", () => {
    const ids = Array.from({ length: 500 }, (_, i) => `w${i}`);
    const chunks = chunkUniqueIds(ids);
    expect(chunks).toHaveLength(25);
    expect(chunks.every((c) => c.length === 20)).toBe(true);
  });
  it("never repeats a word across folders", () => {
    const ids = [...Array.from({ length: 120 }, (_, i) => `w${i}`), "w1", "w2"];
    const flat = chunkUniqueIds(ids).flat();
    expect(new Set(flat).size).toBe(flat.length);
    expect(flat).toHaveLength(120);
  });
});
