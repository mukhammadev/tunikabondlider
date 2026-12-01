-- =====================================================================
-- TUNIKABOND LIDER - PRODUCTION SECURITY LOCKDOWN & STORAGE SETUP
-- Run this in Supabase SQL Editor AFTER setting SUPABASE_SERVICE_ROLE_KEY
-- in Vercel Dashboard -> Project Settings -> Environment Variables.
-- =====================================================================

-- 1. Create public `media` Storage bucket for uploaded JPEG images (optional CDN)
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read media" ON storage.objects;
DROP POLICY IF EXISTS "Allow upload media" ON storage.objects;
CREATE POLICY "Public read media" ON storage.objects FOR SELECT USING (bucket_id = 'media');
CREATE POLICY "Allow upload media" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'media');

-- 2. Lock down `admins`: zero public anon access (managed exclusively via /api/auth + service_role)
DROP POLICY IF EXISTS "Allow all for admins" ON public.admins;

-- 3. Lock down `leads`: visitors can INSERT only (cannot read customer phone numbers or edit/delete)
DROP POLICY IF EXISTS "Allow all for leads" ON public.leads;
DROP POLICY IF EXISTS "Public insert leads" ON public.leads;
CREATE POLICY "Public insert leads" ON public.leads FOR INSERT WITH CHECK (true);

-- 4. Lock down `reviews`: visitors can SELECT and INSERT only (only Admin via /api/reviews can DELETE)
DROP POLICY IF EXISTS "Allow all for reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public read reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public insert reviews" ON public.reviews;
CREATE POLICY "Public read reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Public insert reviews" ON public.reviews FOR INSERT WITH CHECK (true);

-- 5. Lock down catalog tables: visitors can SELECT only (mutations via authenticated /api/cms)
DROP POLICY IF EXISTS "Allow all for products" ON public.products;
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow all for portfolio" ON public.portfolio;
DROP POLICY IF EXISTS "Public read portfolio" ON public.portfolio;
CREATE POLICY "Public read portfolio" ON public.portfolio FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow all for team" ON public.team;
DROP POLICY IF EXISTS "Public read team" ON public.team;
CREATE POLICY "Public read team" ON public.team FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow all for swatches" ON public.swatches;
DROP POLICY IF EXISTS "Public read swatches" ON public.swatches;
CREATE POLICY "Public read swatches" ON public.swatches FOR SELECT USING (true);
