CREATE TABLE public.catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('garment','design','color','fit','closure','size','category')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  category text,
  hex text,
  image_url text,
  back_image_url text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.catalog_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.catalog_items TO authenticated;
GRANT ALL ON public.catalog_items TO service_role;
ALTER TABLE public.catalog_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active catalog" ON public.catalog_items FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins insert catalog" ON public.catalog_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update catalog" ON public.catalog_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete catalog" ON public.catalog_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.design_requests
  ADD COLUMN custom_color text,
  ADD COLUMN notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  ADD COLUMN reference_image_path text;

CREATE POLICY "Anyone reads catalog files" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'catalog');
CREATE POLICY "Admins upload catalog files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'catalog' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete catalog files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'catalog' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Anyone uploads references" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'references');
CREATE POLICY "Admins read references" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'references' AND public.has_role(auth.uid(),'admin'));