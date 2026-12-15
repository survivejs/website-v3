import { createHash } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, posix, relative, sep } from "node:path";

// Games use quoted local paths in HTML (including social metadata), CSS
// url() values, module imports and dynamic imports. Keep the emitted URLs
// root-relative, so markup constructed by a module also works in its page.
const reference =
  /(["'])((?:https:\/\/survivejs\.com\/games\/|\/games\/)?[\w./-]+\.(?:css|js|woff2|webp|svg))\1/g;
const origin = "https://survivejs.com";

export function versionGameAssets(source, output) {
  const versions = new Map();
  const active = new Set();

  function rewrite(file) {
    return readFileSync(join(source, file), "utf8").replace(
      reference,
      (match, quote, src) => {
        // Only path literals are imports in JS. Leave prose like "Three.js" alone.
        if (
          file.endsWith(".js") &&
          !src.startsWith(".") &&
          !src.startsWith("/")
        )
          return match;
        const url = new URL(src, origin + "/games/" + file);
        if (!url.pathname.startsWith("/games/"))
          throw new Error(`Invalid game asset ${src} in ${file}`);
        const path = emit(url.pathname.slice("/games/".length));
        return quote + (src.startsWith(origin) ? origin : "") + path + quote;
      }
    );
  }

  function emit(file) {
    if (versions.has(file)) return versions.get(file);
    if (active.has(file))
      throw new Error(`Circular game asset reference at ${file}`);
    active.add(file);

    // Hash the final bytes, after substituting every dependency's new name.
    const { dir, name, ext } = posix.parse(file);
    const bytes =
      ext === ".css" || ext === ".js"
        ? rewrite(file)
        : readFileSync(join(source, file));
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    const path = posix.join("static", dir, `${name}.${hash}${ext}`);
    mkdirSync(join(output, "static", dir), { recursive: true });
    writeFileSync(join(output, path), bytes);
    active.delete(file);
    const url = "/games/" + path;
    versions.set(file, url);
    return url;
  }

  // Gustwind copies the originals on every build. Retain them for open tabs
  // from before fingerprinting. Never rehash a previous build's output.
  rmSync(join(output, "static"), { recursive: true, force: true });
  for (const entry of readdirSync(source, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || entry.name !== "index.html") continue;
    const directory = relative(source, entry.parentPath).split(sep).join("/");
    const page = posix.join(directory, entry.name);
    mkdirSync(join(output, directory), { recursive: true });
    writeFileSync(join(output, page), rewrite(page));
  }
}
