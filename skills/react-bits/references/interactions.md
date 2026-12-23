# Interactions

## Connect animation to an operation

Give each component the part of the state it can represent. A loader belongs where the result will appear. Reserve the final space, keep existing results visible during refresh, and give empty and failed results different next actions. For an instant operation, skip the loading animation.

| Component | State contract | A mistake to catch |
| --- | --- | --- |
| `LatticeLoader` | `working`, `done`, `error` | Elapsed time says how long someone has waited. Avoid inventing a time remaining. |
| `StatusMark` | `pending`, `running`, `done`, `failed`, `cancelled` | During `running`, omit `progress` when unknown. A measured 42% takes `progress={0.42}`. |
| `CallChip` | `idle`, `running`, `done`, `error` | An estimate in `expectedMs` can shape the progress display. Only the tool result should finish it. |
| `RefineFrame` | `queued`, `generating`, `refining`, `complete`, `error` | Keep the same aspect ratio while waiting. Reveal the final image when both the job and the image are ready. Connect `onRetry` to a new attempt. |

Use the component's existing status announcement when it covers the event. Avoid duplicate live regions. Leave errors readable until the visitor can act. Test a retry whose first response arrives last. If an action expires while focused, keep its place, explain the change, and preserve focus on the same item. Never slide a different action under a finger.

## Separate a gesture from a save

`SquishSwitch` reports a boolean via `onChange`. Crossing the midpoint three times can produce three changes before release. Cancellation can restore the original value. A slow drag can outlast a debounce.

- Use `checked`, a visible `label`, and immediate local draft updates. Save on explicit confirmation if the form already has a Save action.
- For autosave, check the installed event handlers. If there is no commit callback, add a small one to the local copy. Emit the final value once on a completed tap or drag and once for keyboard activation. Skip cancelled gestures and unchanged results. Preserve existing click suppression after pointer release. Use the final value from the handler so a React render delay cannot submit the previous value.
- Track the last confirmed value separately. Serialize writes per setting and keep just the latest pending intent. After each response, save again only if that intent differs from the confirmed value. On failure, roll back and offer retry when the failed intent is still current. Never let an old failure undo a newer choice. For uncertain network outcomes, reconcile with the server.
- If an earlier save fails mid-drag, preserve the current draft. On cancel, restore the latest accepted intent or confirmed value. For a setting that must lock during a save, guard both click and pointer paths and keep focus and status visible.
- Test a drag across and back, Escape followed by a delayed pointer release, pointer cancellation, Space, a second change during a slow save, and rejection. Guard against the browser synthesizing a click after cancellation. Count writes. Check the persisted value after reload. Play any optional cue once per accepted gesture and keep saving feedback visible.

## Give motion a reason and an ending

**Entrance.** Make the first frame useful. A headline can arrive while a quiet product preview is already visible. If the scene itself reveals, let the words hold still. Avoid queuing the nav, label, title, paragraph, button, and preview behind each other. A fast reader should be able to act immediately.

**Timing.** Start with the site's own easing. For an unfamiliar design, try a short deceleration for an entrance, a shorter exit, and immediate feedback on press. Around 120 to 180 ms often suits a small state change and 400 to 650 ms suits an editorial reveal. Judge the whole sequence, including stagger. A spring can express material tension in a switch. It can also make a price feel unstable.

```jsx
<SplitText
  tag="h1"
  text="A studio for sound"
  splitType="words"
  textAlign="left"
  delay={45}
  duration={0.55}
/>
```

Here `delay` is the stagger in milliseconds and `duration` is in seconds. With the default start order, four words finish in about 685 ms. Apply the same delay to 40 characters and the last character finishes after 2.3 seconds. Regroup by word or line before speeding up every letter. Let the component render the heading. Check text selection, wrapping after font load, and the accessible name.

**Scroll.** Trigger a related unit together. A photograph and its credit can share one `FadeContent` with `trigger="scroll"` and `once`. Keep the second visit quick. Reserve scroll scrubbing for a change the reader benefits from controlling, such as a before and after comparison. Check reverse scroll and deep links. Let people reach the footer at their own speed.

**Response.** A hover can reveal detail. A press should confirm intent. A completed action should settle into a stable state. Reverse from the current visual value when someone changes their mind. Try entering, leaving halfway, and immediately returning. Keep the hit area still while an inner layer moves. Use focus and tap for the same information. Avoid a second global cursor effect when the background already follows the pointer.

## Put components in conversation

Connect components through meaning, state, or geometry. Give each a different moment to respond. Replace sample data with content from the project. These are alternatives for different briefs.

