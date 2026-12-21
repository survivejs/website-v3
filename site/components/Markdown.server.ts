import getMarkdown from "../transforms/markdown.ts";
import { unwrapRawHtml } from "gustwind/htmlisp";
import type { DataSourcesApi } from "gustwind";

function init({ load, render, renderSync }: DataSourcesApi) {
  const markdown = getMarkdown({ load, render, renderSync });

  return {
    processMarkdown: async (input: string) =>
      (await markdown({
        // Restore punctuation for Markdown's smart quote transformation.
        input: unwrapRawHtml(input).replaceAll("&#39;", "'").replaceAll("&quot;", '"'),
      })).content,
  };
}

export { init };
