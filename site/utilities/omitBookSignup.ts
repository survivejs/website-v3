// These standalone bullets come from the externally maintained book manuscripts.
const signupBullets = new Set([
  "* [Mailing list](http://eepurl.com/bth1v5)",
  "- Join the [mailing list](https://eepurl.com/bth1v5) for occasional updates.",
  "- Join the [mailing list](https://buttondown.email/SurviveJS) for occasional updates.",
]);

export function omitBookSignup(markdown: string) {
  return markdown
    .split("\n")
    .filter((line) => !signupBullets.has(line.trim()))
    .join("\n");
}
