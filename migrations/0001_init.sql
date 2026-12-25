CREATE TABLE IF NOT EXISTS site_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS admin_auth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT,
  password_salt TEXT
);
INSERT OR IGNORE INTO admin_auth (id,password_hash,password_salt) VALUES (1,NULL,NULL);
INSERT OR IGNORE INTO site_state (id,state_json) VALUES (1,
'{"name":"اسم المحل","subtitle":"أهلاً وسهلاً بكم","logo":"م","color":"#174c91","sections":[{"title":"القسم الأول","icon":"🛍️","text":"أضف وصف القسم من لوحة التحكم.","items":[]},{"title":"القسم الثاني","icon":"⭐","text":"أضف محتوى هذا القسم من لوحة التحكم.","items":[]},{"title":"القسم الثالث","icon":"🖼️","text":"أضف صوراً أو عروضاً من لوحة التحكم.","items":[]},{"title":"القسم الرابع","icon":"📍","text":"أضف موقع المحل أو رابط الخرائط.","items":[]},{"title":"فودافون كاش","icon":"📱","type":"vodafone","text":"اختر المحفظة واكتب المبلغ.","items":[]},{"title":"إنستا باي","icon":"💳","type":"instapay","text":"اختر الحساب واكتب المبلغ.","items":[]}],"wallets":[{"name":"المحفظة الأولى","number":""},{"name":"المحفظة الثانية","number":""}],"instapay":[{"name":"الحساب الأول","ipa":"","url":""}]}');
