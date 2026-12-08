-- Arabic names for categories and departments, and Arabic keywords for the rules engine

ALTER TABLE labor_topics ADD COLUMN topic_name_ar TEXT;
ALTER TABLE departments ADD COLUMN name_ar TEXT;

UPDATE labor_topics SET topic_name_ar = 'الأجور والرواتب', keywords = keywords || ',راتب,رواتب,راتبي,أجر,أجور,تأخر,تأخير,متأخر,خصم,حسم,مستحقات,بدل,حماية الأجور' WHERE slug = 'wages';
UPDATE labor_topics SET topic_name_ar = 'العمل الإضافي', keywords = keywords || ',إضافي,إضافية,ساعات إضافية,عمل إضافي,ساعات طويلة,خارج الدوام,بعد الدوام' WHERE slug = 'overtime';
UPDATE labor_topics SET topic_name_ar = 'الإجازة السنوية', keywords = keywords || ',إجازة,إجازتي,إجازة سنوية,رصيد الإجازات,عطلة' WHERE slug = 'annual-leave';
UPDATE labor_topics SET topic_name_ar = 'الإجازة المرضية', keywords = keywords || ',مرضية,مرض,مريض,تقرير طبي,مستشفى,طبيب' WHERE slug = 'sick-leave';
UPDATE labor_topics SET topic_name_ar = 'مكافأة نهاية الخدمة', keywords = keywords || ',نهاية الخدمة,مكافأة نهاية,تسوية,مخالصة,استقالة,استقلت' WHERE slug = 'end-of-service';
UPDATE labor_topics SET topic_name_ar = 'إنهاء الخدمة', keywords = keywords || ',فصل,فصلوني,إنهاء العقد,إنهاء خدمتي,طرد,طردني,فترة الإشعار,بدون إشعار' WHERE slug = 'termination';
UPDATE labor_topics SET topic_name_ar = 'التحرش', keywords = keywords || ',تحرش,يتحرش,لمس,لمسني,مضايقة,مضايقات,تنمر,تهديد,هددني,يهددني,إهانة,أهانني,إساءة,ألفاظ' WHERE slug = 'harassment';
UPDATE labor_topics SET topic_name_ar = 'التمييز', keywords = keywords || ',تمييز,عنصرية,عنصري,جنسيتي,بسبب جنسيتي,لأنني امرأة,كوني امرأة,ديانة,إعاقة,المساواة' WHERE slug = 'discrimination';
UPDATE labor_topics SET topic_name_ar = 'السلامة في مكان العمل', keywords = keywords || ',سلامة,خطر,خطير,إصابة,أصيب,حادث,حريق,خوذة,معدات الحماية,سقط,سقوط,مواد كيميائية' WHERE slug = 'safety';
UPDATE labor_topics SET topic_name_ar = 'الانتقام بسبب الشكوى', keywords = keywords || ',انتقام,عقاب,عاقبني,بعد الشكوى,بسبب شكواي,بعد أن اشتكيت,بعد ما اشتكيت,تخفيض درجتي' WHERE slug = 'retaliation';
UPDATE labor_topics SET topic_name_ar = 'جدول العمل', keywords = keywords || ',جدول,ورديات,وردية,مناوبة,استراحة,يوم الراحة,دوام رمضان,ساعات العمل' WHERE slug = 'work-schedule';
UPDATE labor_topics SET topic_name_ar = 'سلوك الإدارة', keywords = keywords || ',مدير,مديري,مشرف,المشرف,رئيسي,يصرخ,صراخ,غير عادل,محاباة,تجاهل' WHERE slug = 'management-conduct';
UPDATE labor_topics SET topic_name_ar = 'العقد والوثائق', keywords = keywords || ',عقد,عقدي,جواز,جوازي,إقامة,إقامتي,تصريح العمل,تأشيرة,خروج وعودة,رسوم' WHERE slug = 'contract-documents';
UPDATE labor_topics SET topic_name_ar = 'اقتراح عام', keywords = keywords || ',اقتراح,مقترح,تحسين,فكرة,ملاحظة,مواقف,الكافتيريا' WHERE slug = 'general';

UPDATE departments SET name_ar = 'الموارد البشرية' WHERE name = 'Human Resources';
UPDATE departments SET name_ar = 'المالية' WHERE name = 'Finance';
UPDATE departments SET name_ar = 'العمليات' WHERE name = 'Operations';
UPDATE departments SET name_ar = 'المبيعات' WHERE name = 'Sales';
UPDATE departments SET name_ar = 'تقنية المعلومات' WHERE name = 'IT';
UPDATE departments SET name_ar = 'الشؤون القانونية والالتزام' WHERE name = 'Legal & Compliance';
