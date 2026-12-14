CREATE OR REPLACE FUNCTION public.purge_owner_deleted_intake_request(p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  r public.intake_requests%ROWTYPE;
  owner_id uuid:=auth.uid();
  protected_record boolean;
  shared_request boolean;
  removed_drafts integer:=0;
BEGIN
  IF owner_id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','no_auth'); END IF;
  IF p_request_id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text||':intake:'||p_request_id::text,0));
  SELECT * INTO r FROM public.intake_requests WHERE id=p_request_id AND company_id=owner_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
  IF r.deleted_at IS NULL OR r.status IS DISTINCT FROM 'cancelled' THEN RETURN jsonb_build_object('ok',false,'reason','not_deleted'); END IF;
  IF r.estimate_completed_at IS NOT NULL OR r.visit_completed_at IS NOT NULL
    OR public.has_confirmed_calendar_deposit(owner_id,r.estimate_id)
    OR (r.source_estimate_id IS NOT NULL AND public.has_confirmed_calendar_deposit(owner_id,r.source_estimate_id)) THEN
    RETURN jsonb_build_object('ok',false,'reason','protected');
  END IF;
  SELECT EXISTS(
    SELECT 1 FROM public.estimate_terms t
    WHERE t.user_id=owner_id AND t.estimate_id IN (r.estimate_id,r.source_estimate_id)
  ) OR EXISTS(
    SELECT 1 FROM public.deposit_records d
    WHERE d.user_id=owner_id AND d.estimate_id IN (r.estimate_id,r.source_estimate_id)
  ) INTO protected_record;
  IF protected_record THEN RETURN jsonb_build_object('ok',false,'reason','formal_preserved'); END IF;
  SELECT EXISTS(
    SELECT 1 FROM public.intake_requests other
    WHERE other.company_id=owner_id AND other.id<>r.id
      AND other.estimate_id IN (r.estimate_id,r.source_estimate_id)
  ) INTO shared_request;
  IF shared_request THEN RETURN jsonb_build_object('ok',false,'reason','shared_request'); END IF;
  PERFORM 1 FROM public.estimate_drafts d
    WHERE d.user_id=owner_id AND d.estimate_id IN (r.estimate_id,r.source_estimate_id)
    FOR UPDATE;
  PERFORM set_config('jimpick.purging','on',true);
  DELETE FROM public.estimate_drafts d
    WHERE d.user_id=owner_id AND d.estimate_id IN (r.estimate_id,r.source_estimate_id)
      AND d.payload->>'intakeRequestId'=r.id::text;
  GET DIAGNOSTICS removed_drafts=ROW_COUNT;
  INSERT INTO public.estimate_purges(user_id,estimate_id)
    SELECT owner_id,estimate_id FROM (VALUES(r.estimate_id),(r.source_estimate_id)) AS v(estimate_id)
    WHERE estimate_id IS NOT NULL ON CONFLICT DO NOTHING;
  DELETE FROM public.intake_requests WHERE id=r.id AND company_id=owner_id;
  RETURN jsonb_build_object('ok',true,'removedDrafts',removed_drafts);
END;
$$;
REVOKE ALL ON FUNCTION public.purge_owner_deleted_intake_request(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.purge_owner_deleted_intake_request(uuid) TO authenticated;
COMMENT ON FUNCTION public.purge_owner_deleted_intake_request(uuid) IS 'Owner-confirmed permanent removal of a manually deleted unconverted intake request; formal estimates, receipts and completed or deposit-confirmed visits are protected.';