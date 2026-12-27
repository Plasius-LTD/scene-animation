# ADR 0005 · Scene clip frame times

## Context

Version 0.1.17 accepts frames after the declared end of a scene clip. Consumers
cannot tell whether to extend the clip, drop the frame or wrap the timestamp.

## Decision

Task #54 defines an inclusive interval from zero through the declared duration
for both looping and non-looping clips. Validate the upper bound during the
existing frame traversal when the duration and time are individually valid.
Report each offending time at its original path. Keep timestamps unchanged.

## Compatibility

This narrows validation in a pre-1.0 minor release. Hosts should revalidate
their assets before adoption under Feature 1208's existing
`scene.animation.management-v1.enabled` control. Keep valid resolution,
playback policy, public types and entitlement decisions unchanged.
