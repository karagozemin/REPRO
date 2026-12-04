-- Each journal batch is finalized and balanced within the inserting transaction.
-- Corrections require a new reversing batch; finalized rows are immutable.
ALTER TABLE journal_batches ADD COLUMN finalized_at timestamptz;
ALTER TABLE journal_postings ADD CONSTRAINT journal_posting_nonzero CHECK (amount_atomic <> 0);

CREATE FUNCTION repro_journal_batch_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'journal batches are append-only' USING ERRCODE = '23514';
  END IF;
  IF OLD.finalized_at IS NOT NULL OR NEW.finalized_at IS NULL
     OR (to_jsonb(NEW) - 'finalized_at') IS DISTINCT FROM (to_jsonb(OLD) - 'finalized_at') THEN
    RAISE EXCEPTION 'journal batch may only be finalized once' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER journal_batch_guard BEFORE UPDATE OR DELETE ON journal_batches
FOR EACH ROW EXECUTE FUNCTION repro_journal_batch_guard();

CREATE FUNCTION repro_journal_posting_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_finalized_at timestamptz;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'journal postings are append-only' USING ERRCODE = '23514';
  END IF;
  SELECT finalized_at INTO parent_finalized_at FROM journal_batches WHERE id = NEW.batch_id FOR UPDATE;
  IF NOT FOUND OR parent_finalized_at IS NOT NULL THEN
    RAISE EXCEPTION 'journal batch is absent or finalized' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER journal_posting_guard BEFORE INSERT OR UPDATE OR DELETE ON journal_postings
FOR EACH ROW EXECUTE FUNCTION repro_journal_posting_guard();

CREATE FUNCTION repro_assert_journal_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE current_finalized_at timestamptz;
DECLARE posting_count bigint;
DECLARE total numeric;
BEGIN
  SELECT finalized_at INTO current_finalized_at FROM journal_batches WHERE id = NEW.id;
  SELECT count(*), coalesce(sum(amount_atomic), 0) INTO posting_count, total
    FROM journal_postings WHERE batch_id = NEW.id;
  IF current_finalized_at IS NULL OR posting_count < 2 OR total <> 0 THEN
    RAISE EXCEPTION 'journal batch must be finalized with balanced nonzero postings' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER journal_batch_balanced AFTER INSERT OR UPDATE ON journal_batches
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION repro_assert_journal_balanced();
