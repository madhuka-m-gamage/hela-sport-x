-- Fix a typo in one listing's web address: "mlaith" -> "malith".
-- The website sends the old address to the new one automatically
-- (see renamedSlugs in app/directory/[slug]/page.tsx).
update public.directory_listings
set slug = 'malith-de-silva-1900db'
where slug = 'mlaith-de-silva-1900db';
