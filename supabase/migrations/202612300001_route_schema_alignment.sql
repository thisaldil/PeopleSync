ALTER TABLE public.company_policies
  ADD COLUMN IF NOT EXISTS policy_title text,
  ADD COLUMN IF NOT EXISTS policy_description text,
  ADD COLUMN IF NOT EXISTS policy_type text,
  ADD COLUMN IF NOT EXISTS policy_level text,
  ADD COLUMN IF NOT EXISTS effective_date date,
  ADD COLUMN IF NOT EXISTS last_updated_date date,
  ADD COLUMN IF NOT EXISTS created_by text,
  ADD COLUMN IF NOT EXISTS approval_status text,
  ADD COLUMN IF NOT EXISTS attachments text,
  ADD COLUMN IF NOT EXISTS is_active smallint NOT NULL DEFAULT 1;

ALTER TABLE public.teammembers
  ADD COLUMN IF NOT EXISTS performance numeric(12,2),
  ADD COLUMN IF NOT EXISTS taskcompleted numeric(12,2);

ALTER TABLE public.allocatedresources
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Not returned',
  ADD COLUMN IF NOT EXISTS alert text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.allocatedtraining
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
