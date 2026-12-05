-- Replay protection for signed provider results. The accepting job transition
-- must use the same database transaction as this claim.
CREATE TABLE provider_result_claims (
  provider_name text NOT NULL,
  result_id uuid NOT NULL,
  quote_id uuid NOT NULL,
  job_spec_hash char(71) NOT NULL CHECK (job_spec_hash ~ '^sha256:[0-9a-f]{64}$'),
  payload_hash char(71) NOT NULL CHECK (payload_hash ~ '^sha256:[0-9a-f]{64}$'),
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider_name, result_id),
  UNIQUE (provider_name, quote_id)
);

CREATE FUNCTION repro_provider_claim_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'provider result claims are append-only' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER provider_claim_immutable BEFORE UPDATE OR DELETE ON provider_result_claims
FOR EACH ROW EXECUTE FUNCTION repro_provider_claim_immutable();
