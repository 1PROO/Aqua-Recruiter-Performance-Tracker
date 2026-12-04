/* Aqua Recruiter Performance Tracker — Minimal Safe Pass-Through Service Worker */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Never intercept cross-origin, Supabase, auth, API, or Next.js RSC requests.
  if (
    url.origin !== self.location.origin ||
    url.hostname.includes("supabase") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/auth/") ||
    url.searchParams.has("_rsc") ||
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-State-Tree") !== null
  ) {
    return;
  }

  // Network-only pass-through: satisfies PWA installability without caching sensitive responses.
  event.respondWith(fetch(request));
});
