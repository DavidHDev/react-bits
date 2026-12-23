# Installation

Work in the app that will import the component. Read its package manager, aliases, framework, styling, `components.json` if present, and any local copy. For a small fix to a customized component, start with that file. Compare upstream only if needed. Avoid changing the project's styling setup to fit a demo.

## Resolve a real item

1. Search by role in the [library index](https://reactbits.dev/llms.txt) or through the project's shadcn tools. For exact matching, filter `items` in the [registry](https://reactbits.dev/r/registry.json) by title or description and keep one variant per title. A short search can return several versions of one match. A docs slug like `split-text` differs from the registry title `SplitText`.
2. Pick the language and styling of neighboring components. Visual suffixes are `JS-CSS`, `JS-TW`, `TS-CSS`, and `TS-TW`. TW uses Tailwind. A TS project with plain CSS takes `SplitText-TS-CSS`. Sounds use only `JS` or `TS`. Confirm the exact name before proceeding.
3. Inspect the item. If a tool shows only metadata, read the [item JSON](https://reactbits.dev/r/SplitText-TS-CSS.json) for the selected name. Expect a successful JSON response with matching `name` and source in `files[].content`. Check the export, prop units, required styles, assets, targets, dependencies, and any linked `registryDependencies`. A successful HTML response can be a redirect or a fallback page.

## Choose a delivery route

**Existing shadcn project.** Use the project's package runner. These examples use npm. Search and preview before applying a change.

```sh
npx shadcn@latest search https://reactbits.dev/r/registry.json --query "loader" --limit 8
npx shadcn@latest view https://reactbits.dev/r/StatusMark-TS-TW.json
npx shadcn@latest add https://reactbits.dev/r/StatusMark-TS-TW.json --dry-run
```

Check the proposed paths and dependencies. For the selected item, run the add command without `--dry-run` to install. If a target exists, inspect `--diff` and merge the needed change into the local version. Avoid blanket overwrites. Inspect the actual diff, including the lockfile. Import from the written location.

**Configured registry or MCP.** If `components.json` maps `@react-bits` to `https://reactbits.dev/r/{name}.json` under `registries`, an equivalent target is `@react-bits/StatusMark-TS-TW`. Preserve existing aliases and other registries. Direct URLs work without that mapping.

When the [shadcn MCP server](https://reactbits.dev/get-started/mcp) is available, check the project registries, search or list within `@react-bits`, and view the item. A result from `get_add_command_for_items` is a command to review and run separately. Confirm the files exist before reporting an install. If the tools are absent, use the CLI or source route. No global configuration change is needed.

**Plain React project or manual setup.** Copy the selected files from the Code tab or exact item JSON into the project's component tree. Preserve relative imports. Include linked files and the packages in `dependencies` and `devDependencies` that the project lacks. For example, `SplitText` needs both `gsap` and `@gsap/react`. Keep the [React Bits license and copyright notice](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md) with copied source. If offline, use an existing local copy or matching checkout. Identify any missing source before claiming a component is integrated.

## Verify the result

| Symptom | Inspect first |
| --- | --- |
| The component renders without its treatment | For CSS, check the sibling stylesheet import and global selector collisions. For TW, check that Tailwind scans the installed path and the host supports its utilities. |
| A preview works in Vite but the app fails to build | Preserve the client boundary. Move browser-only initialization after mount. With TypeScript `verbatimModuleSyntax`, mark React type imports such as `CSSProperties` with `type`. |
| The component is blank | Inspect the parent's computed width and height, required assets, console errors, and graphics context. A percentage height needs a sized parent. |
| An interaction uses an unexpected default | Compare the installed source defaults with the demo's explicit props. Check controlled values, callback units, and whether the demo supplies a wrapper. |

Run the project's build or typecheck and exercise the real route. Report the exact variant, what changed, and checks performed. A preview or inspection alone leaves the project unchanged.

## Sound feedback

A sound is a recipe for a shared engine. For example, `SoundPebble-TS` links to `SoundEngine-TS`. The two files are `pebble.ts` (default recipe) and `react-bits-sound.ts` (named exports). Check the resolved target paths. Share one engine across sounds.

```tsx
import pebble from '@/components/sounds/pebble';
import { playSound } from '@/components/sounds/react-bits-sound';

function PreviewTap() {
  const play = () => void playSound(pebble, { volume: -12 }).catch(() => undefined);
  return <button type="button" onClick={play}>Preview sound</button>;
}
```

Volume is in decibels. Start playback from a deliberate user action. For opt-in feedback, guard the call to `playSound` with the user's preference. The `useSound` hook preloads audio on mount even if you never call its result. Respect mute, suppress repeated cues during drags or retries, and leave visual confirmation intact when audio is unavailable.
