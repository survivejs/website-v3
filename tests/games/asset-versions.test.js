import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  appendFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { test } from "node:test";
import { versionGameAssets } from "../../scripts/version-game-assets.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "game-versions-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "games"),
    output = join(root, "build");
  cpSync("assets/games", source, { recursive: true });
  function build() {
    versionGameAssets(source, output);
    return readdirSync(join(output, "static"), { recursive: true })
      .map((file) => file.split(sep).join("/"))
      .filter((file) => file.includes("."))
      .sort();
  }
  return { source, output, build };
}

test("all game assets are named after their final bytes, with stable page links", (t) => {
  const { source, output, build } = fixture(t);
  const versions = build();
  const assets = readdirSync(source, { recursive: true })
    .map((file) => file.split(sep).join("/"))
    .filter((file) => /\.(css|js|svg|webp|woff2)$/.test(file))
    .sort();
  const originals = versions.map((file) => {
    const bytes = readFileSync(join(output, "static", file));
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    assert.ok(file.includes("." + hash + "."), file);
    return file.replace("." + hash + ".", ".");
  });
  assert.deepEqual(originals.sort(), assets);
  const picker = readFileSync(join(output, "index.html"), "utf8");
  assert.match(picker, /href="\.\/fables\/"/);
  assert.match(picker, /href="\/games\/static\/chooser\.[a-f0-9]{16}\.css"/);
  const french = readFileSync(join(output, "fables/index.html"), "utf8");
  assert.match(
    french,
    /https:\/\/survivejs.com\/games\/static\/fables\.[a-f0-9]{16}\.webp/
  );
  assert.deepEqual(build(), versions);
});

test("changes propagate through imports and leave unrelated downloads alone", (t) => {
  const { source, build } = fixture(t);
  const before = build();
  appendFileSync(join(source, "shared/touch.js"), "\n// keyboard update\n");
  const after = build();
  const changed = after
    .filter((file) => !before.includes(file))
    .map((file) => file.replace(/\.[a-f0-9]{16}\./, "."));
  assert.equal(after.length, before.length);
  assert.deepEqual(changed, [
    "fables/game.js",
    "fables/stage.js",
    "nachtwache/game.js",
    "nachtwache/stage.js",
    "sampo/game.js",
    "sampo/stage.js",
    "shared/story-game.js",
    "shared/touch.js",
  ]);
  appendFileSync(join(source, "shared/mic-level.js"), "\n// debugger update\n");
  const lazy = build().filter((file) => !after.includes(file));
  assert.ok(lazy.some((file) => file.startsWith("shared/voice-debug.")));
  assert.ok(lazy.some((file) => file.startsWith("fables/game.")));
  assert.ok(lazy.every((file) => file.endsWith(".js")));
});
