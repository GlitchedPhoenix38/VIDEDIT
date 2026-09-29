# VIDEDIT Production Design System

## 1. Final design philosophy

VIDEDIT is a calm, precise editing instrument. Its identity comes from cinematic composition, warm restraint, and tactile detail; its operating model comes from a stable professional workstation. It is neither a sparse consumer app nor a maximal technical console.

The system combines three validated principles:

- **Editorial identity:** quiet material surfaces, subtle asymmetry, restrained copper interaction cues, and rare editorial typography create the product’s authored character.
- **Console precision:** a persistent workspace grid, predictable tool locations, a technical timeline, and keyboard-first controls support serious editing.
- **Contextual emphasis:** the media browser, inspector, and viewer can gain detail or space when the current task needs it, but their ownership and location remain stable.

Spatial memory is a product feature. The interface may alter emphasis, density, or panel detail; it must not continually relocate core editing tools.

## 2. Visual identity

The visual character is a contemporary cutting room: deep mineral neutrals, warm off-white type, copper used sparingly for direct manipulation, and rectangular working surfaces with measured depth. Video imagery is the richest visual material; chrome must frame it rather than compete with it.

The product mark and navigation use compact, confident sans typography. Display typography appears only for sequence-level hierarchy, carefully chosen empty states, and major export/review moments. It is never used in timecode, clip labels, inspector values, menus, or repeated UI.

## 3. Workspace composition

### Primary workspace

At standard desktop widths, the workspace has four stable zones:

```text
command/navigation bar
├─ media browser ─┬─ viewer / transport ───┬─ inspector
│                └─ timeline / tool rail ─┘
└─ status and job area
```

- **Media browser:** left dock; source discovery, collections, search, local-file state, and import affordance.
- **Viewer:** center-top anchor; largest calm field, with transport immediately below or attached to its lower edge.
- **Timeline:** center-bottom and full central width; it is the primary editing surface and retains usable height before secondary panels do.
- **Inspector:** right dock; persistent, predictable home for selection properties, with contextual sections expanded for the active object.
- **Tool rail:** left edge of the timeline header; stable placement for select, blade, trim, snapping, and timeline controls.
- **Command/navigation area:** top bar for project identity, stable workspace commands, command palette entry, and export.
- **Status/job area:** low-priority persistent strip or expandable job drawer; it reports processing without blocking editing.

The viewer may expand in review; the media browser may become visually richer while browsing; the inspector may widen while adjusting values. The timeline, viewer, asset side, and inspector side never exchange locations.

## 4. Layout rules

- Align panel edges to one structural grid. Use 1 px seams; do not simulate independent floating cards.
- Keep viewer and timeline centrally aligned; the viewer is visually asymmetric inside the central working area, not detached from the timeline.
- Default dock widths: media 248–296 px; inspector 272–336 px. User resizing is bounded and remembered in production.
- Preserve a minimum central editing width of 720 px before moving secondary content into drawers.
- Timeline receives available vertical space after command/navigation, viewer transport, and status needs are satisfied. It must not collapse into a token strip.
- Overlay menus, popovers, and contextual controls are anchored to their invoking control/object. They never float in unrelated empty space.

## 5. Typography system

### Families and distribution

