-- Avelle: transforma um usuário em administrador.
-- 1) Crie o usuário em Authentication > Users > Add user (marque "Auto Confirm User").
-- 2) Troque o e-mail abaixo pelo mesmo e-mail e execute.

insert into public.admins (user_id)
select id from auth.users where email = 'TROQUE-PELO-SEU-EMAIL@exemplo.com'
on conflict do nothing;

-- Conferência: deve listar o seu e-mail
select u.email from public.admins a join auth.users u on u.id = a.user_id;
