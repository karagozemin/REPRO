-- Policy revisions and their audit trail are append-only. Application-level
-- schema validation and a separate signing boundary remain required.
CREATE FUNCTION repro_policy_version_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'policy versions are append-only' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER policy_version_immutable BEFORE UPDATE OR DELETE ON policy_versions
FOR EACH ROW EXECUTE FUNCTION repro_policy_version_immutable();

CREATE FUNCTION repro_audit_event_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit events are append-only' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER audit_event_immutable BEFORE UPDATE OR DELETE ON audit_events
FOR EACH ROW EXECUTE FUNCTION repro_audit_event_immutable();
