create table if not exists public.site_state (
  id integer primary key check (id = 1),
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_auth (
  id integer primary key check (id = 1),
  password_hash text,
  password_salt text
);

-- Keep database tables private; the Vercel server uses the secret service_role key.
alter table public.site_state enable row level security;
alter table public.admin_auth enable row level security;

insert into public.admin_auth (id, password_hash, password_salt)
values (1, null, null)
on conflict (id) do nothing;

insert into public.site_state (id, state_json)
values (
  1,
  '{
    "name": "العباسي ماركت",
    "subtitle": "أهلاً وسهلاً بكم",
    "logo": "م",
    "color": "#174c91",
    "sections": [
      {"title":"القسم الأول","icon":"🛍️","text":"أضف وصف القسم من لوحة التحكم.","items":[]},
      {"title":"القسم الثاني","icon":"⭐","text":"أضف محتوى هذا القسم من لوحة التحكم.","items":[]},
      {"title":"القسم الثالث","icon":"🖼️","text":"أضف صوراً أو عروضاً من لوحة التحكم.","items":[]},
      {"title":"القسم الرابع","icon":"📍","text":"أضف موقع المحل أو رابط الخرائط.","items":[]},
      {"title":"فودافون كاش","icon":"📱","type":"vodafone","text":"اختر المحفظة واكتب المبلغ.","items":[]},
      {"title":"إنستا باي","icon":"💳","type":"instapay","text":"اختر الحساب واكتب المبلغ.","items":[]}
    ],
    "wallets": [{"name":"المحفظة الأولى","number":""},{"name":"المحفظة الثانية","number":""}],
    "instapay": [{"name":"الحساب الأول","ipa":"","url":""}]
  }'::jsonb
)
on conflict (id) do nothing;
