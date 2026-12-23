# Art direction

## Find the idea before the component

1. **Look at the actual material.** Open the route and neighboring pages. Read the headline at its real length. Look at the photos, product detail, existing type, spacing, surface colors, and interaction states. Keep what makes the work recognizable. If the task is a refinement, identify the smallest change that would improve the whole composition.
2. **Name what should stick.** Finish the sentence “After five seconds, I want someone to remember …” with something specific. “You can compare the weave of two fabrics” suggests a lens and a switch. “A beautiful modern store” gives you little to design with.
3. **Choose a relationship.** Let a wave trace the contour of a headline, a grid line continue into a chart, or a change of finish reveal the same seam in a new material. A matching color alone rarely connects two unrelated things.
4. **Compose the still frame.** Decide what reads first, where the eye goes next, and where the hand lands. Place the actual title, media, and action. Check the first and last frame before adding a transition. A page that only looks good halfway through its entrance needs a stronger layout.

## Choose a visual language

| Brief | Lead with | How to make it specific |
| --- | --- | --- |
| A landscape or sound archive | `GradientWaves` | Let the horizon pass through the title area. Draw colors from the place. Carry the deepest tone into the list of recordings. |
| A precision tool | `DotGrid` or `LightRays` | Align the grid to the instrument or aim the beam at its working edge. Give the screenshot enough scale to read one real action. |
| An editorial portfolio | `Masonry` or `DepthCarousel` | Use a grid for comparing work and a deck for a curated sequence. Preserve the crop that makes each image interesting. Keep the date, artist, and project title on a consistent baseline. |
| A fashion or material study | `Silk` or `FocusLens` | Use broad folds when selling a mood. When someone needs to judge a texture, let them inspect the actual photograph. |
| A type-led release | `SplitText` or `FadeContent` | Reveal a short phrase in reading order. If the rhythm comes from the line breaks, let the entire lockup arrive together. |
| A physical collection | `LiquidDrag` | Pair each object with a title that changes with it. Match optical size across images, keep controls stable, and set `rotateImages={false}` for flat cutouts. |
| A working voice interface | `SignalOrb` | Show listening, thinking, and speaking where the microphone lives. Leave the transcript still and selectable. |
| A product report | `CountUp` or `StatusMark` | Count a meaningful milestone once. Show a process with its actual state. Keep dense figures stable for comparison. |

A quiet product can be memorable through precision. A playful identity can afford overshoot and bold transitions. If you could swap in a different company’s name without changing a single design decision, go back to the material.

## Design past the first screen

Give each section a question the previous one raised. On a type foundry page, a reader sees the face, tries their own name, checks the glyphs their language needs, then chooses a license. Let their sample survive changes of weight and width. A second gallery of identical specimens earns little after the live tester.

Carry a decision across the fold. A large italic word can become the sample in the editor below. A color taken from the work can mark the selected option. Set the first useful control where the eye finishes reading, then make the result visible beside it. On a phone, keep both in view when the keyboard opens.

Choose a concrete layout before writing the rest. For example, try an ink specimen on warm paper (`#211f1a` on `#f7f4ed`), a 68rem working area, and a 20px minimum gutter. Fit a short title with `clamp(3rem, 9vw, 8rem)`. At 360px, stack the sample and controls, keep a 44px touch area, and let a long family name wrap. Replace these values with the project's own choices. Verify the transition with the actual words.

## Compose type, space, and color

**Type has a silhouette.** Fit the words in the final font before decorating them. For a short display heading, try a fluid size, a measure around 10 to 18 characters, and line height near 1. Adjust for the face. Inspect accents, descenders, and tight pairs at actual size. Try `text-wrap: balance` on short headlines. Break at the phrase a person would stress. Let translated or longer copy reflow. Avoid permanent desktop line breaks on a phone.

**Use contrast in scale before weight.** Pair a confident heading with a plain, comfortable reading size. Let a supporting line occupy a shorter measure than an article paragraph. A second typeface should do a distinct job, such as catalog numbers or a publication's masthead. Match embedded controls to the host typeface, casing, and number style. Use tabular figures and reserve width when values change.

**Make the spacing explain the content.** Align the nav, headline, and first item below the hero to a common edge or axis. Let art extend past it. Keep a caption closer to its image than to the next image. For a new layout, try 12 to 20px between title and supporting copy, a little more before the action, and a visibly larger pause before a change of subject. Use the project's spacing scale. Check the negative space around the *visible* object, including transparent padding in an image.

**Vary the structure as the story changes.** Follow an immersive opening with a precise comparison, a full-width photograph with a quiet caption, or a large product demonstration with a compact list. Carry one alignment, material, or accent across the transition. A fresh container around every paragraph makes everything feel equally important. Group by proximity first. If a surface already reads clearly in dark mode, it rarely needs an outline and a glow as well.

