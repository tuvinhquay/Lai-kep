import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";

const output = join(process.cwd(), "dist-capacitor");
const expected = join(output, "index.html");
const alternate = join(output, "index.capacitor.html");

if (!existsSync(expected) && existsSync(alternate)) {
  renameSync(alternate, expected);
}
if (!existsSync(expected)) {
  throw new Error("Capacitor build did not emit dist-capacitor/index.html.");
}
