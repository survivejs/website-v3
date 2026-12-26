import { writeShortlistAssets } from "./build-shortlist-assets.mjs";
import { buildNode } from "gustwind";
import { asNodePluginDefinitions } from "../site/gustwind.config.mjs";
import { versionGameAssets } from "./version-game-assets.mjs";

const outputDirectory = "./build";

await buildNode({
  cwd: process.cwd(),
  outputDirectory,
  pluginDefinitions: asNodePluginDefinitions(),
  validateOutput: process.argv.includes("--validate"),
  incremental: !process.argv.includes("--no-incremental"),
  cacheFrom: outputDirectory,
});

versionGameAssets("./assets/games", `${outputDirectory}/games`);
await writeShortlistAssets(outputDirectory);
