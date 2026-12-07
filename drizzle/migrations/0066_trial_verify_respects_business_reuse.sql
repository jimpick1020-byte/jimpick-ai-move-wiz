CREATE OR REPLACE FUNCTION public.start_verified_trial(_user_id uuid, _phone_hash text, _days integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_owner uuid;
  v_sub public.subscriptions;
  v_reused boolean := false;
BEGIN
  SELECT * INTO v_sub FROM public.subscriptions WHERE user_id = _user_id FOR UPDATE;
  IF v_sub.user_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'no_subscription'); END IF;
  IF NOT v_sub.trial_verification_required OR v_sub.trial_phone_verified_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'already', true);
  END IF;
  SELECT first_user_id INTO v_owner FROM public.trial_identities WHERE identity_hash = _phone_hash;
  IF v_owner IS NULL THEN
    INSERT INTO public.trial_identities (identity_hash, kind, first_user_id)
    VALUES (_phone_hash, 'phone', _user_id) ON CONFLICT DO NOTHING;
    SELECT first_user_id INTO v_owner FROM public.trial_identities WHERE identity_hash = _phone_hash;
  END IF;
  -- 다른 계정이 이미 쓴 번호이거나, 사업자번호 중복으로 체험이 이미 막힌 계정이면 체험을 주지 않습니다.
  v_reused := v_owner <> _user_id OR v_sub.trial_started_at IS NOT NULL;
  IF v_reused THEN
    UPDATE public.subscriptions SET trial_phone_verified_at = now(), trial_verification_required = false,
      trial_started_at = COALESCE(trial_started_at, now()), trial_ends_at = now(), updated_at = now()
      WHERE user_id = _user_id;
    RETURN jsonb_build_object('ok', true, 'trial_reused', true);
  END IF;
  UPDATE public.subscriptions SET trial_phone_verified_at = now(), trial_verification_required = false,
    trial_started_at = now(), trial_ends_at = now() + make_interval(days => _days),
    current_period_start = now(), current_period_end = now() + make_interval(days => _days), updated_at = now()
    WHERE user_id = _user_id AND plan = 'free' AND status = 'trialing';
  RETURN jsonb_build_object('ok', true, 'trial_reused', false);
END $$;
REVOKE ALL ON FUNCTION public.start_verified_trial(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_verified_trial(uuid, text, integer) TO service_role;