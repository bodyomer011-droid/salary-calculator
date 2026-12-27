# Aln Nmer Payroll — حاسبة المرتب (PWA)

تطبيق ويب وهاتف (Progressive Web App) لحساب المرتبات والورديات بنظام **Cycle 26–25** مع مزامنة Google Sheets وتصدير PDF والنسخ الاحتياطي المحلي، جاهز للعمل كرابط مباشر أو كتطبيق مثبت على Android و iPhone.

---

## المميزات الأساسية (Features)

- **Cycle 26–25**: تقويم تفاعلي من يوم 26 الشهر السابق حتى 25 الشهر الحالي.
- **Shifts & Overtime**: تسجيل الورديات (`AM` صباحي / `PM` مسائي / `Night` سهر)، ساعات إضافي `OT ×2` و `Night ×1.5`، أعياد (`Double Paid`)، جمعة (`Friday ×2`)، وتعويضات (`Comp`) وخصومات (`Deduct`).
- **Mobile-First PWA**:
  - شريط تنقل سفلي للهاتف و Bottom Sheet لتسجيل بنود اليوم بضغطة واحدة.
  - زر **Install App** مدمج لتثبيت التطبيق على Android / Desktop، ودليل مدمج لـ iPhone Safari.
  - يعمل في وضع **Offline** باستخدام Service Worker و `localStorage`.
- **Google Sheets Sync**: تسجيل دخول الموظفين، حفظ واستيراد شهور كل موظف، وتصدير كشف مرتب مباشر داخل الشيت.
- **Exports & Backup**: تصدير كشف مرتب **PDF** + حفظ واستعادة **Backup JSON**.

---

## هيكل المشروع (Project Structure)

```text
├── apps-script/
│   └── Code.gs          # كود Google Apps Script لربط Google Sheets
├── public/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── components/      # واجهات التطبيق (Login, Calendar, DaySheet, Summary, Settings, PWA)
│   ├── hooks/           # usePWAInstall, useOnlineStatus
│   ├── lib/             # payroll engine, Google Sheets API, PDF/JSON export
│   └── types/
├── index.html
└── vite.config.ts       # إعداد Vite + vite-plugin-pwa
```

---

## التشغيل المحلي (Local Development)

```bash
npm install
npm run dev
```

لبناء نسخة الإنتاج (Production Build):

```bash
npm run build
```

---

## رفع المشروع على GitHub (`bodyomer011-droid`)

### الطريقة 1: الرفع المباشر من AI Studio
1. اضغط على زر **Push to GitHub** في واجهة AI Studio.
2. اربط حسابك [github.com/bodyomer011-droid](https://github.com/bodyomer011-droid) واختر اسم المستودع (مثلاً `aln-nmer-payroll`).

### الطريقة 2: عبر Git من جهازك (CLI)
1. أنشئ مستودعاً جديداً (New Repository) على حسابك:
   `https://github.com/bodyomer011-droid`
2. نفّذ الأوامر التالية داخل مجلد المشروع:

```bash
git init
git add .
git commit -m "Initial commit: Aln Nmer Payroll PWA"
git branch -M main
git remote add origin https://github.com/bodyomer011-droid/aln-nmer-payroll.git
git push -u origin main
```

---

## النشر كرابط مباشر على GitHub Pages (موصى به)

المشروع يحتوي بالفعل على ملف `.github/workflows/deploy.yml` جاهز للنشر التلقائي:

1. بعد رفع المشروع على حسابك `https://github.com/bodyomer011-droid` (مثلاً باسم `aln-nmer-payroll`).
2. افتح المستودع على GitHub ← **Settings** ← **Pages**.
3. من **Build and deployment → Source** اختر **GitHub Actions**.
4. خلال دقيقة واحدة سيصبح رابط الموقع المباشر شغال على:
   `https://bodyomer011-droid.github.io/اسم-المستودع/`

### بديل سريع: Vercel أو Netlify
1. سجّل الدخول على [vercel.com](https://vercel.com) أو [netlify.com](https://netlify.com) بحساب GitHub واختر المستودع.
2. **Build Command**: `npm run build` · **Output Directory**: `dist`.

### التثبيت على الهاتف (Install as App)
- **Android (Chrome / Edge)**: افتح الرابط المباشر واضغط زر **تثبيت التطبيق (Install App)** داخل التطبيق، أو من قائمة المتصفح `(⋮)` اختر **Install app**.
- **iPhone / iPad (Safari)**: افتح الرابط في Safari ← اضغط **Share** ← اختر **Add to Home Screen** ← اضغط **Add**.

---

## ربط Google Sheets (`apps-script/Code.gs`)

1. افتح Google Sheet الخاص بك وتأكد من وجود ورقة باسم `Users` تحتوي على عمود `Username` وعمود `Password`.
2. من القائمة العلوية اختر **Extensions → Apps Script** والصق محتوى `apps-script/Code.gs`.
3. اضغط **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. إذا غيّرت رابط الـ Web App، يمكنك وضعه في متغير البيئة `VITE_GOOGLE_SCRIPT_URL` أو تعديله في `src/lib/api.ts`.
