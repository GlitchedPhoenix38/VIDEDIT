# VIDEDIT — Agent Guide

## Product boundary

VIDEDIT is premium, local-first creative software for non-linear video editing. User media must stay on the user’s computer unless a future, explicitly approved feature says otherwise. Do not add accounts, cloud uploads, analytics that inspect media, remote rendering, or generic marketing-site UI.

The current delivery stage is architecture and foundation planning. Do not implement editing features, FFmpeg integrations, mock processing pipelines, or speculative UI without an explicit user instruction for the next stage.

## Core architecture

- Use TypeScript with strict compiler settings; avoid `any` and unchecked casts.
- Keep UI, editor domain, application orchestration, persistence, and media execution separate.
- Organize source by feature and layer. A future baseline is:

  ```text
  src/
    app/              # composition root, routing, providers
    features/         # editor, media-library, inspector, export, shortcuts
    entities/         # project, sequence, track, clip, asset domain models
    shared/           # UI primitives, utilities, types, configuration
    services/         # browser/desktop adapters and dependency composition
    workers/          # isolated CPU-intensive browser work
  ```

- Domain models and pure timeline operations must not import React, browser globals, FFmpeg libraries, or persistence APIs.
- Define media processing through typed ports/interfaces. UI invokes use cases; use cases use a `MediaEngine` interface; platform-specific FFmpeg implementations live behind that interface.
- Prefer dependency injection at the composition root over hidden global singletons.
- Build small, focused components and hooks. Do not create giant editor-shell components or catch-all utility modules.

## State and data rules

- Separate ephemeral UI state (open panels, hover, drag previews, focus) from persisted project state.
- Keep the canonical project document serializable, versioned, and independent of runtime `File`, DOM, and FFmpeg objects.
- Reference local media via asset records and platform-specific locators; do not embed source media in project JSON.
- Persist project documents and lightweight caches locally. IndexedDB is appropriate for browser project data, thumbnails, waveform data, and job metadata; media remains local.
- Derive selection, visible timeline ranges, and render-ready clip layouts with memoized selectors rather than duplicating state.

## Timeline and history rules

- Use integer time units (microseconds or ticks) in the domain; never use floating-point seconds as canonical timeline state.
- Model sequences, ordered tracks, clips, source ranges, timeline ranges, links/groups, transitions, and track properties explicitly.
- Keep timeline edit operations pure and atomic: trim, split, move, ripple, insert, delete, merge, and property changes each produce a well-defined command/result.
- Dragging may use transient preview state, but commit one history entry only when the gesture completes.
- Implement history as reversible domain commands or before/after patches with explicit transaction grouping. Snapshot baselines, history limits, and coalescing must be configurable.
- Undo/redo must restore project state deterministically and invalidate only the affected derived media caches.

## Media-processing rules

- Never call FFmpeg directly from React components.
- Media work must be cancellable, observable (progress/state/errors), queueable, and testable using a fake engine.
- Use a capability model for engine support and clear fallbacks/errors. Do not promise an operation merely because a UI control exists.
- Browser APIs handle interaction and lightweight work: file picking, drag/drop, preview playback where codecs permit, canvas compositing previews, MediaSession, Web Audio playback/metering, and Web Workers for non-DOM computation.
- FFmpeg handles authoritative media probing, transcoding, muxing/demuxing, seeking/frame extraction where needed, waveform/audio extraction, transforms, effects, and final export.
- Keep preview rendering separate from final export. Preview proxies and caches are disposable derived artifacts; source assets and projects are not.
- Never block the main thread with media processing. Web builds use workers/WASM where viable; desktop Node builds use a supervised local process with structured progress and cancellation.

## Design system

