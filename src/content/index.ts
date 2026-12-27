import { validateContent, type Content } from "../engine/schema.ts";

const worldFiles = import.meta.glob<unknown>("./world.json", {
  eager: true,
  import: "default",
});
const levelFiles = import.meta.glob<unknown>("./levels/*.json", {
  eager: true,
  import: "default",
});

/** "./levels/level-1.json" -> "level-1.json", so errors name the file authors edit. */
const byFileName = (files: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(files).map(([path, data]) => [
      path.replace(/^\.\/(levels\/)?/, ""),
      data,
    ]),
  );

export const loadContent = (): Content =>
  validateContent(worldFiles["./world.json"], byFileName(levelFiles));

/** All game content, validated when the module loads (throws ContentError if invalid). */
export const content: Content = loadContent();
