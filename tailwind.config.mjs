import meta from "./site/meta.json" with { type: "json" };

export default {
  content: [
    // Include imported stylesheets in Gustwind’s Tailwind cache key.
    "./site/**/*.{html,ts,css}",
    "./pages/**/*.md",
    "./books/**/*.md",
  ],
  theme: {
    extend: {
      colors: meta.colors,
      fontFamily: {
        monospace: "monospace",
      },
    },
  },
};
