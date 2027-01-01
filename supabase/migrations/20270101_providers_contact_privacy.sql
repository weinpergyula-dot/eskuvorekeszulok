-- A szolgáltatók elérhetőségei (e-mail, telefon, weboldal) bejelentkezés
-- nélkül ne legyenek lekérdezhetők az adatbázisból. A sorokat továbbra is az
-- RLS szűri; itt az oszlopokat korlátozzuk: az anon szerepkör csak azt
-- olvashatja, ami a lábléc kategórialistájához kell.
--
-- Új oszlopot az anon nem lát automatikusan; ha kijelentkezve, közvetlenül az
-- adatbázisból kell, itt külön engedélyezni kell. A weboldal listái és a
-- profiloldal a kiszolgálón, service_role-lal olvasnak, rájuk ez nem hat.

begin;

revoke select on public.providers from public, anon;
grant select (id, categories, approval_status, active) on public.providers to anon;

-- Változatlan: a bejelentkezett felhasználók és a kiszolgáló hozzáférése.
grant select, insert, update, delete on public.providers to authenticated;
grant select, insert, update, delete on public.providers to service_role;

commit;

-- Visszavonás, ha szükséges:
-- grant select on public.providers to anon;
