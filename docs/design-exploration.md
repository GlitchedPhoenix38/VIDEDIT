# VIDEDIT Design Exploration

## Purpose and decision gate

VIDEDIT is a local-first video editor, not a marketing site. This document explores three distinct editor identities before production UI work begins. None is approved yet. The chosen direction must support sustained editing, precise manipulation, local-media trust, accessibility, responsive layouts, and an implementation system that remains coherent as capabilities expand.

The directions are intentionally not palette swaps. They vary in spatial model, density, navigation, typography, timeline treatment, and interaction language.

## Shared product principles

- Make the current editing task obvious within one glance.
- Reserve visual emphasis for media, time, selection, and consequences of an action.
- Prefer spatial continuity over ornamental transition.
- Make local state, pending media work, and irreversible actions explicit.
- Keep controls tactile and quiet. Frequent tools earn persistent placement; rare tools remain contextual.
- Do not use generic AI/SaaS motifs: hero layouts, floating gradients, translucent cards, decorative blobs, indiscriminate pills, or universal fade-up entrances.

---

## Direction A — Cutroom Editorial

### Visual concept

An editorial cutting room: composed, cinematic, and deliberately asymmetric. The viewer is the visual anchor, with the timeline acting as an editing strip below it. Information is sparse at rest and appears where the editor’s attention already is. It treats space as a tool for concentration rather than filling every edge with controls.

### Typography strategy

Use a compact humanist sans for all operational UI, paired with a restrained high-contrast editorial face for sequence names, empty states, and major mode labels only. Timecode and metadata use tabular numerals. The display face supplies authorship; it never compromises scan speed inside the timeline or inspector.

### Color and surface strategy

Warm charcoal, graphite, and parchment-tinted text create a film-room character. Selection uses a muted vermilion or copper—not bright blue—to feel intentional and visible against media imagery. The viewer is the darkest stable field; working surfaces step slightly lighter around it. Color is rare and semantic: selected, recording/rendering, warning, destructive.

Surfaces are nearly matte with low-contrast tonal planes. No translucent glass. Borders are sparse hairlines, used to locate panels rather than decorate them. Elevation comes from local contrast and a restrained contact shadow for floating menus.

### Radius and icon strategy

Mostly square geometry: 3–4 px controls, square trim grips, and rectangular clip labels. Icons are a bespoke-feeling 1.5 px monoline set with optical corrections and filled states only for active transport controls. Labels accompany unfamiliar actions; tooltips teach shortcuts.

### Navigation model

A focused three-zone workspace: project drawer on the left, viewer and contextual inspector in an asymmetric upper stage, timeline below. The inspector is not permanently dominant: it collapses to a narrow metadata rail and expands in-place when a selected object requires editing. The app has few top-level modes: Edit, Review, Export.

### Workspace, viewer, timeline, inspector, and media browser

- **Workspace:** Viewer occupies a slightly off-center primary column; the right side acts as an intentional quiet margin or expandable inspector.
- **Viewer:** Large, minimally framed image area; transport lives in a thin rail beneath it. Overlay controls appear only on pointer movement or keyboard focus.
- **Timeline:** A broad, low-height editing strip with generous vertical breathing room between tracks. Clips use image-led labels and quiet metadata. Waveforms are treated as ink-like textures rather than technical grids.
- **Inspector:** Editorial property sheets with grouped sections, large property labels, and inline direct manipulation where possible.
- **Media browser:** A contact-sheet library that favors visual thumbnails, source duration, and provenance over dense file tables. It can temporarily take over the left rail for focused asset browsing.

### States and feedback

- **Empty:** A quiet, centered invitation framed by a thin drop boundary; short language such as “Begin with a local clip.” A small illustrated timeline marker may establish purpose without becoming decoration.
- **Loading:** Thumbnail and waveform regions reveal progressively as content becomes available; no generic spinner as the primary signal.
- **Error:** Inline, plain-language notices attached to the affected asset/job, including an actionable next step. Error color is a muted brick, never an alarming full-panel takeover.
- **Hover:** Subtle surface lift or underline/edge highlight; viewer controls appear from their actual edge.
- **Selection:** A copper perimeter and denser label contrast; multi-selection gains a shared bracket rather than a sea of bright fills.
- **Drag:** The original clip remains anchored as a dim reference while a paper-like ghost follows the pointer. Drop positions open real space, making cause and destination clear.

### Keyboard and motion language

