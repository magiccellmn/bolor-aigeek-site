// club.aigeek.mn is a second address of this Pages project. On that host the club page
// (public/club/) is served at the root; every other host is left untouched.
const CLUB_HOST = "club.aigeek.mn";
const MAIN_SITE = "https://bolor.aigeek.mn";

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (url.hostname !== CLUB_HOST) return next();

  const path = url.pathname;
  if (path === "/") {
    return env.ASSETS.fetch(new Request(new URL("/club/", url), request));
  }
  if (path === "/club" || path === "/club/" || path === "/club/index.html") {
    return Response.redirect(new URL("/" + url.search, url).toString(), 301);
  }
  // The page's own files, and the shared photo and background script.
  if (path.startsWith("/club/") || path.startsWith("/img/") || path.startsWith("/js/") || path === "/robots.txt") {
    return next();
  }
  // Anything else belongs to the personal site.
  return Response.redirect(MAIN_SITE + path + url.search, 302);
}
