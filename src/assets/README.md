# Assets

Every asset lives at a path derived from its content ID:

| Kind  | Path                   | Size  |
| ----- | ---------------------- | ----- |
| item  | `items/<itemId>.svg`   | 96×96 |
| node  | `nodes/<nodeType>.svg` | 64×64 |
| trait | `traits/<traitId>.svg` | 48×48 |

`manifest.ts` is the single registry. It picks up every file in these folders at build time;
code asks for art with `assetUrl(kind, id)`. If no file exists, it returns a generated
placeholder (`placeholder.ts`: a shape, colour and first letter derived from the ID), so new
content renders without art.

**Replace art:** drop a file with the same name into the folder (e.g. `items/<itemId>.svg`). No
code changes. Keep the size above; any format other than `.svg` is not picked up.

**Item art (spec 0101):** items are drawn in `src/art/itemArt.ts` (`ITEM_LOOKS`: a motif and colours per
item). `npm run item-art` rewrites every `items/<id>.svg` from it; an item without a look gets a placeholder.

**Faction and class icons (spec 0168):** drawn in `src/art/traitMarks.ts` (`TRAIT_MARKS`: coin colour, mark
colour and shapes). `npm run trait-art` rewrites every `traits/<id>.svg` from it.

**Regenerate placeholders:** `npm run assets` writes any missing files and skips existing ones,
so hand-made art is never overwritten. `npm run assets -- --force` overwrites everything. The
generator (`src/tools/genAssets.ts`) takes its colours from `src/ui/theme.ts`.