Keyboard feels editorial: J/K/L transport, I/O range marks, arrows for time nudging, and single-letter tools with a visible temporary mode indicator near the playhead. Motion is short and weighted: panels reveal from the edge they occupy, clip placement opens space before landing, and viewer overlays dissolve only when attention leaves. It favors continuity over “smart” animation.

### Responsive behavior

At narrow widths, the right inspector becomes a bottom sheet that preserves viewer width; the media rail becomes a modal library. Timeline retains horizontal time scale and collapses nonessential track chrome rather than compressing clips below usability. On compact touch layouts, direct manipulation remains possible but precision controls get a dedicated bottom control rail.

### How it avoids AI-generated appearance

Its asymmetry, typographic restraint, sparse color, and intentionally quiet unused space reject card-grid aesthetics. Nothing floats decoratively. Every border and transition describes an editing relationship.

### How it communicates “video editor”

The viewer/timeline relationship is immediate; timecode, source ranges, tracks, transport, and visible media provenance establish editing intent without tutorial-like ornamentation.

### Tradeoffs

Excellent focus and distinctive identity, but less suitable for users who need many concurrent scopes, bins, and technical controls. Needs careful design to keep hidden/contextual controls discoverable.

---

## Direction B — Precision Console

### Visual concept

A dense, composed workstation inspired by broadcast control surfaces and high-end desktop creative tools. It gives experts consistent locations, legible data, and many simultaneous signals. The system earns its density through a strict grid and clear hierarchy—not visual noise.

### Typography strategy

Use one engineered grotesk/UI sans throughout, with compact sizes and high x-height. Numerals are tabular by default in editorial contexts. Weight, casing, and alignment create hierarchy: semi-bold track labels, medium controls, regular metadata, and abbreviated uppercase only for stable column headers.

### Color and surface strategy

Cool neutral graphite surfaces with carefully separated luminance levels. The default accent is not assumed: candidates include desaturated lime for active execution, cyan for selection, and amber for edit mode; comparison testing must decide. Color is partitioned by meaning, never track decoration. Timeline tracks can use low-saturation type identifiers while selection remains unmistakable.

Surfaces are solid, modular, and grid-aligned. Borders do significant structural work: a 1 px system distinguishes panel boundaries, editable fields, active regions, and dividers. Elevation is almost absent; overlays are dense, anchored, and shadowed only enough to separate them.

### Radius and icon strategy

2 px radius or square controls. Icons use a compact technical line set with predictable bounding boxes; labels and key hints are first-class. Toggle states use fill, border, and text contrast rather than color alone.

### Navigation model

A fixed command bar and persistent dock system: media/bin left, viewer center, inspector/scopes right, timeline full-width lower. Workspace layouts are named and switchable (Cut, Audio, Deliver) but use the same spatial grammar. A command palette supplements, rather than replaces, stable controls.

### Workspace, viewer, timeline, inspector, and media browser

- **Workspace:** Strong rectilinear grid. Resizable splitters make allocation explicit and persistent per workspace.
- **Viewer:** Centered image with technical overlays available in a dedicated safe-frame/status layer. Transport and timecode are always visible.
- **Timeline:** Information-rich, vertically compact tracks, marked ruler, tick hierarchy, editing modes, precise selection outlines, clip badges, handles, markers, and waveform detail that adapts by zoom level.
- **Inspector:** Persistent right column with concise field rows, segmented properties, numeric inputs, reset affordances, and searchable effect sections.
- **Media browser:** Hybrid thumbnail/list bin. It supports sortable metadata, codec/duration columns, status badges, and compact filmstrip view.

### States and feedback

- **Empty:** A functional project canvas with an import command, recent project area, and keyboard hint—not a theatrical illustration.
- **Loading:** Determinate jobs appear in a persistent job shelf. Thumbnail and waveform placeholders retain final geometry to prevent layout movement.
- **Error:** Persistent job entries expose failure reason, source asset, retry, reveal-in-folder, and diagnostic copy controls where appropriate.
- **Hover:** Edge and row highlighting makes hit areas explicit; control labels do not shift.
- **Selection:** High-contrast outline plus title-bar/state change; selected clips retain their source identity and remain readable in multi-selection.
- **Drag:** Insertion lines, collision rules, snapping indicators, and ripple previews are precise. The interface privileges accuracy over theatrical ghosting.

### Keyboard and motion language

Keyboard is command-surface-like: all primary functions have documented shortcuts, focus follows explicit panel cycling, and temporary tools announce themselves in the status bar. Motion is minimal: a 80–140 ms state response, direct resize, and playhead/timeline continuity. Movement is used only when it improves coordinate understanding.

