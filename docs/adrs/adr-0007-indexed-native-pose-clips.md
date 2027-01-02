# ADR 0007 — Indexed native pose clips

Proposed under #60, site Story #2661 / Feature #2637 / Epic #2636 and
MCC-Hearthward-Reach#13. Complement the released uniform sample selection
in ADR 0006.

## Context

The private native creature playback currently expands a welded motion point
stream, vertex mapping, and distinct signed per-vertex normal samples inside the
application before native batch preparation. This is generic discrete animation
work, not a creature, renderer, or authoring feature.

## Decision

Expose `expandIndexedPoseClip` through the package root. Validate finite Float32
point XYZ, positive bounded frame/point counts, Uint16 vertex-to-point bindings,
Int8 per-frame normal XYZ, and exact stream dimensions. Preflight output size and
independently cap input reads to 64 MiB; output ceiling is 64 MiB, caller may
lower it. Reject shared backing storage to avoid concurrent mutation. Do not
normalize signed normal components, alter winding, collapse seams, interpolate
or invent skeletal animation. A returned frame owns its independent Float32
position and normal arrays, preserving vertex order; host chooses timing via the
existing sample resolver. The renderer still owns materials, indices, transform,
geometry preparation, culling, picking and submission; the asset host owns
provenance, decode integrity and permission. No new runtime dependency.

## Qualification and rollback

Use synthetic fixtures for negative controls and verify byte/float parity on the
same approved native pose files in the existing private application separately.
Do not publish private fixture data in this package or infer rendered quality or
a complete animation catalogue from sample parity. No new flag or grant; the
host retains `hearthward.family-playtest.enabled` and capability decisions. Roll
back by retaining the prior compatible consumer pin; no persistence migration.