### A textile store

Let the fabric fill the frame. Use a warm paper surface, small labels, and one contrasting control. A shopper pins `FocusLens` to a seam and uses `RubberSegment` to change the finish. Update the image on the same lens instance. Preserve the crop and lighting across photos so the stitch stays under the lens. With `dispersion={0}`, colored fringes stay out of the comparison. The lens uses `touch-action: none`. On a large mobile image, start with a normal photo and offer an Inspect button to enter the lens, with a clear exit. Preserve arrow-key movement and Escape. Offer the full image as an alternative.

### A museum archive

Make the print the largest element, with a slim caption aligned to its edge. Let `DepthCarousel` advance on request using `autoplay={false}`, `loop={false}`, and visible controls. Use the index from `onChange` to update the date and curator's note. Put `SourceStack` below the note and key it by work ID so an open citation closes cleanly when the work changes. If visitors need to scan a whole collection, switch to `Masonry` with real image dimensions and `captions="always"`. Skip the deck.

For a print treatment, decide which image should survive when the pointer leaves. `HalftoneReveal` normally uncovers the photograph. Set `reverse` to keep the photograph visible at rest and reveal ink under the pointer. To preserve the crop, use `fit="contain"` in the original aspect ratio. Its motion preference check still allows pointer interaction. For a completely still version, render the accessible image alone.

### A night train timetable

Use a dark station board, warm digits, and a steady destination label. Feed the value from `TimeWheel` into `<SplitFlapText text={time} padTo={5} intro={false} flipsPerChar={0} stagger={0} />`. The wheel returns a 24-hour `HH:mm` string. Keep the output five places wide so the board holds its shape. Let the changing digits do the work. On reduced motion, show the selected time immediately.

### An audio editor

After the atmospheric opening, give the editing surface a stable background. Carry the crest color into the selected waveform. Give `TrimRange` the real `audioBuffer` and use `onChange` to show the endpoints in seconds. Keep export on an explicit button because keyboard nudges can fire `onCommit`. Put `StatusMark` beside that action. Drive `status="running"` and fractional `progress` from the export job, then show its actual result. Keep the waveform still while progress changes.

### An assistant in a prompt box

Size `SignalOrb` to the input's icon scale and test it there. Use a restrained idle state. Drive `state` from the microphone and response lifecycle, and `level` from real audio when available. Put a short status in a stable location. When `onClick` makes the orb a button, give it an action-specific `ariaLabel` and avoid wrapping it in another button. Keep tool calls and the transcript readable while it speaks.

## Optimize the experience people actually get

Reproduce the slow path on the same route, device size, pixel ratio, and gesture. Record a baseline. Hide the expensive element by unmounting it, then repeat. If frame time improves, try lowering resolution before removing detail. If it barely changes, inspect main-thread work and React commits. Change one variable at a time and compare the result at the same size.

- **First paint.** Reserve dimensions with content, aspect ratio, or a sized parent. Use the final surface color and a matching CSS still while a heavy scene loads. Lazy-load below the fold. For the hero, keep the heading and link available independently of shader compilation. Inspect the fallback with WebGL unavailable.
- **Motion preferences.** Honor the app preference and `prefers-reduced-motion`. Keep server output and the first client render consistent. Gate the dynamic import of expensive decoration when motion is disabled. A slower loop still moves. Show the final heading, real number, selected time, and useful feedback immediately. Provide a way to pause persistent distracting motion.
- **GPU.** Measure at real display density. Doubling the pixel ratio quadruples the pixels shaded. If GPU-bound, try `dpr={1}` and `quality="low"` on `GradientWaves` or `maxDevicePixelRatio={1}` on `LightRays`. Check the image again. Avoid several live WebGL contexts in a grid. Use stills until a preview is active.
- **CPU and React.** Record the slow gesture. If the whole page rerenders on pointer movement, keep transient values in refs, motion values, or uniforms. Stabilize props that restart effects. Check existing visibility handling before adding observers. Offscreen canvas work can continue behind `opacity: 0`. Clean up frames, listeners, observers, and GPU resources when editing source.
- **Input.** Test tab order, visible focus, touch scrolling, and a non-drag route to carousel items. Make controls comfortable to hit without moving the label. Preserve native links, buttons, and selectable text. Keep decorative content out of the accessibility tree.

Change motion preferences while the screen is open. Navigate away and back twice. Look for accumulated listeners, canvases, or animation loops. Test a missing graphics context and one lost during interaction. A failed decorative layer should leave a readable, usable page.
