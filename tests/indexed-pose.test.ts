import { describe, expect, it } from "vitest";
import { expandIndexedPoseClip as expand, MAX_INDEXED_POSE_BYTES, resolveDiscreteSample, type IndexedPoseClipInput } from "../src/index.js";

const fixture = (): IndexedPoseClipInput => ({
  frameCount: 2,
  pointCount: 2,
  positions: new Float32Array([1, 2, 3, 4, 5, 6, -7, 8.5, 9, 10, 11, 12]),
  binding: new Uint16Array([1, 0, 1]),
  normals: new Int8Array([
    127, 0, -2, 0, 127, 0, 1, -127, 0,
    0, 0, 127, -128, 0, 0, 42, 42, 42,
  ]),
});

describe("native indexed pose clips", () => {
  it("preserves discrete point motion, corner order and independent shading seams", () => {
    const source = fixture();
    const frames = expand(source);
    expect(frames).toHaveLength(2);
    expect(Array.from(frames[0]!.positions)).toEqual([4, 5, 6, 1, 2, 3, 4, 5, 6]);
    expect(Array.from(frames[1]!.positions)).toEqual([10, 11, 12, -7, 8.5, 9, 10, 11, 12]);
    expect(Array.from(frames[0]!.normals)).toEqual([127, 0, -2, 0, 127, 0, 1, -127, 0]);
    expect(Array.from(frames[1]!.normals)).toEqual([0, 0, 127, -128, 0, 0, 42, 42, 42]);
    expect(frames[resolveDiscreteSample(2, 2, frames.length, "hold")]).toBe(frames[1]);
    expect(frames[resolveDiscreteSample(2, 2, frames.length, "loop")]).toBe(frames[0]);
  });

  it("makes detached consumer-owned arrays without mutating inputs or the other poses", () => {
    const source = fixture();
    const before = fixture();
    const frames = expand(source);
    expect(source).toEqual(before);
    source.positions.fill(0); source.binding.fill(0); source.normals.fill(0);
    expect(frames[0]!.positions[0]).toBe(4);
    expect(frames[1]!.positions[0]).toBe(10);
    expect(frames[1]!.normals[2]).toBe(127);
    frames[0]!.positions.fill(99); frames[0]!.normals.fill(99);
    expect(frames[1]!.positions[0]).toBe(10);
    expect(frames[1]!.normals[2]).toBe(127);
    expect(source.positions[0]).toBe(0);
  });

  it("supports one static pose and an exact decoded output bound", () => {
    const source = { frameCount: 1, pointCount: 1, positions: new Float32Array([0, -0, 1]), binding: new Uint16Array([0]), normals: new Int8Array([0, 0, 127]) };
    const frames = expand(source, 24);
    expect(frames).toHaveLength(1);
    expect(frames[0]!.positions[1]).toBe(-0);
    expect(() => expand(source, 23)).toThrow(RangeError);
  });

  it("rejects invalid dimensions, stream shapes, nonfinite points, out-of-range bindings and budgets", () => {
    const source = fixture();
    for (const n of [0, -1, 1.5, 65537, NaN, Infinity]) {
      expect(() => expand({ ...source, frameCount: n })).toThrow(RangeError);
      expect(() => expand({ ...source, pointCount: n })).toThrow(RangeError);
    }
    for (const n of [0, -1, 1.5, Infinity, NaN, MAX_INDEXED_POSE_BYTES + 1]) expect(() => expand(source, n)).toThrow(RangeError);
    for (const n of [NaN, Infinity, -Infinity]) {
      const invalid = fixture(); invalid.positions[11] = n;
      expect(() => expand(invalid)).toThrow(RangeError);
    }
    for (const invalid of [
      { ...source, positions: source.positions.subarray(1) },
      { ...source, normals: source.normals.subarray(1) },
      { ...source, binding: new Uint16Array() },
      { ...source, binding: new Uint16Array([1, 2, 0]) },
    ]) expect(() => expand(invalid)).toThrow(RangeError);
    expect(() => expand({ ...source, positions: new Float64Array(12) } as unknown as IndexedPoseClipInput)).toThrow(RangeError);
    expect(() => expand({ ...source, binding: new Uint32Array(3) } as unknown as IndexedPoseClipInput)).toThrow(RangeError);
    expect(() => expand({ ...source, normals: new Uint8Array(18) } as unknown as IndexedPoseClipInput)).toThrow(RangeError);
    expect(() => expand({ ...source, positions: new Float32Array(new SharedArrayBuffer(48)) })).toThrow(RangeError);
    expect(() => expand({ ...source, binding: new Uint16Array(new SharedArrayBuffer(6)) })).toThrow(RangeError);
    expect(() => expand({ ...source, normals: new Int8Array(new SharedArrayBuffer(18)) })).toThrow(RangeError);
    expect(() => expand(null as unknown as IndexedPoseClipInput)).toThrow(RangeError);
    expect(() => expand(source, 143)).toThrow(RangeError);
    expect(expand(source, 144)).toHaveLength(2);
  });
});
