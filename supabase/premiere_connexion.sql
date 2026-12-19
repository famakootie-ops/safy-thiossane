-- Première connexion : la personne autorisée (table membres) crée elle-même son mot de passe.
-- Fonctionne une seule fois par numéro : dès que le compte existe, la fonction refuse.
create extension if not exists pgcrypto with schema extensions;

create or replace function public.premiere_connexion(p_email text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions, auth as $$
declare v_email text := lower(trim(p_email)); v_id uuid := gen_random_uuid();
begin
  if length(coalesce(p_password,'')) < 6 then return 'mdp_court'; end if;
  if not exists (select 1 from public.membres where lower(email) = v_email) then return 'non_autorise'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then return 'deja_cree'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now());
  update public.membres set doit_changer = false where lower(email) = v_email;
  return 'ok';
end $$;

revoke all on function public.premiere_connexion(text, text) from public;
grant execute on function public.premiere_connexion(text, text) to anon, authenticated;
