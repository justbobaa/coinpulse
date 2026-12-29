import { describe, expect, it } from "vitest";
import { downsample } from "../api/coingecko";
import { formatAgo, formatPercent, formatPrice } from "./format";

describe("format", () => {
  it("formats USD and NGN", () => {
    expect(formatPrice(67123.456, "usd")).toBe("$67,123.46");
    expect(formatPrice(0.000123, "usd")).toBe("$0.000123");
    expect(formatPrice(100_000_000, "ngn")).toContain("100,000,000");
    expect(formatPrice(null, "usd")).toBe("–");
  });
  it("signs percentages", () => {
    expect(formatPercent(2.345)).toBe("+2.35%");
    expect(formatPercent(-1)).toBe("-1.00%");
    expect(formatPercent(undefined)).toBe("–");
  });
  it("describes age", () => {
    expect(formatAgo(1000, 1000)).toBe("just now");
    expect(formatAgo(0, 30_000)).toBe("30s ago");
    expect(formatAgo(0, 180_000)).toBe("3m ago");
  });
  it("downsamples but keeps the last point", () => {
    const arr = Array.from({ length: 1000 }, (_, i) => i);
    const out = downsample(arr, 100);
    expect(out.length).toBe(101);
    expect(out[out.length - 1]).toBe(999);
    expect(downsample([1, 2, 3], 10)).toEqual([1, 2, 3]);
  });
});
