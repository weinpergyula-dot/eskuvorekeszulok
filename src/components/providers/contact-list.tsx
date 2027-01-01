"use client";

import { useEffect, useState } from "react";
import { Globe, Mail, Phone } from "lucide-react";
import { MaskedContact, useIsLoggedIn } from "@/components/providers/masked-contact";
import { WebsiteLink } from "@/components/providers/website-link";

type Field = "phone" | "email" | "website";
/** Melyik elérhetőséget adta meg a szolgáltató; maguk az értékek nincsenek az oldalban. */
export type ContactFields = Record<Field, boolean>;
type Contacts = Record<Field, string | null>;

const ICON_CLS = "h-4 w-4 text-[#84AAA6]";
const LINK_CLS = "text-base text-gray-900 hover:text-[#84AAA6] break-all cursor-pointer";

/* `maskLength`: az elmosott kitöltés hossza, nem az érték valódi hossza. */
const ROWS: { field: Field; icon: React.ReactNode; maskLength: number; link: (v: string) => React.ReactNode }[] = [
  { field: "phone", icon: <Phone className={ICON_CLS} />, maskLength: 12, link: (v) => <a href={`tel:${v}`} className={LINK_CLS}>{v}</a> },
  { field: "email", icon: <Mail className={ICON_CLS} />, maskLength: 18, link: (v) => <a href={`mailto:${v}`} className={LINK_CLS}>{v}</a> },
  /* Weboldal: egy sorban, a vége kipontozva; Instagram/Facebook névvel. */
  { field: "website", icon: <Globe className={ICON_CLS} />, maskLength: 16, link: (v) => <WebsiteLink value={v} className="min-w-0 truncate text-base text-gray-900 hover:text-[#84AAA6] cursor-pointer" /> },
];

/** A szolgáltató elérhetőségei. Az értékeket csak bejelentkezve kéri le a
    kiszolgálótól; kijelentkezve takarva látszanak. */
export function ContactList({ providerId, fields }: { providerId: string; fields: ContactFields }) {
  const loggedIn = useIsLoggedIn();
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!loggedIn) return;
    const ctrl = new AbortController();
    fetch(`/api/providers/${providerId}/contact`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Contacts>) : Promise.reject(new Error(String(r.status)))))
      .then(setContacts)
      .catch(() => { if (!ctrl.signal.aborted) setFailed(true); });
    return () => ctrl.abort();
  }, [loggedIn, providerId, attempt]);

  if (loggedIn && failed) {
    return (
      <p className="text-base text-gray-700">
        Az elérhetőségeket most nem sikerült betölteni.{" "}
        <button
          type="button"
          onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}
          className="cursor-pointer font-semibold text-[#4A726E] underline underline-offset-2"
        >
          Újra
        </button>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {ROWS.filter(({ field }) => fields[field]).map(({ field, icon, maskLength, link }) => {
        const value = contacts?.[field];
        return (
          <div key={field} className="flex min-w-0 items-center gap-3">
            <span className="shrink-0">{icon}</span>
            <MaskedContact value={"x".repeat(maskLength)} fullyHidden>
              {value ? link(value) : contacts ? null : (
                <span role="status" aria-label="Betöltés…" className="h-4 w-40 animate-pulse rounded bg-gray-200" />
              )}
            </MaskedContact>
          </div>
        );
      })}
    </div>
  );
}
