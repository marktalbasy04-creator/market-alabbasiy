# العباسي ماركت — QR على Vercel + Supabase

نسخة Vercel من مشروع QR. تحافظ على صفحة العملاء، ستة أزرار قابلة للتعديل، لوحة التحكم، التنبيهات لمدة 5 ثوانٍ، وتحديث العملاء تلقائياً كل 5 ثوانٍ.

## 1) قاعدة البيانات (Supabase)
1. افتح https://supabase.com/ وأنشئ مشروعاً جديداً.
2. من مشروعك افتح SQL Editor ثم New query.
3. افتح الملف `supabase/001_init.sql` وانسخ محتواه كاملاً إلى SQL Editor ثم اضغط Run.
4. من Project Settings → API انسخ Project URL و `service_role` key. لا تشارك المفتاح ولا تضعه في ملفات GitHub.

## 2) متغيرات Vercel
من مشروع Vercel افتح Settings → Environment Variables وأضف:
- `SUPABASE_URL` = Project URL من Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` = مفتاح service_role من Supabase (سري).
- `SESSION_SECRET` = قيمة عشوائية طويلة لا تقل عن 32 حرفاً. مثال لتوليدها: استخدم مولّد كلمات مرور موثوقاً، ولا تستخدم المثال نفسه.
فعّل المتغيرات لبيئة Production، ويمكن تفعيل Preview أيضاً إذا رغبت. ثم احفظ.

## 3) النشر
ارفع/استبدل ملفات هذه النسخة في جذر مستودع GitHub المرتبط بمشروع Vercel، مع الاحتفاظ بنفس أسماء الملفات. سيبدأ Vercel عملية Deployment تلقائياً. إذا لم يبدأ، افتح Deployments واضغط Redeploy على آخر نسخة.

## 4) الدخول الأول
افتح رابط الموقع واضغط على اسم المحل. كلمة المرور الأولية `242001`. غيّرها فور أول دخول من لوحة التحكم.

## ملاحظات أمان
- مفتاح `SUPABASE_SERVICE_ROLE_KEY` و `SESSION_SECRET` يوضعان في Vercel فقط، ولا يضافان إلى GitHub أو JavaScript بالمتصفح.
- قاعدة البيانات لا تُفتح مباشرة للمتصفح؛ جميع عملياتها تمر عبر API على Vercel.
- لا تحذف قاعدة البيانات بعد تفعيل الموقع.
