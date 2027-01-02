/** Egy mért oldal megnyitását vagy egy mért videó elindítását jelzi a
    szervernek. A `path` a tracked-paths.ts zárt listájából való. */
export function trackVisit(path: string) {
  fetch("/api/track/visit", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  }).catch(() => {});
}