- The interface must feel like deliberate professional creative software: dense where editing requires it, calm where focus matters, and precise everywhere.
- Do not assume a dark workspace, blue selection accent, or any initial token proposal is the final visual identity. Color, typography, density, and layout are design decisions to validate.
- Before implementing the main editor UI, create and document at least three distinct, professional visual directions. Each direction must deliberately differ in typography, composition, information density, navigation model, panel treatment, timeline presentation, interaction language, color strategy, and motion language.
- Evaluate all visual directions against VIDEDIT's local-first, premium creative-tool identity, long-session usability, editing precision, accessibility, performance, and implementation scalability. Record the decision and rationale before treating one direction as the product system of record.
- Use targeted visual prototypes or static studies for this exploration; do not prematurely build the production editor around an unvalidated direction.
- Avoid generic AI visual language: purple/neon gradients, glass cards, blob decoration, pill-heavy controls, SaaS hero patterns, decorative 3D, and blanket entrance animations.
- Use semantic tokens rather than raw colors, pixels, or arbitrary shadows in components.
- Treat any early color palette as provisional. The approved direction must define semantic tokens for surfaces, borders, text, accents, interaction states, and status colors, with contrast validated for sustained editing use.
- Establish tokens centrally for surfaces, borders, text, accents, interaction states, elevation, spacing, radii, typography, and motion.
- Use a compact spacing scale based on 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Use deliberate exceptions only for layout rails and timeline scale.
- Favor mostly square-to-subtly-rounded controls (2–8 px radius). Use depth through borders, contrast, and restrained shadows, not translucent blur.
- Typography should use an editorial display face only where it adds hierarchy and a highly legible UI sans for all working controls. Use tabular numerals for timecodes and measurements. Verify font licenses and fallback metrics before adoption.
- Motion must communicate causality: drag feedback, playhead continuity, panel spatial transitions, selection state, resizing, zoom density, and media-cache updates. Respect `prefers-reduced-motion`; do not use repetitive fade-up reveals.

## Accessibility and interaction

- Support full keyboard operation for editor navigation, playback, timeline selection, trimming, splitting, undo/redo, panel focus, and context actions.
- Maintain visible focus indicators, semantic controls, accessible names, logical focus order, and screen-reader status announcements for imports, processing jobs, and export outcomes.
- Do not rely on color alone for selection, errors, waveform state, or track type. Meet WCAG AA contrast for UI text and essential controls.
- Provide target sizes and interaction alternatives suitable for pointer, trackpad, touch, and keyboard users. Preserve shortcuts unless the user is typing in an editable field.

## Performance and reliability

- Virtualize or window timeline rows/clips and media-library grids; never render the entire project timeline indiscriminately.
- Throttle high-frequency pointer/playback updates and use `requestAnimationFrame` for visual synchronization.
- Cache thumbnails, waveform tiles, proxy metadata, and decoded preview artifacts with explicit invalidation and storage limits.
- Stream or chunk large operations where possible; track memory budgets and clean up object URLs, workers, and process resources.
- Validate local file access, codec capability, disk availability, and export destinations. Provide actionable, non-technical errors without exposing filesystem details unnecessarily.
- Measure performance before optimizing. Protect timeline interaction, preview responsiveness, and export reliability as primary quality bars.

## Engineering workflow

- Before each implementation stage, confirm the stage scope, acceptance criteria, platform target (web vs desktop shell), and test strategy.
- Inspect existing code before editing. Preserve unrelated user changes.
- Use small, reviewable commits/changes and verify with type checking, linting, relevant unit tests, and a manual interaction pass appropriate to the change.
- Test pure domain operations independently of UI and media binaries. Test adapters with contract tests. Keep end-to-end tests focused on critical editor flows.
- Do not add dependencies without a concrete need, maintenance assessment, and compatibility with local-first architecture.
- Do not hardcode mock data shapes as production architecture. Temporary fixtures belong in tests/stories and must conform to real domain types.
- Document migrations whenever persisted project schemas, asset references, cache formats, or engine contracts change.

## Current non-goals

Until explicitly staged, do not implement cloud sync/collaboration, accounts, remote rendering, plugins/marketplace, AI generation, advanced color grading, multicam, motion graphics, keyframing, broad codec support claims, or production-grade effects libraries.
