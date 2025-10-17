@echo off
title Karaz Bot - Starting...
color 0A

echo.
echo  ╔══════════════════════════════════════╗
echo  ║            🍒 بوت كرز 🍒            ║
echo  ║        أفضل بوت ديسكورد عربي        ║
echo  ╚══════════════════════════════════════╝
echo.

echo [INFO] جاري التحقق من Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js غير مثبت! يرجى تثبيت Node.js أولاً
    pause
    exit /b 1
)

echo [INFO] جاري التحقق من ملف .env...
if not exist .env (
    echo [WARNING] ملف .env غير موجود! جاري نسخ .env.example...
    copy .env.example .env >nul
    echo [INFO] تم إنشاء ملف .env. يرجى تعديله وإضافة البيانات المطلوبة
    echo [INFO] اضغط أي مفتاح بعد تعديل ملف .env...
    pause
)

echo [INFO] جاري تثبيت المكتبات...
npm install

echo [INFO] جاري بدء تشغيل البوت...
echo.
node index.js

echo.
echo [INFO] تم إيقاف البوت
pause
