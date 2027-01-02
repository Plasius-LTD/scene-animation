# @plasius/scene-animation

[![npm version](https://img.shields.io/npm/v/@plasius/scene-animation.svg)](https://www.npmjs.com/package/@plasius/scene-animation)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/scene-animation/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/scene-animation/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/codecov/c/github/Plasius-LTD/scene-animation)](https://codecov.io/gh/Plasius-LTD/scene-animation)
[![License](https://img.shields.io/github/license/Plasius-LTD/scene-animation)](./LICENSE)
[![Code of Conduct](https://img.shields.io/badge/code%20of%20conduct-yes-blue.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security%20policy-yes-orange.svg)](./SECURITY.md)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Reusable contracts for scene animation clip manifests, palette structure, and playback states.
It also exposes the v1 farm-adventure playback manifest used by GPU demos.

## Installation

```bash
npm install @plasius/scene-animation
```

## Rollout ownership

This package follows site-side rollout control:

- `scene.animation.palette-loader.enabled`
- `gpu-demo.animation-adventure.enabled`
- `gpu-demo.animation-adventure.professional.enabled`

The site evaluates `scene.animation.management-v1.enabled` for animation
management adoption. Validation always applies. When the control is disabled
or unavailable, retain the existing host fallback. For rollback, disable
adoption and restore the prior validated consumer version.

## Clip frame times

In the next pre-1.0 minor release, scene clip frame times must fall within
`0 <= timeMs <= durationMs`, including for looping clips. Use a finite,
positive duration and non-decreasing frame times. Repeated timestamps and
fractional milliseconds are valid.

For a 1000 ms clip, a final frame at 1000 ms passes. A frame at 1000.25 ms
returns `invalid-value` at that frame's `timeMs` path. Before upgrading,
correct outlying timestamps or extend the clip duration to match the intended
timeline. See [ADR 0005](./docs/adrs/adr-0005-clip-frame-times.md).

## Package exports

- palette manifest validation and construction
- clip resolution and playlist resolution helpers
- playback state validation/factories
- adventure playback contracts for scripted beats, root/path motion policy,
  bezier-lag camera follow rigs, and deterministic prop layouts
- professional adventure contracts for WebGPU PBR rendering, root-motion-only
  travel, cinematic follow cameras, textured environment assets, movement
  profiles, movement requirements, and quality gates that reject proxy renderers

## Development

```bash
npm ci
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run pack:check
```

<!-- BEGIN PLASIUS RELEASE INTEGRITY -->
## Release integrity

CI keeps the administrative contributor registry outside Git and npm package
artifacts using exact, case-normalised path checks. CI accepts trusted repository
pushes only and explicitly selects `Public CI - Quarantined` with
`[self-hosted, Linux, X64]`. PR/manual/caller-selected runners and hosted fallback
are not accepted. Checkout credentials are not persisted, npm installs are strict,
package-manager cache finalization is disabled, and both jobs have timeouts.
Pre-merge CI requires a reviewed branch locked against all updates, including
administrators and fork synchronization, before temporary exact-ref/SHA admission.
Remove that admission before any branch change and after qualification; preserve
other group entries and repository access. See [ADR-0004](./docs/adrs/adr-0004-trusted-self-hosted-ci.md).
Publication uses the GitHub-hosted `production` job with Node 24 and a pinned
npm 11.6.2 client. It is token-free and proceeds only while the prepared SHA
is the exact `main` head after successful push-triggered CI. Do not dispatch CD
until the npm trusted-publisher binding is verified. The inherited stored flag
`platform.public-artifact-integrity.enabled` governs restoration and cannot bypass
artifact or release gates. Missing/disabled flag state retains containment.
Rollback disables the affected workflow/channel and retains a known clean release;
it never restores hosted CI, private records, token publication or a removed version.
<!-- END PLASIUS RELEASE INTEGRITY -->

### Uniform pose clips

Use `resolveDiscreteSample(elapsed, duration, count, mode)` from the package root for uniformly timed, discrete poses. Supply finite nonnegative elapsed time and a finite positive duration in the same units, and 1–65,536 samples. Each interval includes its start and excludes its end. The default `"loop"` wraps at the end. `"hold"` retains the last pose after completion. Invalid inputs throw RangeError.

For example, `resolveDiscreteSample(1.25, 2, 8)` selects index 5. The host selects the action, owns its clock and maps that index to authored pose and socket data. Use a single sample for a static hold. This API does not evaluate a skeleton or nonuniform keyframes.


### Indexed native pose clips

`expandIndexedPoseClip(source, maxDecodedBytes?)` prepares already admitted,
frame-major indexed pose data without evaluating skeletal animation. Supply
`frameCount` and `pointCount` (each 1–65,536), a packed `Float32Array` of
XYZ point positions, a `Uint16Array` mapping each mesh vertex to its welded
point, and a packed `Int8Array` of signed normal XYZ components per vertex
per frame. The helper copies raw normal components without normalizing them,
so different per-corner normals remain independent even when corners share a
motion point. Returned Float32 arrays are consumer-owned, independent across
frames and from sources. Select one with `resolveDiscreteSample` and submit it
through the existing prepared native geometry API with authored indices,
materials and transforms.

```ts
const poses = expandIndexedPoseClip({ frameCount, pointCount, positions, binding, normals });
const pose = poses[resolveDiscreteSample(elapsed, duration, poses.length, "hold")];
```

Invalid dimensions, non-finite motion, out-of-range bindings, malformed stream
shapes, or SharedArrayBuffer-backed streams fail before output allocation. Both
source bytes and expanded output bytes have independent 64 MiB hard ceilings;
the caller may tighten `maxDecodedBytes` for output. Output byte count is
`frameCount * binding.length * 3 * 2 * 4`. No source fetching, compression,
provenance checks, skin interpolation, collision or GPU allocation is performed.
Host admission and asset integrity remain the existing consumer's responsibility.
See [ADR 0007](docs/adrs/adr-0007-indexed-native-pose-clips.md).