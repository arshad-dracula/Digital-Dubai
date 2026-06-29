import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "standalone");
mkdirSync(outDir, { recursive: true });
copyFileSync(join(root, "dist", "index.html"), join(outDir, "DigitalDubaiDashboard.html"));
console.log("Standalone widget: standalone/DigitalDubaiDashboard.html");
