// club.aigeek.mn is a second address of this Pages project. On that host the club page
// (public/club/) is served at the root; every other host is left untouched.
// aigeek.mn is a third address: on that host the hub page (public/aigeek/) is served at the root.
const CLUB_HOST = "club.aigeek.mn";
const HUB_HOSTS = ["aigeek.mn", "www.aigeek.mn"];
const MAIN_SITE = "https://bolor.aigeek.mn";

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (HUB_HOSTS.includes(url.hostname)) return hub(url, request, next, env);
  if (url.hostname !== CLUB_HOST) return next();

  const path = url.pathname;
  if (path === "/") {
    return env.ASSETS.fetch(new Request(new URL("/club/", url), request));
  }
  if (path === "/club" || path === "/club/" || path === "/club/index.html") {
    return Response.redirect(new URL("/" + url.search, url).toString(), 301);
  }
  // The page's own files, and the shared photo and background script.
  if (path.startsWith("/club/") || path.startsWith("/img/") || path.startsWith("/js/") || path.startsWith("/shared/") || path === "/robots.txt") {
    return next();
  }
  // Anything else belongs to the personal site.
  return Response.redirect(MAIN_SITE + path + url.search, 302);
}

function hub(url, request, next, env) {
  const path = url.pathname;
  if (url.hostname === "www.aigeek.mn") {
    return Response.redirect("https://aigeek.mn" + path + url.search, 301);
  }
  if (path === "/") {
    return env.ASSETS.fetch(new Request(new URL("/aigeek/", url), request));
  }
  if (path === "/aigeek" || path === "/aigeek/" || path === "/aigeek/index.html") {
    return Response.redirect(new URL("/" + url.search, url).toString(), 301);
  }
  // The hub page's own files and the shared strip.
  if (path.startsWith("/aigeek/") || path.startsWith("/shared/")) {
    return next();
  }
  // The club page keeps its own address; anything else belongs to the personal site.
  return Response.redirect(MAIN_SITE + path + url.search, 302);
}