- **UI and technical text:** Inter variable. It is purpose-built for screens, supports tabular figures, has a variable distribution, and is licensed under SIL OFL. Self-host the selected variable subset in production; use `Inter, "Segoe UI", Roboto, Arial, sans-serif` as the stack. [Inter project and license](https://github.com/AlephCore/inter)
- **Editorial display:** Source Serif 4 variable, used only for sparse hierarchy. It is SIL OFL licensed and available in variable forms. Self-host it only if product hierarchy requires it; use `"Source Serif 4", Georgia, serif` as fallback. [Source Serif license](https://github.com/adobe-fonts/source-serif/blob/release/LICENSE.md)

Do not load a remote font CDN in production. Bundle only the needed Latin subsets and axes; use system fallbacks until fonts load. This limits layout shift and protects local/offline use.

### Roles

| Token | Size / line height | Weight | Use |
|---|---:|---:|---|
| `type.display` | 28/34 | 600 | Rare empty-state or sequence hierarchy |
| `type.title` | 18/24 | 600 | Panel or task title |
| `type.section` | 13/18 | 600 | Inspector and menu grouping |
| `type.body` | 13/19 | 400 | Supporting explanations |
| `type.control` | 12/16 | 500 | Buttons, clip labels, controls |
| `type.meta` | 11/14 | 400–500 | Secondary metadata |
| `type.timecode` | 12/16 | 500 | Time, frame, numeric values; tabular figures |

Use sentence case for actionable controls. Uppercase is limited to short structural labels, with increased tracking. Technical values use `font-variant-numeric: tabular-nums slashed-zero`.

## 6. Color system

The palette is final at the semantic-token level. Copper is reserved for manipulation and selected/active work, never used as universal decoration. Color is always paired with shape, border, label, icon, or text treatment.

| Token | Value | Role |
|---|---:|---|
| `surface.canvas` | `#101211` | Application background |
| `surface.workspace` | `#171918` | Main working field |
| `surface.raised` | `#1E211F` | Docked panels and headers |
| `surface.inset` | `#121413` | Timeline recesses and inputs |
| `surface.overlay` | `#252825` | Menus, popovers, contextual tools |
| `text.primary` | `#F0EDE5` | Primary readable text |
| `text.secondary` | `#B3B2AA` | Secondary labels |
| `text.muted` | `#7F827B` | De-emphasized metadata |
| `border.subtle` | `#2D312E` | Internal seams |
| `border.default` | `#42463F` | Control and panel boundaries |
| `border.strong` | `#676B61` | Strong delineation |
| `action.copper` | `#C47A58` | Active manipulation and primary action |
| `action.copperHover` | `#D68B68` | Hovered active action |
| `selection.fill` | `#6A4033` | Selected clip fill tint |
| `selection.stroke` | `#E0A17D` | Selected clip outline/handle |
| `focus.ring` | `#F1C69A` | Keyboard focus ring |
| `status.warning` | `#D4A258` | Recoverable attention |
| `status.danger` | `#D2766C` | Error/destructive state |
| `status.success` | `#86B78D` | Completed/safe state |
| `status.processing` | `#B88F5C` | Active local job |
| `media.video` | `#8E7D6A` | Low-saturation video identity |
| `media.audio` | `#5F857A` | Low-saturation audio identity |
| `media.image` | `#747F98` | Low-saturation still-image identity |

Contrast must be tested in the implemented UI, especially copper on dark surfaces and text over clip thumbnails. Status colors must never be the only error, success, selection, or track-type indicator.

## 7. Surface system

Surfaces are solid, low-reflectance planes. Canvas surrounds the work; workspace holds media and time; raised surfaces contain tools and docks; inset surfaces signal editable or temporal depth; overlays remain opaque enough to be legible.

Do not use frosted glass, background blur, translucent floating cards, or colorful gradients. The viewer remains the darkest stable image well. Panels use a small luminance separation and a border, not large shadows.

## 8. Border system

- Use `border.subtle` for internal timeline subdivisions and quiet panel seams.
- Use `border.default` for dock boundaries, inputs, compact buttons, and viewer frame boundaries.
- Use `border.strong` for changed panel geometry, active drop zones, and structural emphasis.
- Use `focus.ring` as a 2 px outside ring with a 2 px gap where possible.
- Use a 2 px status edge plus icon/text for error, processing, and warning rows.

Borders describe hierarchy and hit boundaries. They are not decorative outlines around every container.

## 9. Radius system

| Token | Value | Use |
|---|---:|---|
| `radius.none` | 0 px | Timeline clips, rulers, grid geometry |
| `radius.tight` | 2 px | Inputs, precision controls |
| `radius.control` | 4 px | Buttons, menus, contextual controls |
| `radius.plane` | 6 px | Viewer frame and explicitly grouped task planes |
| `radius.overlay` | 8 px | Modal/popover only |

Avoid large rounding and pill controls. Radius signals purpose, not friendliness for its own sake.

## 10. Iconography

Use a single optical 1.5–1.75 px icon system on a 16 px grid, with 20 px variants only where touch comfort requires it. Icons are primarily outline-based; filled forms indicate active transport, recording, or an irreversible state. Every icon-only control has an accessible name, tooltip, and documented shortcut where one exists.

Avoid mixed icon families, emoji, arbitrary symbol glyphs, and decorative illustrations in working controls.

## 11. Control design

- Primary actions: compact rectangular button, copper fill, dark text, visible pressed state. Reserve for commit/export/create actions.
- Secondary actions: raised or transparent surface with default border; hover changes surface and border contrast.
- Tool buttons: compact square/rectangular controls, stable in a tool rail. Active state uses an inset copper edge, icon/text contrast, and an optional mode label.
- Numeric controls: tabular values, editable field boundary, increment controls only when useful, reset affordance when modified.
- Segmented controls: use only mutually exclusive, stable modes—not generic navigation.
- Disabled controls: reduced text contrast and pointer affordance, plus an explanation where disabling is non-obvious. Do not simulate disabled state with opacity alone.

## 12. Selection states

Selection is immediate. A selected clip has a copper-tinted fill, a high-contrast stroke, visible end handles, and stronger label contrast. Multi-selection adds a group contour/count and preserves individual clip readability. The inspector header identifies the selection count/type.

Selected media in the browser uses the same selection system adapted to a thumbnail frame; it must not look like a different product state. Selection does not rely solely on color.

## 13. Interaction states

| State | Visual rule |
|---|---|
| Hover | Reveal relevant affordance through border/edge contrast, handle visibility, or one-level surface change; no large movement. |
| Pressed | Immediate 1 px optical inset or surface darkening; preserve geometry. |
| Focus | `focus.ring` plus control-specific contrast; keyboard focus is never hidden. |
| Drag | Original object remains locatable; dragged proxy follows pointer; insertion/ripple/snap consequence is visible before release. |
| Drop target | Strong boundary, placement line, and text/shape cue; no full-area glow. |
| Error | Object-bound status edge, icon, plain-language cause, and recovery action. |
| Processing | Persistent job/status entry with determinate progress when available, phase label, cancellation, and non-blocking placement. |
| Disabled | Lower contrast plus unavailable cursor; retain label and explain condition when actionable. |

## 14. Timeline visual language

The timeline is precise first, cinematic second. It uses a stable ruler, legible tick hierarchy, tabular timecodes, compact track headers, and low-contrast vertical time guides. Tracks are structurally square; clips may carry subtle image identity but never lose their labels to thumbnails.

- Video clips use low-saturation thumbnail strips at useful zoom levels.
- Audio clips use accessible waveform contrast and persistent labels.
- Track type has an icon/label in addition to a restrained color identity.
- Playhead is a continuous high-contrast vertical line with a shaped ruler head.
- Markers, in/out ranges, snapping guides, trim handles, linked clips, and offline media have distinct non-color silhouettes.
- Zoom changes information density: thumbnail/waveform resolution and metadata appear or simplify at defined thresholds; it does not merely scale text.

## 15. Viewer visual language

The viewer is a quiet image well with a subtle plane boundary. Viewer chrome is structurally attached to it: safe-frame/status overlays occupy fixed corners, while transport occupies its lower edge. Overlay controls appear on deliberate hover, keyboard focus, or active review mode, never as decorative furniture over footage.

Image modes, proxies, missing frames, and playback state are explicit through small attached status labels. Do not add gradients, glow, or animated ambient elements around video.

## 16. Inspector visual language

The inspector is a predictable right dock. Its section hierarchy is compact: selected-object identity, common properties, then expandable advanced groups. Context can expand the relevant group or temporarily widen the dock, but never move properties to an unrelated location.

Inputs align on a consistent value column. Changes show modified state and reset affordance. Error/recovery rows attach to the affected property or asset.

## 17. Media browser visual language

The media browser is a left dock with two valid density modes: visual contact sheet for browsing and compact metadata list for large bins. Switching modes changes presentation, not location or asset semantics. Assets show thumbnail/proxy state, duration, source identity, and offline/error state.

The active browsing task may widen the dock or increase thumbnail density, while retaining the timeline and viewer’s stable relationship. Local import/drop targets clearly state that media remains on-device.

## 18. Motion system

### Philosophy

Motion explains cause, continuity, hierarchy, manipulation, and state. Pointer-driven operations follow the pointer directly. Animation is used for the consequence around an action, not as a substitute for control. There are no page-wide entrance animations.

### Tokens

| Token | Duration | Easing role |
|---|---:|---|
| `motion.instant` | 0–80 ms | Direct response; no perceptible delay |
| `motion.micro` | 100–140 ms | `ease-out` for hover/press/state edges |
| `motion.short` | 140–180 ms | `cubic-bezier(.2, .7, .2, 1)` for local state settle |
| `motion.spatial` | 180–240 ms | `cubic-bezier(.22, .72, .18, 1)` for panel edge movement |
| `motion.layout` | 220–260 ms | Same spatial curve for user-initiated workspace reallocation |

### Rules

- Selection: immediate; only secondary border/fill settling may use `motion.micro`.
- Clip drag/trim/scrub: direct pointer mapping; snap and ripple previews update in the same frame.
- Playhead: continuous visual synchronization with playback; no easing that creates time drift.
- Panels: reveal from and return to their actual dock edge; retain viewer/playhead anchors when possible.
- Contextual controls: appear from the selected object boundary or adjacent dock, not from screen center.
- Loading: determinate progress grows continuously; thumbnail/waveform resolution may improve progressively without layout jumps.
- Error: no shake by default. Use a firm object-bound state change and recovery action.
- Undo/redo: affected clips/properties return with short spatial continuity; unrelated UI remains stable.

For `prefers-reduced-motion`, make layout changes immediate, remove non-essential opacity/position transitions, retain direct playhead and drag feedback, and never hide state change solely in motion.

## 19. Responsive rules

| Width | Composition |
|---|---|
| **1440 px+** | Full four-zone workspace. Media and inspector visible, generous viewer, timeline supports multi-track work. |
| **1280–1439 px** | Same stable geometry; docks use their lower default widths, optional inspector groups collapse, viewer/timeline remain priority. |
| **1024–1279 px** | Viewer and timeline remain central. Media browser becomes a toggleable left drawer or compact strip; inspector can become a right drawer. Tool rail retains labels only where space permits. |
| **Tablet-sized** | Prioritize viewer, transport, timeline, selected-object controls, and review. Media/inspector are modal edge drawers; minimum hit targets increase. This is a constrained editing/review layout, not an attempt to fit the entire desktop editor. |

Do not ship a full phone editing workspace in this phase. Phone scope, if later approved, begins with review, basic clip inspection, and controlled annotations.

## 20. Accessibility rules

- Meet WCAG AA contrast for text and essential interactive boundaries in their implemented states.
- Provide complete keyboard access to transport, selection, timeline navigation, panels, trimming/splitting, undo/redo, menus, and contextual actions.
- Preserve focus order within stable regions and provide panel cycling shortcuts.
- Use semantic buttons/inputs, accessible names for icon-only controls, visible focus, and ARIA live status for imports, media jobs, errors, and export completion.
- Do not use color, hover, fine pointer precision, or motion as the only way to discover or operate a feature.
- Keep hit areas comfortable without making dense desktop controls ambiguous; keyboard alternatives are mandatory for precision operations.

## 21. Performance considerations

- The system’s stable geometry reduces reflow during editing; panel changes should be localized.
- Timeline, bins, thumbnail grids, and waveform segments require windowing/virtualization in production.
- Use CSS transforms and `requestAnimationFrame` for pointer/playhead visuals; avoid layout reads/writes in high-frequency loops.
- Preserve final geometry during progressive loading to avoid visual jumping.
- Clean up object URLs, media cache tiles, workers, and preview resources. Job progress must not force broad workspace re-renders.
- Self-host only needed font files/subsets and use fallback metrics to minimize layout shift.

## 22. Anti-AI-slop rules

- No purple/blue gradient branding, neon glow, ambient blobs, decorative 3D, parallax, or random floating elements.
- No landing-page hero composition inside the editor.
- No glassmorphism, translucent card stacks, excessive rounded cards, or pill-dominant controls.
- No universal fade-up reveal, gratuitous spring/bounce, or animation applied uniformly to components.
- No component-specific arbitrary colors or spacing that bypass semantic tokens.
- No decorative visual element without a clear editing, orientation, state, or feedback purpose.

## 23. Examples of correct usage

- A selected timeline clip receives copper stroke + handles + stronger label contrast, while linked audio receives a group relation marker.
- Opening the inspector moves it from its right edge and maintains viewer/timeline anchors; its relevant property group expands.
- While browsing footage, the media dock widens and gains contact-sheet detail; the timeline remains in the same central-bottom position.
- A missing asset keeps its place in the bin/timeline and exposes a compact recovery action next to its object-bound error state.
- A proxy job appears in the persistent job area with progress and cancellation, without replacing the editor with a full-screen loader.

## 24. Examples of incorrect usage

- Turning the whole workspace copper or adding a copper glow whenever any object is selected.
- Moving the inspector from right dock to a floating center card based on arbitrary context.
- Replacing timeline labels with image thumbnails at every zoom level.
- Opening a generic modal spinner for a local processing task that can run in the background.
- Animating every panel and control from below on workspace load.
- Hiding essential trim, selection, or keyboard affordances until pointer hover.

## Why this is VIDEDIT

VIDEDIT differs from generic SaaS interfaces by treating the editor—not conversion content—as the primary composition. It uses stable spatial relationships, dense information only where time-based editing needs it, and purposeful tactile feedback rather than decorative cards, gradients, or reveal animation.

It differs from conventional editing software by pairing a technical, predictable timeline with a quieter cinematic visual field, an intentionally restrained warm interaction language, and contextual emphasis that does not sacrifice spatial memory. The result should feel authored for long local editing sessions: premium and distinctive without becoming precious, practical without becoming visually anonymous.
