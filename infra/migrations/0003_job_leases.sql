ALTER TABLE jobs ADD COLUMN lease_generation bigint NOT NULL DEFAULT 0 CHECK (lease_generation >= 0);
ALTER TABLE jobs ADD CONSTRAINT jobs_lease_pair CHECK ((lease_owner IS NULL) = (lease_until IS NULL));

CREATE TABLE job_events (
  job_id uuid NOT NULL REFERENCES jobs(id),
  seq bigint NOT NULL CHECK (seq > 0),
  event_type text NOT NULL CHECK (event_type IN ('RUN_STARTED', 'LEASE_RECOVERED')),
  lease_generation bigint NOT NULL CHECK (lease_generation > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_id, seq)
);

CREATE FUNCTION repro_job_event_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'job events are append-only' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER job_event_immutable BEFORE UPDATE OR DELETE ON job_events
FOR EACH ROW EXECUTE FUNCTION repro_job_event_immutable();
