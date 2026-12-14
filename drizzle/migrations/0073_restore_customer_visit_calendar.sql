CREATE OR REPLACE FUNCTION public.restore_owner_intake_visit(p_request_id uuid,p_visit_date date,p_visit_time text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.intake_requests%ROWTYPE; owner_id uuid:=auth.uid();
BEGIN
 IF owner_id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','no_auth'); END IF;
 IF p_visit_date IS NULL OR p_visit_time IS NULL OR length(trim(p_visit_time))=0 OR length(p_visit_time)>20 THEN RETURN jsonb_build_object('ok',false,'reason','visit_required'); END IF;
 SELECT * INTO r FROM public.intake_requests WHERE id=p_request_id AND company_id=owner_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 IF r.estimate_completed_at IS NOT NULL OR r.visit_completed_at IS NOT NULL OR EXISTS(SELECT 1 FROM public.estimate_purges p WHERE p.user_id=owner_id AND p.estimate_id IN (r.estimate_id,r.source_estimate_id)) OR public.has_confirmed_calendar_deposit(owner_id,r.estimate_id) OR (r.source_estimate_id IS NOT NULL AND public.has_confirmed_calendar_deposit(owner_id,r.source_estimate_id)) THEN RETURN jsonb_build_object('ok',false,'reason','completed_or_purged'); END IF;
 IF r.deleted_at IS NULL THEN
  IF r.visit_status='scheduled' AND r.status<>'cancelled' AND r.visit_date=p_visit_date::text AND r.visit_time=p_visit_time THEN RETURN jsonb_build_object('ok',true,'already',true); END IF;
  RETURN jsonb_build_object('ok',false,'reason','not_deleted');
 END IF;
 IF r.status IS DISTINCT FROM 'cancelled' THEN RETURN jsonb_build_object('ok',false,'reason','not_manual'); END IF;
 UPDATE public.intake_requests SET deleted_at=NULL,status=CASE WHEN confirmed_at IS NOT NULL THEN 'confirmed' WHEN first_submitted_at IS NOT NULL OR coalesce(submission,'{}'::jsonb)<>'{}'::jsonb THEN 'submitted' ELSE 'created' END,
 visit_date=p_visit_date::text,visit_time=p_visit_time,visit_status='scheduled',visit_sms_opened_at=NULL,visit_sms_confirmed_at=NULL,visit_customer_confirmed_at=NULL
 WHERE id=r.id AND company_id=owner_id;
 RETURN jsonb_build_object('ok',true);
END;
$$;
REVOKE ALL ON FUNCTION public.restore_owner_intake_visit(uuid,date,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.restore_owner_intake_visit(uuid,date,text) TO authenticated;