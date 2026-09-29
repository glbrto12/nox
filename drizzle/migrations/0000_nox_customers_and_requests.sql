-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can read own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Customers
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.customers TO anon, authenticated;
GRANT SELECT, UPDATE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create a customer"
ON public.customers FOR INSERT TO anon, authenticated
WITH CHECK (char_length(name) BETWEEN 1 AND 120);

CREATE POLICY "Admins can read customers"
ON public.customers FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update customers"
ON public.customers FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Design requests
CREATE TABLE public.design_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  hoodie_type text NOT NULL,
  fit text NOT NULL,
  closure text NOT NULL,
  pocket text NOT NULL,
  hood text NOT NULL,
  color text NOT NULL,
  design text NOT NULL,
  design_category text,
  placement text NOT NULL,
  size text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  saved_only boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.design_requests TO anon, authenticated;
GRANT SELECT, UPDATE ON public.design_requests TO authenticated;
GRANT ALL ON public.design_requests TO service_role;
ALTER TABLE public.design_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create a design request"
ON public.design_requests FOR INSERT TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admins can read design requests"
ON public.design_requests FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update design requests"
ON public.design_requests FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_design_requests_created_at ON public.design_requests (created_at DESC);
