-- Proposed PostgreSQL foundation. Not applied until a DATABASE_URL and migration runner are configured.
-- Monetary values are atomic-unit integers; never combine assets in one balance.
CREATE TABLE policy_versions (
  version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rules jsonb NOT NULL,
  actor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE job_specs (
  id uuid PRIMARY KEY,
  repository text NOT NULL,
  commit_sha char(40) NOT NULL CHECK (commit_sha ~ '^[0-9a-f]{40}$'),
  runtime_image_digest text NOT NULL,
  profile_id text NOT NULL,
  selector text NOT NULL,
  normalized_parameters jsonb NOT NULL,
  spec_hash char(71) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE quotes (
  id uuid PRIMARY KEY,
  spec_id uuid NOT NULL REFERENCES job_specs(id),
  policy_version bigint NOT NULL REFERENCES policy_versions(version),
  network text NOT NULL,
  asset text NOT NULL,
  price_atomic numeric(78,0) NOT NULL CHECK (price_atomic > 0),
  estimated_cost_atomic numeric(78,0) NOT NULL CHECK (estimated_cost_atomic >= 0),
  max_spend_atomic numeric(78,0) NOT NULL CHECK (max_spend_atomic >= 0),
  expires_at timestamptz NOT NULL,
  signed_payload jsonb NOT NULL,
  signature text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE jobs (
  id uuid PRIMARY KEY,
  quote_id uuid NOT NULL UNIQUE REFERENCES quotes(id),
  state text NOT NULL,
  execution_verdict text,
  delivery_status text NOT NULL,
  payment_status text NOT NULL,
  anchor_status text NOT NULL,
  refund_status text NOT NULL,
  lease_owner text,
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_claimable_idx ON jobs(state, lease_until) WHERE state IN ('QUEUED','RUNNING','VERIFYING','ATTESTING','ANCHOR_PENDING');
CREATE TABLE payment_transfers (
  id uuid PRIMARY KEY,
  job_id uuid REFERENCES jobs(id),
  operation_id text NOT NULL UNIQUE,
  direction text NOT NULL CHECK (direction IN ('IN','OUT')),
  classification text NOT NULL,
  network text NOT NULL,
  asset text NOT NULL,
  amount_atomic numeric(78,0) NOT NULL CHECK (amount_atomic > 0),
  tx_id text,
  transfer_index integer,
  confirmation_state text NOT NULL,
  payer text,
  payee text,
  observed_at timestamptz,
  UNIQUE(network, tx_id, transfer_index)
);
CREATE TABLE reservations (
  id uuid PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES jobs(id),
  network text NOT NULL,
  asset text NOT NULL,
  amount_atomic numeric(78,0) NOT NULL CHECK (amount_atomic >= 0),
  status text NOT NULL,
  policy_version bigint NOT NULL REFERENCES policy_versions(version),
  expires_at timestamptz NOT NULL
);
CREATE UNIQUE INDEX reservations_active_job_idx ON reservations(job_id) WHERE status = 'ACTIVE';
CREATE TABLE journal_batches (
  id uuid PRIMARY KEY,
  operation_id text NOT NULL UNIQUE,
  network text NOT NULL,
  asset text NOT NULL,
  source_payment_id uuid REFERENCES payment_transfers(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE journal_postings (
  batch_id uuid NOT NULL REFERENCES journal_batches(id),
  line_no integer NOT NULL,
  account text NOT NULL,
  amount_atomic numeric(78,0) NOT NULL,
  PRIMARY KEY(batch_id, line_no)
);
-- Application transaction must check SUM(amount_atomic)=0 before commit; add a deferred constraint trigger before production use.
CREATE TABLE receipts (
  id uuid PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES jobs(id),
  version integer NOT NULL,
  payload jsonb NOT NULL,
  payload_hash char(71) NOT NULL,
  signature text NOT NULL,
  signer_key_id text NOT NULL,
  anchor jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(job_id, version)
);
CREATE TABLE outbox_events (
  id uuid PRIMARY KEY,
  aggregate_id uuid NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outbox_pending_idx ON outbox_events(created_at) WHERE delivered_at IS NULL;
CREATE TABLE audit_events (
  id uuid PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL,
  resource_id text NOT NULL,
  details_digest text NOT NULL,
  correlation_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
