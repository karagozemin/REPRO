-- Bind each persisted customer quote to one signed provider offer and a
-- distinct REPRO treasury target. Existing production quote table is empty.
ALTER TABLE quotes
  ADD COLUMN provider_name text NOT NULL,
  ADD COLUMN provider_quote_id uuid NOT NULL,
  ADD COLUMN provider_quote_hash char(71) NOT NULL CHECK (provider_quote_hash ~ '^sha256:[0-9a-f]{64}$'),
  ADD COLUMN payload_hash char(71) NOT NULL UNIQUE CHECK (payload_hash ~ '^sha256:[0-9a-f]{64}$'),
  ADD COLUMN signer_public_key text NOT NULL,
  ADD COLUMN pay_to text NOT NULL CHECK (pay_to ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  ADD COLUMN provider_pay_to text NOT NULL CHECK (provider_pay_to ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  ADD COLUMN issued_at timestamptz NOT NULL,
  ADD COLUMN refund_policy text NOT NULL CHECK (refund_policy = 'FULL_REFUND_IF_NO_VALID_RECEIPT'),
  ADD CONSTRAINT quote_distinct_payment_targets CHECK (pay_to <> provider_pay_to),
  ADD CONSTRAINT quote_validity_window CHECK (expires_at > issued_at AND expires_at <= issued_at + interval '5 minutes'),
  ADD CONSTRAINT quote_provider_offer_once UNIQUE (provider_name, provider_quote_id);

CREATE FUNCTION repro_customer_quote_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'customer quotes are append-only' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER customer_quote_immutable BEFORE UPDATE OR DELETE ON quotes
FOR EACH ROW EXECUTE FUNCTION repro_customer_quote_immutable();