### Responsive behavior

On small windows, docks collapse into named side drawers while the timeline and viewer retain minimum working dimensions. The application favors a “workspace too small” adaptation mode over shrinking precision controls into ambiguity. Compact layouts prioritize viewer + timeline, then expose bin/inspector as tabbed drawers.

### How it avoids AI-generated appearance

It rejects decorative surfaces in favor of a rigorous alignment system, consistent information density, and a control model that appears designed for actual editing work. No cards or ornamental animation are required to create hierarchy.

### How it communicates “video editor”

The persistent temporal ruler, multitrack timeline, timecode, source metadata, scopes/inspector, and job shelf clearly express a serious editing environment.

### Tradeoffs

Best scalability and fastest expert operation, but risks feeling intimidating and conventional if visual rhythm is not exceptionally disciplined. It must avoid becoming an undifferentiated “pro software” clone.

---

## Direction C — Adaptive Storyboard

### Visual concept

A media-led editor that shifts its emphasis according to task: footage browsing, assembling, refining, and reviewing. The composition treats clips as a spatial narrative before they become dense timeline objects. It remains a precise NLE, but uses adaptive contextual presentation to make the workflow more legible for creators moving between visual and temporal thinking.

### Typography strategy

Use a clear neo-grotesk for command UI and a slightly wider companion sans for media titles, annotations, and contextual guidance. Typography is more expressive than Direction B but less editorial than Direction A. Timecode stays fixed-width; story labels may use a higher line-height to support narrative organization.

### Color and surface strategy

Use balanced mineral neutrals—stone, ink, and softened silver—with a limited variable accent that is mode-aware rather than globally branded. For example, Assembly may use a subdued ochre edge, Audio a muted sea-green, and Review a slate-violet; all remain low saturation and must pass contrast requirements. The active clip source retains a distinct identity, while selection uses a universal accessible signal.

Surfaces are layered like an editing desk: a stable canvas, movable task planes, and contextual trays. Borders are soft but definite, with a paired contrast/line treatment rather than blur. Floating elements are attached to an object or workspace edge, never free-floating decoration.

### Radius and icon strategy

6 px radius for task planes, 3 px for precision controls. Icons are filled/outlined hybrids with stronger silhouettes for media actions and line icons for utilities. Contextual controls use both icon and text until learned; repeated tools may collapse to icons with keyboard hints.

### Navigation model

Four task lenses—Browse, Assemble, Refine, Review—share the same project and timeline state but reallocate space around the active task. This is not a separate app mode with hidden capabilities: controls remain reachable through a command palette and keyboard, while visual priority changes. A project “map” shows media, sequences, and exports as related work rather than a conventional file tree.

### Workspace, viewer, timeline, inspector, and media browser

- **Workspace:** A central canvas can favor a storyboard/contact sheet during assembly or viewer/timeline during refinement. The transition preserves selected media and playhead location.
- **Viewer:** Viewer expands during Review and Refine; annotation and comparison tools attach to its perimeter.
- **Timeline:** In Assemble, clips appear as larger visual blocks with poster frames and narrative labels. In Refine, the same sequence condenses into a conventional high-precision multitrack timeline. Zoom mediates continuously between these representations.
- **Inspector:** Contextual “properties tray” appears next to the selected object, with a pinned inspector option for sustained adjustment. It avoids forcing every user into a permanent right rail.
- **Media browser:** An asset map supports visual grouping, search, smart collections, and source relationships. It has a compact list escape hatch for metadata-heavy work.

### States and feedback

- **Empty:** The initial sequence canvas explains a first meaningful action—import or assemble—using a few anchored affordances rather than a generic welcome screen.
- **Loading:** Assets arrive as tangible placeholders with filename, duration when known, and progressive image/waveform resolution. A project-wide activity indicator remains quiet in the command area.
- **Error:** Affected objects keep their place but receive a clear broken-media state; recovery actions connect to the asset rather than appearing as detached toasts.
- **Hover:** The interface previews intent: clips reveal trim zones, media reveals source details, and likely drop targets brighten at their boundary.
- **Selection:** Selected material develops an object-bound contour and persistent context tray; multi-selection creates a temporary shared inspector.
- **Drag:** Dragging media across the workspace changes nearby layout to show consequences. A clip can shift from library to storyboard to timeline with an uninterrupted visual identity.

### Keyboard and motion language

