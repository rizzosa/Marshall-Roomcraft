# Roomcraft

Run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`.

## Furniture catalog

Edit `furniture.json` to change the catalog. Each entry has a `name`, `width` and `depth` in inches, and a `type` of `sofa`, `bed`, `table`, `rug`, `opening`, or `other`. Catalog edits apply to newly added pieces. A catalog item is disabled while it is placed anywhere in the plan.

## Floor plans

New browsers start with the shared layout in `roomcraft-plan.json`. Existing edited plans stay in their browsers. To switch an existing browser to the shared layout, use **Import plan (JSON)** and choose that file.

Choose a floor overview in the sidebar. Drag rooms into position or focus a room and use the arrow keys to move it one inch at a time. Hold Shift to move one foot at a time. Select a room and use **Rotate room 90°** to turn it and its furniture on the overview. Choose **Open room** or double-click the room to edit it in the same orientation as the floor overview. Select a piece and choose **Rotate furniture 90°**, or press **R** while the piece has keyboard focus. Added rooms and original rooms that came without dimensions have four resize handles when selected. Drag a handle or use its arrow keys to resize the room. Choose **Delete room** to remove it and its furniture. Rooms that came with listing dimensions can be moved and rotated on the overview. Dragged rooms and resize handles snap to nearby edges of other rooms. Hold Alt (Option on Mac) while dragging to place an edge freely. Room sizes, rotations, and furniture positions save automatically in the current browser.

Added rooms and original rooms that came without dimensions have a dotted outline and translucent fill, even after you enter measurements.

Use **Download all floors PNG** in the header to save the three floors in one image at the same scale. PNGs are square and include a numbered key when furniture names need more space. The all-floors image places that key in the bottom-right square. Use **Download floor PNG** from an overview to save a whole floor, or **Download room PNG** in a measured room to save its layout. Use **Export plan (JSON)** and **Import plan (JSON)** to transfer an editable copy of all three floors between computers. Each browser keeps its own copy.

## GitHub Pages

1. Push these files to the `main` branch of a GitHub repository with Pages available.
2. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Open **Actions → Deploy Roomcraft to GitHub Pages** and choose **Run workflow** if the first push has already happened. Later pushes to `main` deploy automatically.
4. Open the deployment URL shown by the workflow and share it. Your saved layouts stay in your browser until you transfer an editable copy or share a PNG.
