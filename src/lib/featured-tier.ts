import type { Provider } from "@/lib/types";

/** Kiemelési szint a listák sorrendjéhez: arany, kiemelt, ezüst, majd a többi. */
export const featuredTier = (f: Provider["featured"]) => (f === "gold" ? 3 : f === "teal" ? 2 : f === "silver" ? 1 : 0);
