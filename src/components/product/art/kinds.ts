/**
 * Every illustrated product type. The catalog refers to these by name; the
 * drawings live in set-a / set-b / set-c next to this file.
 */
export const ART_KINDS = [
  // babies, wood, Montessori, games
  "rings", "rattle", "shapesorter", "playgym", "mobile", "plush", "blocks", "train", "farm",
  "abacus", "dollhouse", "pegpuzzle", "stackcubes", "busyboard", "letters", "beads", "jigsaw",
  "clock", "flashcards", "boardgame", "memory", "chess", "cards", "faces", "cups",
  // STEM, science, building, remote control
  "gears", "bridge", "roboarm", "windmill", "robot", "microscope", "flasks", "weather",
  "telescope", "plant", "magtiles", "bricks", "digger", "foamblocks", "castle", "tangram",
  "rc", "drone", "boat", "scale",
  // art, outdoor, music, pretend play, sensory, kits, gifts
  "easel", "crayons", "clay", "watercolor", "doll", "figures", "dino", "balancebike", "scooter",
  "bubbles", "ball", "kite", "xylophone", "drum", "ukulele", "piano", "shakers", "kitchen",
  "doctor", "tea", "sensoryballs", "fidget", "jars", "kitbox", "giftbox", "wagon",
] as const;

export type ArtKind = (typeof ART_KINDS)[number];

/** Three accent colours per product: the toy's main colour, a second and a third. */
export interface Palette {
  a: string;
  b: string;
  c: string;
}
