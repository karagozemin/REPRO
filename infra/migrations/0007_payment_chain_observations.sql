-- A confirmed transfer used to unlock work must have a matching immutable
-- mirror observation. This is a database guard, not proof of payer independence.
CREATE TABLE payment_chain_observations (
  transfer_id uuid PRIMARY KEY REFERENCES payment_transfers(id),
  network text NOT NULL CHECK (network = 'hedera:testnet'),
  asset text NOT NULL CHECK (asset = '0.0.0'),
  tx_id text NOT NULL CHECK (tx_id ~ '^[0-9]+\.[0-9]+\.[0-9]+-[0-9]+-[0-9]+$'),
  transfer_index integer NOT NULL CHECK (transfer_index >= 0),
  consensus_timestamp text NOT NULL CHECK (consensus_timestamp ~ '^[0-9]+\.[0-9]+$'),
  amount_atomic numeric(78,0) NOT NULL CHECK (amount_atomic > 0),
  payer text NOT NULL CHECK (payer ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  payee text NOT NULL CHECK (payee ~ '^[0-9]+\.[0-9]+\.[0-9]+$' AND payee <> payer),
  mirror_url text NOT NULL CHECK (mirror_url LIKE 'https://testnet.mirrornode.hedera.com/api/v1/transactions/%'),
  observed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(network,tx_id,transfer_index)
);

CREATE FUNCTION repro_payment_chain_observation_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'payment chain observations are append-only' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER payment_chain_observation_guard BEFORE UPDATE OR DELETE ON payment_chain_observations
FOR EACH ROW EXECUTE FUNCTION repro_payment_chain_observation_guard();

CREATE FUNCTION repro_observed_transfer_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM payment_chain_observations WHERE transfer_id=OLD.id) THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'observed transfer cannot be deleted' USING ERRCODE = '23514';
    END IF;
    IF NEW.job_id IS DISTINCT FROM OLD.job_id OR NEW.operation_id IS DISTINCT FROM OLD.operation_id OR
       NEW.direction IS DISTINCT FROM OLD.direction OR NEW.classification IS DISTINCT FROM OLD.classification OR
       NEW.network IS DISTINCT FROM OLD.network OR NEW.asset IS DISTINCT FROM OLD.asset OR
       NEW.amount_atomic IS DISTINCT FROM OLD.amount_atomic OR NEW.tx_id IS DISTINCT FROM OLD.tx_id OR
       NEW.transfer_index IS DISTINCT FROM OLD.transfer_index OR NEW.payer IS DISTINCT FROM OLD.payer OR
       NEW.payee IS DISTINCT FROM OLD.payee OR NEW.confirmation_state <> 'CONFIRMED' THEN
      RAISE EXCEPTION 'observed transfer identity cannot change' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER observed_transfer_guard BEFORE UPDATE OR DELETE ON payment_transfers
FOR EACH ROW EXECUTE FUNCTION repro_observed_transfer_guard();
