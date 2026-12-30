import { expect, test } from "vitest";
import { resolveDiscreteSample as sample } from "../src/index.js";

test("selects half-open samples and wraps without reading a clock", () => {
  for (const loop of [0, 1, 27]) {
    for (let i = 0; i < 8; i++) {
      for (const offset of [0, 0.5, 0.999]) {
        expect(sample(2 * loop + (i + offset) / 4, 2, 8)).toBe(i);
      }
    }
  }
  expect(sample(2, 2, 8, "hold")).toBe(7);
  expect(sample(12, 2, 8, "hold")).toBe(7);
  expect(sample(0.5, 2, 8, "hold")).toBe(2);
  expect(sample(Number.MAX_VALUE, 1, 1)).toBe(0);
  expect(sample(Number.MAX_VALUE / 2, Number.MAX_VALUE, 8)).toBe(4);
  expect(Object.is(sample(-0, 1, 1), 0)).toBe(true);
});
test("rejects invalid clock, duration, mode and unbounded counts", () => {
  for (const n of [-1, NaN, Infinity]) expect(() => sample(n, 1, 1)).toThrow();
  for (const n of [0, -1, NaN, Infinity])
    expect(() => sample(1, n, 1)).toThrow();
  for (const n of [0, -1, 1.5, Infinity, 65537])
    expect(() => sample(1, 1, n)).toThrow();
  expect(() => sample(0, 1, 1, "bad" as "loop")).toThrow();
});
