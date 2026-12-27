# Drawnix shape library

Open **Extra Tools → Shape library** in the creation toolbar. Filter by category or search by name, category or built-in ID. Search terms can appear in any order and ignore case and accents. Click a preview to insert a fresh copy at the center of the visible board. Its longest side starts at 160 screen pixels, reduced to fit half the viewport on small boards. Insertion selects the copy and takes one undo step. Ungroup a multi-part drawing to edit its native geometry, colors and text. A saved `.drawnix` document contains the geometry and group IDs and needs no library to reopen.

## Personal shapes

Select up to 24 unrotated rectangles, ellipses, diamonds or triangles without text. Open the library, choose **Add selection**, enter a name and save. Capture keeps the paint order, bounds, fill, stroke color and width. It flattens nested groups and omits metadata, links, dash patterns, fill patterns and separate opacity settings.

**My shapes** lives in this browser's local storage for the current origin, under `drawnix.shapeLibrary.v1`. Use **Export mine** to back up the entire personal collection as JSON before clearing browser data. The × on a personal tile removes that entry locally. Library changes are independent of board undo and never change copies already on the board.

**Import JSON** keeps existing entries and appends new drawings in file order. It skips a drawing only if its name and ordered list of parts match an existing entry or an earlier drawing in the file exactly. Renamed or recolored variants are added separately.

## Version 1 format

A UTF-8 JSON file contains exactly two fields. This example defines a two-part beacon.

```json
{
  "version": 1,
  "shapes": [
    {
      "name": "Beacon",
      "parts": [
        ["triangle", 0, 0, 80, 72, "#FFCA61", "#263958", 2],
        ["ellipse", 32, 38, 16, 16, "#263958", "#263958", 2]
      ]
    }
  ]
}
```

- Each shape has exactly a name and 1–24 parts in back-to-front order. Names use up to 48 UTF-16 code units, start with a letter or digit and allow letters, combining marks, digits, internal spaces, hyphens and underscores.
- Each tuple is `[kind, x, y, width, height, fill, stroke, strokeWidth]`. Kinds are `rectangle`, `ellipse`, `triangle` (point up) and `diamond`. Coordinates start at the upper left and increase right and down. Every bounding box must fit in 0–2048 on both axes. Dimensions must be at least 0.1. Overall aspect ratio cannot exceed 100 to 1 in either direction.
- Colors are `#RRGGBB` or `#RRGGBBAA`. Fill also accepts `none`. Stroke width must be 0.01–64 and at most one quarter of the drawing's longest side. All numbers must be finite.
- Each file and the merged collection must fit within 128 KiB and 48 shapes. Empty imports, unknown fields, scripts, URLs, SVG and invalid values fail validation before storage changes. The importer never loads external resources.

## Contribute a drawing

For an example you can share, see the [MIT-licensed network topology icons](./examples/README.md). Import [network.json](./examples/network.json) and search for `switch network` under **My shapes** to find the five-port switch.

Add an original, recognizable composition to [catalog.ts](./catalog.ts) with a unique English ID and an existing category. Use the shared palette and geometry helpers or the tuples above. Add a `shapeLibrary.<id>` label to the translation types and all five locales under [i18n](../../i18n). Keep drawings legible at thumbnail size in light and dark themes. Run [the regression tests](./shape-library.spec.tsx) and check insertion, ungrouping and undo in a browser.

The built-in drawings are original and distributed under the [repository MIT License](../../../../../LICENSE). Submit only work you have the right to license under MIT. Importing a personal collection does not grant redistribution rights. Follow [CONTRIBUTING.md](../../../../../CONTRIBUTING.md) for review, screenshots and AI assistance disclosure.
