/** Separate hard ceilings for compressed-stream decoded input and expanded pose output. */
export const MAX_INDEXED_POSE_BYTES = 64 * 1024 * 1024;
const MAX_SAMPLE_COUNT = 65536;

/** Typed, already-admitted source arrays in frame-major, point/vertex-major XYZ order. */
export interface IndexedPoseClipInput {
  readonly frameCount: number;
  readonly pointCount: number;
  /** One position per welded motion point per frame. */
  readonly positions: Float32Array;
  /** One point index for every mesh vertex, shared by all frames. */
  readonly binding: Uint16Array;
  /** Signed, per-vertex normal components per frame; not normalized by this helper. */
  readonly normals: Int8Array;
}

/** Consumer-owned Float32 arrays, independent of every other pose and of the sources. */
export interface IndexedPoseFrame {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
}

/**
 * Expand a bounded indexed discrete pose clip without changing corner order, lighting
 * seams or numeric values. Host retains acquisition, integrity, materials, geometry,
 * animation timing, collision, and render authority. No interpolation or skin evaluation.
 */
export function expandIndexedPoseClip(
  source: IndexedPoseClipInput,
  maxDecodedBytes = MAX_INDEXED_POSE_BYTES,
): readonly IndexedPoseFrame[] {
  if (!source || typeof source !== "object" || !Number.isSafeInteger(maxDecodedBytes) ||
    maxDecodedBytes < 1 || maxDecodedBytes > MAX_INDEXED_POSE_BYTES) {
    throw new RangeError("Invalid indexed pose clip or output budget");
  }
  const { frameCount, pointCount, positions, binding, normals } = source;
  if (!Number.isInteger(frameCount) || frameCount < 1 || frameCount > MAX_SAMPLE_COUNT ||
    !Number.isInteger(pointCount) || pointCount < 1 || pointCount > MAX_SAMPLE_COUNT ||
    !(positions instanceof Float32Array) || !(binding instanceof Uint16Array) ||
    !(normals instanceof Int8Array) || !(positions.buffer instanceof ArrayBuffer) ||
    !(binding.buffer instanceof ArrayBuffer) || !(normals.buffer instanceof ArrayBuffer) ||
    binding.length === 0) {
    throw new RangeError("Invalid indexed pose stream or dimensions");
  }
  const frameComponents = binding.length * 3;
  const outputComponents = frameCount * frameComponents;
  const outputBytes = outputComponents * 2 * Float32Array.BYTES_PER_ELEMENT;
  const inputBytes = positions.byteLength + binding.byteLength + normals.byteLength;
  if (!Number.isSafeInteger(outputBytes) || outputBytes > maxDecodedBytes ||
    inputBytes > MAX_INDEXED_POSE_BYTES ||
    positions.length !== frameCount * pointCount * 3 || normals.length !== outputComponents) {
    throw new RangeError("Indexed pose shape mismatch or budget exceeded");
  }
  if (binding.some((index) => index >= pointCount) || positions.some((value) => !Number.isFinite(value))) {
    throw new RangeError("Invalid indexed pose binding or motion value");
  }

  const frames: IndexedPoseFrame[] = [];
  for (let frame = 0; frame < frameCount; frame++) {
    const framePositions = new Float32Array(frameComponents);
    const firstPointComponent = frame * pointCount * 3;
    for (let vertex = 0; vertex < binding.length; vertex++) {
      const i = firstPointComponent + binding[vertex]! * 3;
      const j = vertex * 3;
      framePositions[j] = positions[i]!;
      framePositions[j + 1] = positions[i + 1]!;
      framePositions[j + 2] = positions[i + 2]!;
    }
    const start = frame * frameComponents;
    frames.push(Object.freeze({
      positions: framePositions,
      normals: Float32Array.from(normals.subarray(start, start + frameComponents)),
    }));
  }
  return Object.freeze(frames);
}
