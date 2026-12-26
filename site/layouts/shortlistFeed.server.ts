import { editions, feed } from "../utilities/shortlist.ts";

export function init() {
  return {
    shortlistFeed(this: {
      context: { issues: ReturnType<typeof editions>; meta: { url: string } };
    }) {
      return feed(this.context.issues, this.context.meta.url);
    },
  };
}
