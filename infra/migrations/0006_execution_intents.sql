-- One external execution intent per paid job. The idempotency key is stable
-- across worker leases and is passed to E2B Sandbox.create by the future worker.
CREATE TABLE execution_intents (
  job_id uuid PRIMARY KEY REFERENCES jobs(id),
  operation_id uuid NOT NULL UNIQUE,
  idempotency_key text NOT NULL UNIQUE CHECK (idempotency_key ~ '^[a-z0-9-]{1,255}$'),
  template_id text NOT NULL CHECK (length(template_id) BETWEEN 1 AND 128),
  template_build_id text NOT NULL CHECK (length(template_build_id) BETWEEN 1 AND 128),
  state text NOT NULL CHECK (state IN ('RESERVED','SANDBOX_CREATED','COMMAND_STARTED','COMPLETED')),
  sandbox_id text UNIQUE,
  result_digest char(71),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((state = 'RESERVED' AND sandbox_id IS NULL AND result_digest IS NULL)
      OR (state IN ('SANDBOX_CREATED','COMMAND_STARTED') AND sandbox_id IS NOT NULL AND result_digest IS NULL)
      OR (state = 'COMPLETED' AND sandbox_id IS NOT NULL AND result_digest ~ '^sha256:[0-9a-f]{64}$'))
);

CREATE FUNCTION repro_execution_intent_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'execution intents cannot be deleted' USING ERRCODE = '23514';
  END IF;
  IF NEW.job_id <> OLD.job_id OR NEW.operation_id <> OLD.operation_id OR
     NEW.idempotency_key <> OLD.idempotency_key OR NEW.template_id <> OLD.template_id OR
     NEW.template_build_id <> OLD.template_build_id OR
     (OLD.sandbox_id IS NOT NULL AND NEW.sandbox_id IS DISTINCT FROM OLD.sandbox_id) OR
     (OLD.result_digest IS NOT NULL AND NEW.result_digest IS DISTINCT FROM OLD.result_digest) OR
     NOT ((OLD.state = 'RESERVED' AND NEW.state = 'SANDBOX_CREATED') OR
          (OLD.state = 'SANDBOX_CREATED' AND NEW.state = 'COMMAND_STARTED') OR
          (OLD.state = 'COMMAND_STARTED' AND NEW.state = 'COMPLETED')) THEN
    RAISE EXCEPTION 'execution intent transition denied' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER execution_intent_guard BEFORE UPDATE OR DELETE ON execution_intents
FOR EACH ROW EXECUTE FUNCTION repro_execution_intent_guard();