**Borrow color from the subject.** Sample a deep tone for the surface, a middle tone for the body of the effect, and a highlight to use sparingly. Let the highlight reappear in a selected control or a detail of the product. If the artwork is colorful, a neutral action can be the clearest thing on screen. Protect the meaning of error, success, and selection colors.

**Fit controls to their surroundings.** Use the same height, ink, and focus treatment as neighboring actions. If a button opens a panel, align the panel with its trigger. Keep the primary action in place through loading, success, and retry. A change of state should be easier to notice than a change of width.

**Make inset surfaces concentric.** Wherever two rounded corners follow each other, give them the same center. Keep the gap even around the bend. Measure the inset from the outer edge to the inner surface, including any border, padding, and margin. Derive the inner radius from that distance with `max(0px, calc(var(--outer-radius) - var(--inset)))`.

- **Tabs and segmented controls.** A track with a 14px radius and 4px inset takes a 10px active tab radius. Check the first and last positions, including hover and focus. For a pill track with an even inset, fully round the thumb too.
- **Cards and panels.** A 24px card radius, 1px border, and 5px padding give an inset image an 18px radius at the shared corners. If a caption sits below the image, its bottom corners can follow the image's own shape. Apply the calculation again at each nested edge.

Share the radius and inset values between parent and child so the corners stay aligned when spacing changes on mobile. Check the visible gap at actual size, especially where a preview, selection, or hover fill meets the frame.

## Optional checks for generic UI

When you have creative freedom, start with the subject, the title, and the action. Leave room for the eye to rest. Use these checks selectively and respect the brief and the host design system.

| What to question | What to try |
| --- | --- |
| An uppercase eyebrow above the title with wide tracking, decorative lines, or a glowing dot | Start directly with the headline. Fold useful context into the description. Keep a separate label when it changes how someone reads the content, such as “Live” or “Replay”. |
| Outlined circles around arrows and bordered pills around secondary buttons | Give the main action the strongest shape. Try plain icons for adjacent controls and a text button for settings. Add a subtle fill on hover or press. Keep a boundary where it helps people find a control against changing artwork. |
| Dividers under every heading, between every row, or across every section | Start without lines. Align related values, keep each label close to its content, and give groups more space. If readers still lose their place in a dense table, restore a separator where the grouping changes. A change of surface already marks an edge. |
| Unrequested SVG illustrations, wireframe shapes, or decorative diagrams filling an empty column | Skip custom illustration unless the brief asks for it. The same applies to filler drawn with canvas or CSS. Show the actual product, a relevant photograph, or a working interaction. If there is no useful visual, let the type carry the space or change the layout. Keep supplied brand assets, functional icons, and charts that explain real data. |
| A centered stack of badge, headline, slogan, and two equally prominent buttons | Let the visitor try the product. A flight search can open with a destination field and a departure date. Build the layout around that decision. |
| Three identical cards, each with a small icon in a rounded square | Read the content without the boxes. Try a timeline for a sequence, aligned rows for a comparison, or one full-width example. Keep cards for items people can explore independently. |
| Gradient words, floating ornaments, or looping effects that could belong to any brand | Pick a detail from the subject and repeat it with a purpose. On a type foundry site, let visitors drag across the headline to change the weight of the actual face. |

**Try one removal at a time.** Hide a redundant eyebrow and close the gap it leaves. Remove the outlines from secondary controls. On a schedule, group entries by day and align the times in one column. Check whether you can still match each time to its event without a line under every row.

Compare each change at phone size without hovering. Keep real buttons, accessible names, generous hit areas, visible keyboard focus, and clear selected states. Restore any cue whose absence makes the next action harder to find.

## Make a final visual pass

Render the real page if possible. Check a narrow phone, the width where the headline wraps, a wide desktop, and any supported themes. Look at first paint, a bright moving frame, a settled frame, and the point halfway into the next section. Resize with long content. Try the primary action immediately, then again after navigating away and back.

Zoom out until the entire page fits on screen. If the first things you see are horizontal lines, repeated boxes, or a large illustration unrelated to the offer, simplify those elements and look again. Return to actual size and check that the content is still easy to scan.

| Symptom | First adjustment |
| --- | --- |
| The hero looks like text beside a wallpaper sample | Restore the full field. Move the gradient behind the copy and let detail cross its edges. |
| A dark oval is visible around the heading | Widen the falloff, reduce central opacity, and move the brightest feature slightly away from the letterforms. |
| The title reads but the subtitle disappears | Check the brightest frame on dark pages and the darkest on light ones. Adjust shading beneath the smaller text. Aim for at least 4.5:1 for normal text and 3:1 for large text. |
| The next section starts with a stripe | Compare the last painted pixels with the next surface. Check the mask endpoint, collapsed margins, and parent backgrounds. |
| Everything feels equally loud | Pause the loops. Restore the motion that explains the product first. Remove decoration that competes with it. |
| It still looks like a library demo | Replace the example's copy, palette, and assets. Reuse a distinctive shape, tempo, or interaction from this project. Check that the component's default dimensions suit the actual layout. |
