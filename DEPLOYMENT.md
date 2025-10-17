# 🚀 دليل نشر بوت كرز

## 📋 التحضير قبل النشر

### 1. ✅ تأكد من الملفات المطلوبة:
- `Procfile` - ملف تشغيل البوت
- `.gitignore` - ملف تجاهل الملفات الحساسة
- `package.json` - معلومات المشروع والمكتبات
- `.env.example` - مثال على متغيرات البيئة

### 2. 🔐 إعداد متغيرات البيئة:
```env
DISCORD_TOKEN=your_bot_token_here
MONGODB_URI=your_mongodb_connection_string
BOT_OWNER_ID=your_discord_user_id
BOT_PREFIX=!
```

---

## 🌟 الطريقة الأولى: Railway (الأسهل)

### المميزات:
- ✅ مجاني: 500 ساعة + $5 رصيد شهرياً
- ✅ سهل جداً: ربط مباشر مع GitHub
- ✅ تشغيل 24/7
- ✅ نشر تلقائي عند التحديث

### الخطوات:
1. **إنشاء حساب GitHub:**
   - اذهب إلى [github.com](https://github.com)
   - أنشئ حساب جديد
   - أنشئ مستودع جديد باسم `karaz-bot`

2. **رفع الكود إلى GitHub:**
   ```bash
   cd C:\Users\darya\Desktop\roblox\karaz-bot
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/karaz-bot.git
   git push -u origin main
   ```

3. **النشر على Railway:**
   - اذهب إلى [railway.app](https://railway.app)
   - اضغط "Login with GitHub"
   - اضغط "New Project"
   - اختر "Deploy from GitHub repo"
   - اختر مستودع `karaz-bot`
   - اضغط "Deploy Now"

4. **إضافة متغيرات البيئة:**
   - في لوحة Railway، اذهب إلى "Variables"
   - أضف المتغيرات:
     - `DISCORD_TOKEN`
     - `MONGODB_URI`
     - `BOT_OWNER_ID`
     - `BOT_PREFIX`

---

## 🎯 الطريقة الثانية: Render

### المميزات:
- ✅ مجاني: 750 ساعة شهرياً
- ✅ موثوق ومستقر
- ✅ واجهة سهلة

### الخطوات:
1. **رفع إلى GitHub** (نفس الخطوات أعلاه)

2. **النشر على Render:**
   - اذهب إلى [render.com](https://render.com)
   - سجل دخول بـ GitHub
   - اضغط "New" → "Web Service"
   - اختر المستودع
   - املأ الإعدادات:
     - **Name:** karaz-bot
     - **Environment:** Node
     - **Build Command:** `npm install`
     - **Start Command:** `npm start`

3. **إضافة متغيرات البيئة:**
   - في قسم "Environment Variables"
   - أضف جميع المتغيرات المطلوبة

---

## 🔧 الطريقة الثالثة: Heroku

### المميزات:
- ✅ مشهور ومجرب
- ✅ 550 ساعة مجانية (مع بطاقة ائتمان)
- ✅ إضافات كثيرة

### الخطوات:
1. **إنشاء حساب Heroku:**
   - اذهب إلى [heroku.com](https://heroku.com)
   - أنشئ حساب مجاني

2. **تثبيت Heroku CLI:**
   - حمل من [devcenter.heroku.com/articles/heroku-cli](https://devcenter.heroku.com/articles/heroku-cli)

3. **النشر:**
   ```bash
   cd C:\Users\darya\Desktop\roblox\karaz-bot
   heroku login
   heroku create karaz-bot-unique-name
   git push heroku main
   ```

4. **إضافة متغيرات البيئة:**
   ```bash
   heroku config:set DISCORD_TOKEN=your_token
   heroku config:set MONGODB_URI=your_mongodb_uri
   heroku config:set BOT_OWNER_ID=your_id
   ```

---

## 💾 إعداد قاعدة البيانات MongoDB

### الطريقة المجانية (MongoDB Atlas):
1. اذهب إلى [mongodb.com/atlas](https://mongodb.com/atlas)
2. أنشئ حساب مجاني
3. أنشئ Cluster جديد (اختر المجاني M0)
4. أنشئ مستخدم قاعدة بيانات
5. أضف عنوان IP (اختر 0.0.0.0/0 للوصول من أي مكان)
6. احصل على Connection String
7. استبدل `<password>` بكلمة المرور

---

## 🎮 إعداد بوت Discord

### إنشاء التطبيق:
1. اذهب إلى [discord.com/developers/applications](https://discord.com/developers/applications)
2. اضغط "New Application"
3. اختر اسم "كرز" أو "Karaz Bot"
4. اذهب إلى "Bot" في القائمة الجانبية
5. اضغط "Add Bot"
6. انسخ الـ Token (هذا هو DISCORD_TOKEN)

### دعوة البوت:
1. اذهب إلى "OAuth2" → "URL Generator"
2. اختر "bot" في Scopes
3. اختر الصلاحيات المطلوبة:
   - Send Messages
   - Manage Messages
   - Kick Members
   - Ban Members
   - Manage Roles
   - وغيرها...
4. انسخ الرابط وادع البوت لخادمك

---

## 🔍 استكشاف الأخطاء

### مشاكل شائعة وحلولها:

#### البوت لا يستجيب:
- تأكد من صحة DISCORD_TOKEN
- تأكد من أن البوت لديه صلاحيات كافية
- تحقق من logs المنصة

#### خطأ قاعدة البيانات:
- تأكد من صحة MONGODB_URI
- تأكد من إضافة عنوان IP للوصول
- تحقق من صحة اسم المستخدم وكلمة المرور

#### البوت يتوقف:
- تأكد من أن المنصة تدعم التشغيل المستمر
- تحقق من استهلاك الذاكرة والمعالج
- راجع logs للأخطاء

---

## 📊 مراقبة البوت

### أدوات المراقبة:
- **UptimeRobot:** مراقبة مجانية للتشغيل
- **Logs المنصة:** لمتابعة الأخطاء
- **Discord Developer Portal:** لمراقبة الاستخدام

### نصائح الأداء:
- استخدم MongoDB indexes للاستعلامات السريعة
- قم بتحسين الكود لتقليل استهلاك الذاكرة
- استخدم caching للبيانات المتكررة

---

## 🎉 تهانينا!

بوت كرز الآن يعمل 24/7 ومتاح لجميع المستخدمين!

### الخطوات التالية:
1. ✅ اختبر جميع الأوامر
2. ✅ ادع البوت لخوادم أخرى
3. ✅ راقب الأداء والأخطاء
4. ✅ أضف ميزات جديدة حسب الحاجة

---

## 📞 الدعم

إذا واجهت أي مشاكل:
1. تحقق من logs المنصة
2. راجع documentation البوت
3. تأكد من صحة جميع المتغيرات
4. اطلب المساعدة من مجتمع Discord.js
