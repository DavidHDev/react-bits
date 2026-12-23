# Backgrounds

Think of the headline and the art as one composition. Follow a crest, ray, or band of color from one edge of the section to the other. It should still be perceptible through the spaces around and between the words. If the design looks like a plain text panel next to a demo, the art has lost its relationship with the copy.

## Place the light

- Give the title a quieter passage through the scene. Put the sharpest turn, brightest glint, or densest cluster near a meaningful edge, such as the end of a word or the top of a product. Change the camera, origin, scale, or crop before dimming the effect.
- For a centered lockup, let detail travel behind it and emerge on both sides. For left-aligned text, bring the field all the way through the left gutter. Center the softest part of the treatment on the actual copy. A solid left half wastes the motion.
- For a product floating over the background, let light peek around its silhouette. Keep the screen opaque. Aim a highlight toward the part of the product the copy describes. Check that the product still separates from the scene when the highlight moves away.
- On narrow screens reframe the same scene. Move the origin, broaden the folds, thin the particles, or widen the soft shading behind a wrapped title. Keep the art behind the words. A detached strip below the button loses the connection.

## Build the layers

1. The section owns the background. Give it `position: relative`, `isolation: isolate`, a real surface color, and height from content and padding. **Never use `position: fixed` or `background-attachment: fixed` for backgrounds.** If the scene spans two sections, use a shared positioned wrapper that scrolls away with both.
2. Fill that wrapper with a decorative layer using `position: absolute` and `inset: 0`. Clip only the artwork. Let the component fill its parent. Constrain the reading column separately so the art reaches both edges. Give decorative art `aria-hidden="true"` and `pointer-events: none`. Disable unwanted window-level interactions in the component too.
3. Place a soft gradient **above the art and below the copy**. For a short text group, center a broad elliptical gradient on it. Use a translucent shade of the page surface at the center, soften it through a middle stop, then let it disappear past the text. A subtitle often needs more help than a large title. Strengthen the shading under that line before muting the whole scene. Keep enough color and texture to see that the field continues.
4. Keep text, links, focus rings, and menus above the effect in normal flow. For a light theme, lift the area behind dark type toward the actual paper color. Retune the artwork for that surface. A black overlay, an outline around every letter, or a glass panel added only for contrast usually hides a positioning problem.

## Finish the bottom edge

If the next section should feel continuous, fade the **art layer alone** into the exact surface underneath. Start after the last interesting detail, often in the bottom third. Hold most of the opacity at first, lose it through the middle, and ease to zero just before the seam. In a CSS gradient mask, opaque black shows the image and transparent stops reveal the surface underneath.

When the next section changes color, use a downward gradient over the art, such as `linear-gradient(to bottom, transparent 65%, var(--next-surface) 99%)`. Make the final color match the next section exactly. Use this in place of the mask if masking would reveal the wrong surface. If both sections share a texture, put the texture on their common parent and fade only the moving layer. For an intentional cut, align the edge with a new section or a change in material. A faint unexplained line looks accidental.

## Compose a hero over a moving surface

For a field recording archive, carry one sweep of water behind the whole title. Keep enough movement visible between letters to connect the words to the scene. The brightest folds can pass either side of the description. Let the surface dissolve into the track list. Give the list the same center line, a 42rem reading width, and the same ink surface. Reuse the pale crest color to mark the playing track.

Use the local `GradientWaves` import. Start with `motionOK` false on the server and first client render. After mount, derive it from the app setting and `prefers-reduced-motion`. Subscribe to changes and clean up on unmount. The following section has `id="recordings"` and `className="recordings"`.

```jsx
function RecordHero({ motionOK }) {
  return (
    <section className="record-hero">
      <div className="record-art" aria-hidden="true">
        {motionOK && (
          <GradientWaves
            horizonColor="#14405b"
            waveColor="#27b5bc"
            crestColor="#cafbe4"
            tilt={55}
            fogDepth={20}
            sheen={0.16}
            speed={0.22}
            intro={false}
            mouseInteraction={false}
            swellOnClick={false}
            dpr={1}
          />
        )}
      </div>
      <div className="record-copy">
        <h1>Iceland in stereo</h1>
        <p>Listen to a glacier crack, a fishing boat idle and waves roll over black sand.</p>
        <a href="#recordings">Browse recordings</a>
      </div>
    </section>
  );
}
```