Keyboard follows the temporal model regardless of lens, so J/K/L, I/O, split, selection, and nudging remain stable. Lens changes are not page transitions: the selected clip, time position, and viewer image remain anchored while surrounding zones reorganize. This approach uses motion to explain a changing perspective on the same edit.

### Responsive behavior

On constrained desktop windows, task lenses become a valuable complexity-management mechanism: Browse and Inspector use drawers, while Assemble emphasizes a scrollable visual canvas. On tablets, lens-specific bottom trays can support direct manipulation; on phones, VIDEDIT should initially limit itself to review, asset browsing, and lightweight annotations rather than claiming full precision editing.

### How it avoids AI-generated appearance

Its distinctive idea is a coherent transformation between visual assembly and temporal precision, not decorative novelty. Motion is anchored to clips and layout zones, with no ambient movement or generic card gallery.

### How it communicates “video editor”

Media progresses visibly from source assets into an assembled sequence and then a time ruler. The viewer, playhead, waveform, trim zones, and track-aware refine lens retain unmistakable editor semantics.

### Tradeoffs

Potentially the most distinctive and approachable concept, but it has the highest interaction-design and implementation complexity. Lens transitions must never obscure precise edit state or frustrate expert users.

---

## Comparative evaluation and selection method

Score each direction through annotated static studies and targeted interaction prototypes. Do not select a direction based solely on an attractive overview screen.

| Criterion | Cutroom Editorial | Precision Console | Adaptive Storyboard |
|---|---:|---:|---:|
| Sustained focus and calm | High | Medium | High |
| Expert editing throughput | Medium | High | Medium–High |
| Distinctive VIDEDIT identity | High | Medium | High |
| Learnability for new editors | Medium | Medium | High |
| Scalability to advanced tools | Medium | High | Medium |
| Interaction/implementation complexity | Medium | Medium | High |
| Risk of generic appearance | Low | Medium | Low |

The validation set must include: empty project, imported mixed media, dense multitrack edit, audio adjustment, trim/drag/snap state, job progress, missing-media recovery, export setup, keyboard-only operation, and narrow-window behavior.

Decision questions:

1. Can an editor identify selection, current time, active sequence, and available next action in under two seconds?
2. Can common edit gestures be performed without visual interruption or hunting for controls?
3. Does the system remain legible with many clips, tracks, and media assets?
4. Does the direction feel authored for video editing rather than repurposed from a web dashboard?
5. Does it retain a consistent identity with motion reduced or disabled?
6. Can its patterns be tokenized and implemented incrementally without redesigning the application later?

**No final direction is selected in this document.** Direction selection occurs only after the studies and interaction prototypes above are evaluated.

---

## Motion system

### General philosophy

Motion exists to express cause, hierarchy, continuity, spatial relationships, or confirmed state. It must not delay editing. The default easing is quick, decelerating, and physically credible without bounce. In-progress user gestures track the pointer directly; animation occurs around the gesture, not instead of it.

| Category | Trigger and purpose | Duration / easing | Moves | Stable elements |
|---|---|---|---|---|
| Instantaneous feedback | Pointer down, key press, toggle; confirms receipt | 0–80 ms; near-instant | Pressed surface, focus/active edge | Layout, labels, nearby tools |
| Micro-interaction | Hover, tool activation, small value change | 80–140 ms; short ease-out | Border, fill, icon state, handle visibility | Control geometry and surrounding layout |
| Spatial transition | Open/close/reposition a region; explains location | 160–240 ms; decisive ease-out | Panel from its owning edge; available content reflows | Viewer/playhead where possible |
| Timeline interaction | Zoom, pan, drag, trim, snap; preserves time-space mapping | Pointer-direct; 100–180 ms only for settle | Clips, ruler density, guides, waveform resolution | Anchored time point, selected clip identity |
| Media interaction | Select asset, enter viewer, swap proxy/frame | 120–200 ms; cross-resolve only when needed | Media image and contextual metadata | Viewer bounds, transport position |
| Panel interaction | Resize/collapse/dock panel | Pointer-direct; 140–220 ms settle | Divider and affected panel bounds | Active content alignment and focus target |
| Loading/progress | Media import, cache, export; communicates work state | Continuous but low-motion; determinate | Progress line, job state, progressive content | Layout and user’s active edit |
| Success | Export/import/action completes; confirms outcome | 120–180 ms; gentle settle | Check/state icon, completion row | Workspace; never interrupt editing |
| Error | Invalid drop, processing failure, unavailable media | 100–160 ms; firm, no shake by default | Object-bound error edge/message | Unaffected panels and timeline |
| Undo/redo | State restoration; communicates reversibility | 100–180 ms; reversed spatial logic | Affected clips/properties return to prior geometry | Playhead unless command changes it |
| Responsive layout | Window breakpoint or workspace collapse | 180–260 ms when user-initiated; immediate when required | Docked zones and drawers | Selected object, focus, playhead/time anchor |

