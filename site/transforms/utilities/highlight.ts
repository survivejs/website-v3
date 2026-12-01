import hljs from "highlight.js/lib/core";
import highlightBash from "highlight.js/lib/languages/bash";
import highlightC from "highlight.js/lib/languages/c";
import highlightCSS from "highlight.js/lib/languages/css";
import highlightHaskell from "highlight.js/lib/languages/haskell";
import highlightIni from "highlight.js/lib/languages/ini";
import highlightJS from "highlight.js/lib/languages/javascript";
import highlightJSON from "highlight.js/lib/languages/json";
import highlightMakefile from "highlight.js/lib/languages/makefile";
import highlightMarkdown from "highlight.js/lib/languages/markdown";
import highlightSCSS from "highlight.js/lib/languages/scss";
import highlightSQL from "highlight.js/lib/languages/sql";
import highlightTS from "highlight.js/lib/languages/typescript";
import highlightXML from "highlight.js/lib/languages/xml";
import highlightYAML from "highlight.js/lib/languages/yaml";

hljs.registerLanguage("bash", highlightBash);
hljs.registerLanguage("c", highlightC);
hljs.registerLanguage("clike", highlightC);
hljs.registerLanguage("css", highlightCSS);
hljs.registerLanguage("haskell", highlightHaskell);
hljs.registerLanguage("ini", highlightIni);
hljs.registerLanguage("html", highlightXML);
hljs.registerLanguage("javascript", highlightJS);
hljs.registerLanguage("js", highlightJS);
hljs.registerLanguage("json", highlightJSON);
hljs.registerLanguage("makefile", highlightMakefile);
hljs.registerLanguage("markdown", highlightMarkdown);
hljs.registerLanguage("scss", highlightSCSS);
hljs.registerLanguage("sql", highlightSQL);
hljs.registerLanguage("typescript", highlightTS);
hljs.registerLanguage("ts", highlightTS);
hljs.registerLanguage("xml", highlightXML);
hljs.registerLanguage("yaml", highlightYAML);

function highlight(code: string, language?: string) {
  try {
    const options = { language: language || "bash" };
    if (!/leanpub-/i.test(code)) {
      return hljs.highlight(code, options).value;
    }

    const marker = /^leanpub-(start|end)-(insert|delete)$/i;
    let change: "addition" | "deletion" | undefined;
    const changes: (typeof change)[] = [];
    const lines = code.split("\n").filter((line) => {
      const match = marker.exec(line.trim());
      if (!match) {
        changes.push(change);
        return true;
      }

      change = undefined;
      if (match[1].toLowerCase() === "start") {
        change = match[2].toLowerCase() === "insert" ? "addition" : "deletion";
      }
      return false;
    });

    const html = hljs.highlight(lines.join("\n"), options).value;
    if (!changes.some(Boolean)) {
      return html;
    }

    // Syntax spans may cross lines. Balance them inside each diff line so JSX
    // tags and multiline strings keep their highlighting across a marker.
    const scopes: string[] = [];
    return html
      .split("\n")
      .map((line, index) => {
        const openingTags = scopes.join("");
        for (const [tag] of line.matchAll(/<\/?span\b[^>]*>/g)) {
          if (tag === "</span>") {
            scopes.pop();
          } else {
            scopes.push(tag);
          }
        }
        const content = openingTags + line + "</span>".repeat(scopes.length);
        return changes[index]
          ? `<span class="hljs-${changes[index]}">${content}</span>`
          : content;
      })
      .join("\n");
  } catch (error) {
    console.error("Missing a known language for", code);
    console.error(error);
  }
}

export { highlight };