```css
.record-hero, .recordings {
  --surface: #06121b;
  background: var(--surface);
  color: #f5fcff;
}

.record-hero {
  position: relative;
  isolation: isolate;
  padding-block: clamp(8rem, 14vw, 14rem);
  text-align: center;
}

.record-art {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: radial-gradient(ellipse at 50% 62%, #206978, transparent 70%);
  mask-image: linear-gradient(#000 68%, #000e 77%, #0003 93%, transparent 99%);
}

.record-art::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(ellipse 66% 52% at 50% 50%,
    #06121bbd 9%, #06121b80 40%, transparent 84%);
}

.recordings > ol {
  max-width: 42rem;
  padding-inline: 1.25rem;
  margin-inline: auto;
}

.record-copy {
  position: relative;
  z-index: 1;
  width: min(calc(100% - 2.5rem), 65rem);
  margin-inline: auto;
  text-wrap: balance;
}

.record-copy h1 {
  margin: 0;
  font-size: clamp(3rem, 8vw, 7.5rem);
  line-height: 0.98;
  letter-spacing: -0.05em;
  font-weight: 500;
}

.record-copy p {
  max-width: 39ch;
  margin: 1.25rem auto 1.8rem;
  line-height: 1.55;
  color: #e2eff1;
}

.record-copy a {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  min-height: 44px;
  padding: 0.85em 1.4em;
  border-radius: 2em;
  background: #f5fcff;
  color: var(--surface);
  font-weight: 500;
  font-size: 0.9rem;
  text-decoration: none;
}

.record-copy a:hover { background: #cafbe4; }
.record-copy a:focus-visible { outline: 2px solid currentColor; outline-offset: -5px; }

@media (max-width: 36rem) {
  .record-art::after {
    background: radial-gradient(ellipse 95% 46%, #06121bbd 12%, #06121b99 45%, transparent 91%);
  }
}
```

The radial gradient protects the reading area. The mask handles the transition into the list. Adjust them separately. Here the copy stays centered as its height changes. If you move it, move the gradient center with it. For dynamic content, anchor a generously feathered pseudo-element to the text group inside a local stacking context. Keep it behind the text and above the art, and check its reach with the longest translation.

On a light page, enable `lightMode` where supported and use a pale gradient under dark text. For example, on warm paper try `radial-gradient(ellipse 75% 55% at 50% 46%, #faf7efe6 8%, #faf7ef88 48%, transparent 90%)`. For a left-aligned opening, move the center to the text, for example `at 26% 46%`, and let the scene continue through both gutters. With `LightRays`, try `atmosphere={0}` to keep a warm beam from turning blue in the distance. Tune the transparency while watching the darkest frame.

## Tune the source before adding another layer

| Effect | Control the composition | Keep it quiet |
| --- | --- | --- |
| `GradientWaves` | `tilt` changes the view. Raise it to open more sky. Tune `fogDepth` to decide how far the folds reach. `height` changes the water level. Size the canvas with its parent. | `paused` stops wave time. For a still render from mount also set `intro={false}`, `mouseInteraction={false}`, `swellOnClick={false}`, and `grain={0}`. For reduced motion the CSS fallback avoids running the shader. |
| `LightRays` | Set `raysOrigin="top-right"`, then adjust `tilt` and `lightSpread` until the beam reaches the subject. Check portrait framing because `rayLength` scales with the longer side. | Turn off `followMouse`, `cursorShadow`, and `clickPulse` when reading or selecting takes priority. |
| `ParticleRays` | `originX={0.5}` centers the source. Position the shaft through the composition and reduce `particleCount` if small type feels noisy. | Set `sparkle={0}` and `rippleStrength={0}` for decoration. Skip the entrance with `intro={false}` on repeat visits. |
| `DotGrid` | `dotSize={2}` with `gap={22}` gives a 24px pitch. Check alignment after resizing as the grid recenters. `fade` softens every edge. | Set `mouseInteraction={false}`, `clickShock={false}`, and `intro={false}` for a quiet grid. Use hex for the dot colors. |
| `Silk` | Lower `scale` for broader folds. Adjust `variation` to move them before changing color. `rotation` uses radians. | Reduce `sheen` near type. `glow={0}` skips bloom. Check `mouseInteraction` and `clickRipple`. |