Avoid repetitive fade-up reveals, large scale animation, elastic bounce, parallax, decorative floating objects, and slow page-wide transitions. For `prefers-reduced-motion`, use immediate layout changes, direct selection/focus states, static progress indicators, and retain only essential timeline/playhead updates needed for comprehension.

---

## Interaction language to validate

- **Timeline zoom:** Zoom around pointer or playhead, preserving the anchor frame. Change clip label/waveform detail by density thresholds rather than scaling everything blindly.
- **Scrubbing:** Pointer position maps directly to time; playhead is always visible. Audio scrubbing is opt-in and rate-limited to protect responsiveness.
- **Clip drag:** The source clip remains identifiable; prospective placement, collision, ripple, and cross-track consequences are visible before release.
- **Snapping:** Show a short, high-contrast guide and optional time delta. Modifier key temporarily disables snapping; keyboard movement uses the same snapping policy.
- **Trim handles:** Handles appear on focus/hover/selection, offer a sufficiently large hit area, and preview the affected source frame/timecode before commit.
- **Selection:** Click selects; modifier extends/toggles; marquee selects intersecting clips according to documented rule; selection state persists across panel focus changes.
- **Panel resizing:** Dividers have visible hover/focus affordances, direct pointer tracking, keyboard alternatives, and remembered workspace dimensions.
- **Inspector changes:** Numeric changes preview when safe, commit as grouped history on blur/enter, and always expose reset/revert behavior.
- **Contextual controls:** Attach to selected media/clip boundaries; never cover critical trim handles or timecode. The primary command path remains keyboard and stable menus.
- **Media import:** Drag-over shows exactly where assets will land; reject unsupported media at the boundary with a plain-language recovery path.
- **Hover preview:** Use sparse, intentional preview on media thumbnails; never autoplay many thumbnails or consume CPU in dense grids.
- **Waveforms:** Selection and audio levels are readable independent of color. Zoom refines waveform detail progressively; drag/trim previews preserve visual continuity.

---

## Proposed design-system foundations (provisional)

These are semantic foundations, not a finalized theme. Final values and font families follow comparative visual testing.

### Typography

- UI display: 12, 13, 14, 16, 18, 24, 32 px
- Time and numeric input: tabular numerals, 12–14 px
- Weight roles: regular 400, operational emphasis 500, section hierarchy 600, rare display emphasis 650–700
- Line-height roles: compact 1.15, control 1.3, body 1.45, explanatory 1.55

### Spacing, geometry, and elevation

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px
- Radius roles: `control-tight`, `control`, `plane`, `overlay`; exact values vary by direction but remain restrained
- Elevation roles: `base`, `raised`, `overlay`, `modal`; use tonal separation, borders, and minimal shadows rather than blur
- Borders: `subtle`, `default`, `strong`, `focus`, `danger`; border contrast must remain visible on all working surfaces

### Semantic color roles

- Surfaces: canvas, workspace, raised, inset, overlay
- Text: primary, secondary, muted, inverse, disabled
- Interaction: hover, pressed, selected, focus, drag-target, active-tool
- Status: informational, success, warning, danger, processing, unavailable
- Media: video, audio, image, generated proxy, offline/missing asset

### Motion tokens

- `instant`: 0–80 ms
- `micro`: 80–140 ms
- `short`: 140–180 ms
- `spatial`: 180–240 ms
- `layout`: 220–260 ms
- Easing roles: `direct`, `settle`, `enter-from-edge`, `exit-to-edge`, `timeline-anchor`; no generic bounce token

### Accessibility baseline

- WCAG AA contrast for text and essential controls
- visible focus token with a non-color-only shape/outline
- 44 px comfortable targets where layout allows; smaller desktop precision controls require adjacent spacing and keyboard access
- all icon-only controls require accessible names and shortcut disclosure where applicable
- no essential meaning conveyed by color or motion alone

## Next design activity

Create comparable visual studies and targeted interaction prototypes for the validation set. Record findings and select, combine, or reject directions only after that review. Production UI implementation remains out of scope.
