-- ════════════════════════════════════════════════════════════════════════════════════════════
-- Agenda das tarefas automáticas da API (roda no Supabase).
--
-- Por quê: a API roda na Vercel desde 09/12/2026 e lá não há processo de pé pra agendar; o plano
-- grátis da Vercel só agenda 1 vez por dia. O Supabase (pg_cron + pg_net) chama a API no horário:
--   - a cada 10 minutos: pausa os anúncios vencidos  (POST /api/v1/interno/tarefas/anuncios-vencidos)
--   - a cada hora:      encerra os testes grátis vencidos (POST /api/v1/interno/tarefas/testes-vencidos)
--
-- Como usar (SQL Editor do Supabase, projeto da RadarAuto/Flashcar):
--   1) A chave tem que estar no cofre do Supabase, nome flashcar_cron_secret — o MESMO valor do CRON_SECRET da
--      Vercel. O comando apps/api/scripts/configurar-producao.sh já guarda. À mão, troque o texto entre aspas
--      pela chave (ela não fica escrita neste arquivo):
--        select vault.create_secret('COLE-AQUI-O-CRON_SECRET', 'flashcar_cron_secret');
--   2) Rode o resto deste arquivo (com a API já respondendo em api.radarauto.app).
--   3) Confira depois de uns minutos:  select * from cron.job_run_details order by start_time desc limit 5;
--      e as respostas da API:          select id, status_code, content from net._http_response order by id desc limit 5;
-- ════════════════════════════════════════════════════════════════════════════════════════════

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'flashcar-anuncios-vencidos',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://api.radarauto.app/api/v1/interno/tarefas/anuncios-vencidos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'flashcar_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'flashcar-testes-vencidos',
  '0 * * * *',
  $$
  select net.http_post(
    url := 'https://api.radarauto.app/api/v1/interno/tarefas/testes-vencidos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'flashcar_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
