/**
 * Generates photographic colorway variants of existing studio shots so the
 * catalogue can offer distinct editions while staying visually consistent.
 * Run: npm run variants
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const SRC = path.join(process.cwd(), "public", "products");
const jobs = [
  // Lumière Gala → silver edition (desaturate the gold)
  { base: "p-04.jpg", out: "p-11.jpg", ops: { saturation: 0.06, brightness: 1.01 } },
  // Meridian Cobalt → emerald edition (rotate blue → green)
  { base: "p-07.jpg", out: "p-12.jpg", ops: { hue: 95 } },
  // Cadence Chrono → midnight edition (brown strap → navy)
  { base: "p-03.jpg", out: "p-13.jpg", ops: { hue: 185, saturation: 1.12 } },
  // Orion Heritage → copper edition (warm rose-bronze shift)
  { base: "p-08.jpg", out: "p-14.jpg", ops: { hue: -18, saturation: 1.15 } },
  // Meridian Abyss → stealth edition (darker, punchier steel)
  { base: "p-02.jpg", out: "p-15.jpg", ops: { brightness: 0.9, contrast: 1.12 } },
  // Titan Retro → gunmetal edition
  { base: "p-09.jpg", out: "p-16.jpg", ops: { brightness: 0.9, contrast: 1.1 } },
];

await mkdir(SRC, { recursive: true });

for (const job of jobs) {
  const input = path.join(SRC, job.base);
  const output = path.join(SRC, job.out);
  const { saturation = 1, brightness = 1, hue = 0, contrast = 1 } = job.ops;
  await sharp(input)
    .modulate({ saturation, brightness, hue })
    .linear(contrast, -(128 * (contrast - 1)))
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(output);
  console.log(`✓ ${job.base} → ${job.out}`);
}

console.log("All variants generated.");
