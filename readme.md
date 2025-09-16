# مولد جدول المناوبات

هذا المشروع هو تطبيق ويب لإنشاء جداول المناوبات في منظمة. يتيح للمستخدمين إنشاء جداول المناوبات بسهولة.

## الميزات
- إنشاء مناوبات جديدة
- تصميم متجاوب للهواتف والأجهزة المكتبية
- تصدير الجدول بتنسيق Markdown
- دعم لعدة لغات (الإنجليزية والعربية)
- تخزين محلي للبيانات في المتصفح
- استيراد جدول من Markdown تم تصديره سابقًا

# on-call shift schedule

This project is a web application for creating on-call shifts in an organization. It allows users to create on-call schedules easily.

## Features
- Create new on-call shifts
- Responsive design for mobile and desktop
- Export schedule in Markdown format
- Support for multiple languages (English and Arabic)
- Local storage of data in the browser
- Import schedule from previously exported Markdown

## Testing
- `npm run test:unit` runs the lightweight Node harness that exercises utilities, DOM routines, and the importer logic.
- `npm run test:e2e` runs Playwright end-to-end checks. Run `npx playwright install chromium` once beforehand to download the browser engines.
