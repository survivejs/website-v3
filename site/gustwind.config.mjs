import { fileURLToPath } from "node:url";

// File-backed plugins let Gustwind fingerprint the configuration for rebuilds.
const pluginPath = (name) => fileURLToPath(import.meta.resolve(`gustwind/${name}`));

const componentPaths = [
  { path: "./site/components" },
  { path: "./site/layouts" },
];

const copyTargets = [
  { inputPath: "./assets", outputPath: "./" },
  {
    inputPath: "./books/webpack-book/manuscript/images",
    outputPath: "./images/webpack",
  },
  {
    inputPath: "./books/react-book/manuscript/images",
    outputPath: "./images/react",
  },
  {
    inputPath: "./books/maintenance-book/manuscript/images",
    outputPath: "./images/maintenance",
  },
];

function asNodePluginDefinitions() {
  return [
    {
      path: pluginPath("routers/config-router"),
      options: {
        dataSourcesPath: "./site/dataSources.ts",
        routesPath: "./site/routes.json",
      },
    },
    {
      path: pluginPath("plugins/meta"),
      options: { inputPath: "./site/meta.json" },
    },
    {
      path: pluginPath("plugins/htmlisp-renderer"),
      options: {
        components: componentPaths,
        globalUtilitiesPath: "./site/globalUtilities.ts",
      },
    },
    { path: pluginPath("plugins/copy"), options: { targets: copyTargets } },
    {
      path: pluginPath("plugins/script"),
      options: {
        scripts: [
          {
            type: "text/javascript",
            src: "https://cdn.jsdelivr.net/npm/sidewind@8.0.0/dist/sidewind.umd.production.min.js",
          },
        ],
        scriptsPath: ["./site/scripts"],
      },
    },
    {
      path: pluginPath("plugins/tailwind"),
      options: {
        cssPath: "./site/styles.css",
        setupPath: "./tailwind.config.mjs",
      },
    },
    { path: pluginPath("plugins/pagefind"), options: {} },
    {
      path: pluginPath("plugins/sitemap"),
      options: {
        excludeNoindex: true,
        exclude: [
          "/atom.xml",
          "/research/rss.xml",
          "/research/papers.xml",
          "/research/advisory.xml",
          "/research/shortlist/rss.xml",
          ...["agents", "hypermedia", "software-engineering", "energy", "teaching"]
            .map(topic => `/research/shortlist/topics/${topic}/rss.xml`),
          "/google6292307d9ca2fc8d.html",
        ],
      },
    },
    { path: pluginPath("plugins/stats"), options: {} },
  ];
}

export { asNodePluginDefinitions };
