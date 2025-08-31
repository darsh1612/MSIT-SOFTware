-- Create user roles enum
CREATE TYPE public.user_role AS ENUM ('smt', 'mi', 'dispatch', 'admin');

-- Create profiles table for user management
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  role user_role NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create SMT entries table
CREATE TABLE public.smt_entries (
  smt_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT NOT NULL,
  line_id TEXT NOT NULL,
  sent_quantity INTEGER NOT NULL CHECK (sent_quantity > 0),
  entry_date DATE NOT NULL,
  entered_by UUID NOT NULL REFERENCES public.profiles(user_id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on smt_entries
ALTER TABLE public.smt_entries ENABLE ROW LEVEL SECURITY;

-- Create MI entries table
CREATE TABLE public.mi_entries (
  mi_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  smt_id UUID NOT NULL REFERENCES public.smt_entries(smt_id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  received_quantity INTEGER NOT NULL CHECK (received_quantity >= 0),
  sent_quantity INTEGER CHECK (sent_quantity >= 0),
  entry_date DATE NOT NULL,
  entered_by UUID NOT NULL REFERENCES public.profiles(user_id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on mi_entries
ALTER TABLE public.mi_entries ENABLE ROW LEVEL SECURITY;

-- Create Dispatch entries table
CREATE TABLE public.dispatch_entries (
  dispatch_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mi_id UUID NOT NULL REFERENCES public.mi_entries(mi_id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  received_quantity INTEGER NOT NULL CHECK (received_quantity >= 0),
  final_quantity INTEGER CHECK (final_quantity >= 0),
  entry_date DATE NOT NULL,
  entered_by UUID NOT NULL REFERENCES public.profiles(user_id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on dispatch_entries
ALTER TABLE public.dispatch_entries ENABLE ROW LEVEL SECURITY;

-- Create indexes for better performance
CREATE INDEX idx_smt_entries_product_date ON public.smt_entries(product_id, entry_date);
CREATE INDEX idx_smt_entries_entered_by ON public.smt_entries(entered_by);
CREATE INDEX idx_mi_entries_smt_id ON public.mi_entries(smt_id);
CREATE INDEX idx_mi_entries_entered_by ON public.mi_entries(entered_by);
CREATE INDEX idx_dispatch_entries_mi_id ON public.dispatch_entries(mi_id);
CREATE INDEX idx_dispatch_entries_entered_by ON public.dispatch_entries(entered_by);

-- Create function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_smt_entries_updated_at
  BEFORE UPDATE ON public.smt_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_mi_entries_updated_at
  BEFORE UPDATE ON public.mi_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_dispatch_entries_updated_at
  BEFORE UPDATE ON public.dispatch_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for SMT entries
CREATE POLICY "SMT users can insert their own entries"
  ON public.smt_entries
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'smt') AND auth.uid() = entered_by);

CREATE POLICY "SMT users can view their own entries"
  ON public.smt_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'smt') AND auth.uid() = entered_by);

CREATE POLICY "MI users can view SMT entries"
  ON public.smt_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'mi'));

CREATE POLICY "Admin can view all SMT entries"
  ON public.smt_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for MI entries
CREATE POLICY "MI users can insert their own entries"
  ON public.mi_entries
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'mi') AND auth.uid() = entered_by);

CREATE POLICY "MI users can view their own entries"
  ON public.mi_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'mi') AND auth.uid() = entered_by);

CREATE POLICY "MI users can update their own entries"
  ON public.mi_entries
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'mi') AND auth.uid() = entered_by);

CREATE POLICY "Dispatch users can view MI entries"
  ON public.mi_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'dispatch'));

CREATE POLICY "Admin can view all MI entries"
  ON public.mi_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Dispatch entries
CREATE POLICY "Dispatch users can insert their own entries"
  ON public.dispatch_entries
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'dispatch') AND auth.uid() = entered_by);

CREATE POLICY "Dispatch users can view their own entries"
  ON public.dispatch_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'dispatch') AND auth.uid() = entered_by);

CREATE POLICY "Dispatch users can update their own entries"
  ON public.dispatch_entries
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'dispatch') AND auth.uid() = entered_by);

CREATE POLICY "Admin can view all dispatch entries"
  ON public.dispatch_entries
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username, role, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    'smt'::user_role, -- Default role, can be changed by admin
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$;

-- Trigger to automatically create profile when user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();