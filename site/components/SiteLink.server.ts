import type { GlobalUtilities } from "gustwind";
import { urlJoin } from "../utilities/urlJoin.ts";

const init: GlobalUtilities["init"] = function init(
  { matchRoute, url: currentUrl },
) {
  function isActive(href: string, url: string) {
    if (!url) {
      return;
    }

    if (href === "/") {
      return href === url;
    }

    return url.startsWith(href);
  }

  function isExternal(url?: string) {
    return url?.startsWith("http");
  }

  function validateUrl(url: string) {
    if (!url) {
      // TODO: Figure out why these can exist (parsing problem?)
      // console.warn(`${currentUrl} has a link without a target`);
      return;
    }

    // TODO: This would be a good spot to check the url doesn't 404
    // To keep this fast, some kind of local, time-based cache would
    // be good to have to avoid hitting the urls all the time.
    if (url.startsWith("http")) {
      return url;
    }

    const [urlRoot, anchor] = url.split("#");

    if (urlRoot === "/") {
      return url;
    }

    // Some links can have a relative form (i.e., ../foobar) so
    // they have to be resolved into something that can be matched
    // easily.
    const resolvedUrl = resolveUrl(currentUrl, urlRoot);

    return `${resolvedUrl}${anchor ? "#" + anchor : ""}`;

    // TODO: Find ways to speed this up as now it takes too much time
    // and effort to match.
    // TODO: Should matchRoute strip #?
    // TODO: Should matchRoute be able to deal with relative links?
    /*
    if (await matchRoute(resolvedUrl)) {
      return `/${resolvedUrl}${anchor ? "#" + anchor : "/"}`;
    }

    throw new Error(
      `Failed to find matching url for "${url}"`,
    );
    */
  }

  return { isExternal, isActive, validateUrl };
};

function resolveUrl(root: string, fragment: string) {
  if (!root) {
    return fragment;
  }

  if (fragment === "../") {
    const parts = root.split("/").filter(Boolean).slice(0, -1);

    return "/" + parts.join("/") + "/";
  }

  if (fragment.startsWith("../")) {
    const parts = root.split("/").filter(Boolean).slice(0, -1);

    return "/" + parts.join("/") + "/" + fragment.slice(3);
  }

  if (fragment.startsWith("/")) {
    return fragment;
  }

  return urlJoin(root, fragment, "/");
}

export { init };
