@echo off
echo ========================================
echo        🍒 نشر بوت كرز - إعداد سريع
echo ========================================
echo.

echo 📋 التحقق من الملفات المطلوبة...
if not exist "package.json" (
    echo ❌ ملف package.json غير موجود!
    pause
    exit /b 1
)

if not exist "index.js" (
    echo ❌ ملف index.js غير موجود!
    pause
    exit /b 1
)

if not exist ".env" (
    echo ❌ ملف .env غير موجود!
    echo 💡 أنشئ ملف .env وأضف المتغيرات المطلوبة
    pause
    exit /b 1
)

echo ✅ جميع الملفات موجودة!
echo.

echo 🔧 تثبيت المكتبات...
call npm install
if %errorlevel% neq 0 (
    echo ❌ فشل في تثبيت المكتبات!
    pause
    exit /b 1
)

echo ✅ تم تثبيت المكتبات بنجاح!
echo.

echo 🧪 اختبار البوت محلياً...
echo اضغط Ctrl+C لإيقاف الاختبار
timeout /t 3 /nobreak > nul
call npm start

echo.
echo ========================================
echo           🎉 الإعداد مكتمل!
echo ========================================
echo.
echo الخطوات التالية للنشر:
echo.
echo 1. 📁 ارفع الملفات إلى GitHub
echo 2. 🚀 اختر منصة النشر:
echo    - Railway.app (الأسهل)
echo    - Render.com (موثوق)
echo    - Heroku.com (مشهور)
echo 3. 🔐 أضف متغيرات البيئة
echo 4. 🎮 ادع البوت لخادمك
echo.
echo 📖 راجع ملف DEPLOYMENT.md للتفاصيل الكاملة
echo.
pause
