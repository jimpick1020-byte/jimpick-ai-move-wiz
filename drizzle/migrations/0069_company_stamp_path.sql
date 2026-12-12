ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS stamp_path text;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_stamp_path_owner_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_stamp_path_owner_check
  CHECK (stamp_path IS NULL OR stamp_path LIKE (id::text || '/stamp_%'));