ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS trial_verification_required boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS trial_phone_verified_at timestamptz;

CREATE TABLE public.trial_phone_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  phone_hash text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.trial_phone_codes TO service_role;
REVOKE ALL ON public.trial_phone_codes FROM anon, authenticated;
ALTER TABLE public.trial_phone_codes ENABLE ROW LEVEL SECURITY;
CREATE INDEX trial_phone_codes_user_idx ON public.trial_phone_codes (user_id, created_at DESC);
CREATE INDEX trial_phone_codes_phone_idx ON public.trial_phone_codes (phone_hash, created_at DESC);

-- 인증된 번호로만 체험을 시작합니다. 같은 번호가 이미 다른 계정에서 체험했다면 다시 주지 않습니다.
CREATE OR REPLACE FUNCTION public.start_verified_trial(_user_id uuid, _phone_hash text, _days integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_owner uuid;
  v_sub public.subscriptions;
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
  IF v_owner <> _user_id THEN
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

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_now timestamptz := now();
BEGIN
  INSERT INTO public.profiles (
    id, company_name, owner_name, phone,
    terms_accepted_at, privacy_accepted_at,
    marketing_accepted, marketing_accepted_at, consent_version
  )
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'company_name',
    NEW.raw_user_meta_data ->> 'owner_name',
    NEW.raw_user_meta_data ->> 'phone',
    CASE WHEN COALESCE((NEW.raw_user_meta_data ->> 'terms_accepted')::boolean, false) THEN COALESCE((NEW.raw_user_meta_data ->> 'consent_accepted_at')::timestamptz, v_now) ELSE NULL END,
    CASE WHEN COALESCE((NEW.raw_user_meta_data ->> 'privacy_accepted')::boolean, false) THEN COALESCE((NEW.raw_user_meta_data ->> 'consent_accepted_at')::timestamptz, v_now) ELSE NULL END,
    COALESCE((NEW.raw_user_meta_data ->> 'marketing_accepted')::boolean, false),
    CASE WHEN COALESCE((NEW.raw_user_meta_data ->> 'marketing_accepted')::boolean, false) THEN COALESCE((NEW.raw_user_meta_data ->> 'consent_accepted_at')::timestamptz, v_now) ELSE NULL END,
    NEW.raw_user_meta_data ->> 'consent_version'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'subscriber')
  ON CONFLICT (user_id) DO NOTHING;

  -- 체험은 휴대폰 인증 후에 시작합니다. 그 전에는 체험 기간이 없습니다.
  INSERT INTO public.subscriptions (
    user_id, plan, status, price,
    current_period_start, current_period_end,
    trial_started_at, trial_ends_at, trial_verification_required
  )
  VALUES (NEW.id, 'free', 'trialing', 0, v_now, v_now, NULL, v_now, true)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.sms_usage (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;

  -- 확인되지 않은 번호는 체험 판단에 쓰지 않습니다(사업자번호 중복만 확인).
  PERFORM public.claim_trial_identity_for(NEW.id, NEW.raw_user_meta_data ->> 'business_number', NULL);

  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;