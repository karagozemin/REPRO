-- Operator-approved, read-only repository observations. A staged admission is
-- neither a payable quote nor authority to execute the repository.
CREATE TABLE repository_admissions (
  id uuid PRIMARY KEY,
  repository text NOT NULL,
  commit_sha char(40) NOT NULL CHECK (commit_sha ~ '^[0-9a-f]{40}$'),
  tree_sha char(40) NOT NULL CHECK (tree_sha ~ '^[0-9a-f]{40}$'),
  profile_id text NOT NULL CHECK (profile_id = 'node-builtin-test-v1'),
  selector text NOT NULL,
  spec_hash char(71) NOT NULL UNIQUE CHECK (spec_hash ~ '^sha256:[0-9a-f]{64}$'),
  source_bytes integer NOT NULL CHECK (source_bytes BETWEEN 1 AND 20000000),
  file_count integer NOT NULL CHECK (file_count BETWEEN 1 AND 1500),
  e2b_template_id text NOT NULL,
  e2b_template_build_id text NOT NULL,
  execution_enabled boolean NOT NULL DEFAULT false CHECK (execution_enabled = false),
  payment_enabled boolean NOT NULL DEFAULT false CHECK (payment_enabled = false),
  observed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION repro_repository_admission_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'repository admissions are immutable' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER repository_admission_guard BEFORE UPDATE OR DELETE ON repository_admissions
FOR EACH ROW EXECUTE FUNCTION repro_repository_admission_guard();
