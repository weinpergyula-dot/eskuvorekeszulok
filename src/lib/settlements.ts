/** Település a térképes kereséshez; x, y a térkép SVG-koordinátái. */
export interface Settlement {
  name: string;
  county: string;
  x: number;
  y: number;
}

let cache: Promise<Settlement[]> | null = null;

/**
 * Az összes magyar település és a nagyobb településrészek, a legnépesebbek
 * elöl. Forrás: Wikidata (@geomelon/hungary, CC0). Csak akkor töltődik le,
 * amikor a látogató tényleg keresni kezd.
 */
export function loadSettlements(): Promise<Settlement[]> {
  cache ??= import("./settlements.json")
    .then(({ default: data }) =>
      (data.settlements as [string, number, number, number][]).map(([name, c, x, y]) => ({ name, county: data.counties[c], x, y })),
    )
    .catch((e) => {
      cache = null; // a következő próbálkozás újratölti
      throw e;
    });
  return cache;
}

/** Kisbetűs, ékezet nélküli alak („Győr” → „gyor”). */
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Pontos egyezés, majd a névkezdetek, végül a név belsejében lévő találatok. */
export function searchSettlements(all: Settlement[], query: string, limit = 8): Settlement[] {
  const q = normalize(query);
  if (!q) return [];
  const groups: Settlement[][] = [[], [], []];
  for (const s of all) {
    const at = normalize(s.name).indexOf(q);
    if (at < 0) continue;
    groups[at > 0 ? 2 : s.name.length === q.length ? 0 : 1].push(s);
  }
  return groups.flat().slice(0, limit);
}
