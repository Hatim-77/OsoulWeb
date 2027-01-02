/* جولة «أرني» التفاعلية: تُظلَّل الأزرار الحقيقية في الشاشة وتُشرح خطوة بخطوة · بلا مكتبات خارجية */
(function(){
const GO=k=>()=>{const b=document.querySelector('#tabs [data-page="'+k+'"]');if(b)b.click();else if(location.hash!=='#'+k)location.hash=k};
const CMP=()=>GO(typeof lastCmp==='string'?lastCmp:'nissan')();
const OPENSET=()=>{if(!document.querySelector('#set-d[open]')){const g=document.querySelector('[data-gear]');g&&g.click()}};
const OPENADD=()=>{OPENSET();const d=document.querySelector('.addemp');if(d)d.open=true};
const CUSTQ=()=>{const b=document.querySelector('[data-qact="qmode"][data-v="cust"]');b&&!b.classList.contains('on')&&b.click()};
const OPENCC=()=>{if(!document.querySelector('#cc-d[open]')){const b=document.querySelector('[data-cc="open"]');b&&b.click()}};
const OPENGOV=()=>{if(!document.querySelector('#gov-d[open]')){const b=document.querySelector('.sidebot [data-gov]');b&&b.click()}};
const OPENORD=()=>{if(document.querySelector('dialog[open] #or-st'))return;const b=document.querySelector('[data-or="open"]');b&&b.click()};
const TOURS={
 theme:{title:'تغيير المظهر',go:()=>{},steps:[
  {sel:'#thm-b',t:'زر المظهر بجانب الإعدادات: يبدّل بين الداكن والفاتح.'}]},
 password:{title:'تغيير كلمة المرور',go:()=>{},steps:[
  {sel:'[data-gear]',t:'افتح «الإعدادات» من هذا الزر.'},
  {sel:'#pw-open',act:OPENSET,t:'اضغط «تغيير كلمة المرور» واكتب الكلمة الجديدة مرتين.'}]},
 logout:{title:'تسجيل الخروج',go:()=>{},steps:[
  {sel:'[data-gear]',t:'افتح «الإعدادات» من هذا الزر.'},
  {sel:'#acct-out',act:OPENSET,t:'اضغط «تسجيل الخروج» لإنهاء جلستك على هذا الجهاز.'}]},
 identity:{admin:true,title:'هوية الشركة',go:()=>{},steps:[
  {sel:'[data-gear]',t:'افتح «الإعدادات» من هذا الزر (للحساب الرئيسي).'},
  {sel:'#co-card',act:OPENSET,t:'بطاقة «هوية الشركة»: اسم الشركة وشعارها وألوانها وبيانات الترويسة.'},
  {sel:'#co-n',act:OPENSET,t:'اكتب اسم الشركة كما يظهر للعملاء وفي عروض الأسعار.'},
  {sel:'#co-sv',act:OPENSET,t:'اضغط «حفظ» ليسري التغيير على الشاشات والعروض.'}]},
 staff:{admin:true,title:'إضافة موظف',go:()=>{},steps:[
  {sel:'[data-gear]',t:'افتح «الإعدادات» من هذا الزر (متاح للحساب الرئيسي).'},
  {sel:'.addemp summary',act:OPENSET,t:'اضغط «+ إضافة موظف» لتظهر بيانات الموظف.'},
  {sel:'#ae-n',act:OPENADD,t:'اكتب «اسم الموظف» كما تريد أن يظهر في حسابه.'},
  {sel:'#ae-e',act:OPENADD,t:'اكتب «رقم الجوال» بعد 966: هو اسم دخول الموظف.'},
  {sel:'#ae-m',act:OPENADD,t:'اكتب «البريد الإلكتروني» ليستعيد به كلمة المرور إن نسيها.'},
  {sel:'#ae-p',act:OPENADD,t:'«كلمة المرور المؤقتة»: اكتبها أو اضغط «توليد». يغيّرها الموظف عند أول دخول.'},
  {sel:'button[data-adm="add"]',act:OPENADD,t:'اضغط «إنشاء الحساب». يظهر الموظف في القائمة وتصله بيانات الدخول منك.'},
  {sel:'.sup[data-u] .uh',act:OPENSET,t:'اضغط اسم الموظف لفتح بطاقته.'},
  {sel:'.sup[data-u] .pl',act:()=>{OPENSET();const u=document.querySelector('.sup[data-u].shut .uh');u&&u.click()},t:'فعّل أو ألغِ الخانات لتحدد «الأقسام التي يراها» الموظف.'}]},
 compare:{title:'المقارنة',go:CMP,steps:[
  {sel:'.kseg',t:'التبويبات: اعرض عروض نيسان أو تويوتا أو الكل.'},
  {sel:'button:has-text("مقارنة خاصة")',t:'«مقارنة خاصة»: اختر أصنافًا بعينها وقارن أسعارها.'},
  {sel:'#pick',get t(){return bsrOn()?'«رفع العروض»: Excel أو PDF أو CSV أو صورة. «بصير» يقرأ الصور والملفات الممسوحة فقط.':'«رفع العروض»: Excel أو CSV أو PDF نصي.'}},
  {sel:'#frombtn',t:'«إضافة من العروض السابقة»: أعد عرضًا محفوظًا إلى المقارنة.'},
  {sel:'#clear',t:'«إنشاء مقارنة»، وبعد رفع العروض «حفظ المقارنة»: تُحفظ في «المقارنات السابقة» وتفرغ الصفحة.'},
  {sel:'.file button:has-text("فتح العرض")',t:'«فتح العرض»: راجع عرض المورد قبل المقارنة.'},
  {sel:'.file button:has-text("حذف")',t:'«حذف»: يحذف عرض المورد نهائيًا.'},
  {sel:'#catall',t:'«فتح كل الأقسام»: تفتح الفئات كلها أو تغلقها بضغطة.'},
  {sel:'input[placeholder^="ابحث باسم"]',t:'مربع البحث: اكتب اسم الصنف أو رقمه، وتكفي كلماته بأي ترتيب.'},
  {sel:'#dlbtn',t:'«تنزيل»: اختر الأقسام ثم PDF أو Excel.'}]},
 download:{title:'تنزيل النتيجة',go:CMP,steps:[
  {sel:'#dlbtn',t:'اضغط «تنزيل» بعد اكتمال المقارنة.'},
  {sel:'dialog[open] button:has-text("PDF")',act:()=>{const b=document.querySelector('#dlbtn');b&&b.click()},t:'اختر الأقسام التي تريدها، ثم PDF أو Excel.'}]},
 rename:{title:'تسمية الشركات',go:CMP,steps:[
  {sel:'input.nm',t:'اكتب اسم الشركة الحقيقي ليسهل التمييز بينها.'},
  {sel:'.tile',t:'تظهر الأسماء في المقارنة وفي ملفات التنزيل.'}]},
 special:{title:'المقارنة الخاصة',go:CMP,steps:[
  {sel:'[data-cc="open"]',t:'اضغط «مقارنة خاصة» لتقارن أصنافًا تختارها.'},
  {sel:'#cc-q',act:OPENCC,t:'اكتب رقم الصنف أو اسمه واختره من القائمة.'},
  {sel:'#cc-up',act:OPENCC,get t(){return bsrOn()?'«رفع الأصناف»: صورة أو PDF أو Excel، ويقرأ «بصير» الصور.':'«رفع الأصناف»: PDF نصي أو Excel.'}},
  {sel:'[data-cc="offers"]',act:OPENCC,t:'«إضافة من العروض»: ابحث عن رقم في عروض كل الموردين، ويظهر الأرخص أولًا.'},
  {sel:'#cc-bar',act:OPENCC,t:'بعد إضافة الأصناف تظهر هنا «تنزيل Excel» و«تنزيل PDF» و«حفظ المقارنة».'}]},
 gov:{feat:'gov',title:'الدوائر الحكومية',go:()=>{},steps:[
  {sel:'.sidebot [data-gov]',t:'اضغط «الدوائر الحكومية» لفتح القائمة.'},
  {sel:'#gov-d .gvl',act:OPENGOV,t:'اضغط الجهة ليُفتح موقعها.'},
  {sel:'#gov-d [data-gx="edit"]',act:OPENGOV,t:'«تعديل» (للحساب الرئيسي): أضف جهة أو احذفها لكل الموظفين.'}]},
 history:{title:'المقارنات السابقة',go:GO('history'),steps:[
  {sel:'[data-srt="history"]',t:'أيقونة الترتيب: الأحدث أو الأقدم أو الرقم أو اسم الموظف أو عدد الأصناف.'},
  {sel:'.h-it input.nm',t:'اسم المقارنة قابل للتعديل: اكتب اسمًا تعرفها به.'},
  {sel:'.h-it button[data-cmpa="restore"]',t:'«فتح»: تعود المقارنة بعروضها إلى صفحة المقارنة للمراجعة أو التعديل، ويُحفظ ما كان مفتوحًا قبلها.'},
  {sel:'.h-it button[data-cmpa="del"]',t:'«حذف»: تُحذف المقارنة وعروضها بعد تأكيدك.'}]},
 mine:{title:'عروضي',go:GO('mine'),steps:[
  {sel:'#mine-q',t:'ابحث عن العرض برقمه.'},
  {sel:'[data-srt="mine"]',t:'أيقونة الترتيب: الأحدث أو الأقدم أو رقم العرض أو عدد الأصناف.'},
  {sel:'.h-it button[data-open]',t:'«فتح العرض»: يُفتح العرض في صفحة «عرض سعر» للتعديل بالرقم نفسه.'},
  {sel:'.h-it button[data-mdl]',t:'«تنزيل»: يُنزَّل العرض بصيغة Excel أو PDF دون فتحه.'},
  {sel:'.mzbar',t:'حدّد العروض ثم «تنزيل PDF» أو «تنزيل Excel»: تنزل كلها في ملف مضغوط واحد. و«دمج في عرض واحد» يجمعها في عرض جديد وتُجمع كميات الأصناف المكررة.'}]},
 quote:{title:'عرض سعر',go:GO('quote'),steps:[
  {sel:'.qmode',t:'«عرض عام» قائمة أسعار، و«إنشاء عرض لعميل» عرض باسم عميل وكميات.'},
  {sel:'[data-qact="pick"]',get t(){return bsrOn()?'«رفع الأصناف»: صورة أو PDF أو Excel، ويقرؤها «بصير».':'«رفع الأصناف»: PDF نصي أو Excel.'}},
  {sel:'select[data-qf="month"]',t:'شهر العرض: يظهر في عنوان العرض.'},
  {sel:'label:has-text("وصل حديثًا")',t:'«وصل حديثًا»: يصدر العرض باسم الأصناف التي وصلت حديثًا.'},
  {sel:'label:has-text("فصل نيسان عن تويوتا")',t:'الفصل والفئات: افصل نيسان عن تويوتا، أو ألغِ تقسيم الفئات.'},
  {sel:'[data-qact="write"]',t:'«كتابة الأصناف»: الصق رسالة العميل، وتُطابَق أسطرها مع أصنافك.'},
  {sel:'button:has-text("تحديد الكل")',t:'«تحديد الكل» و«إلغاء التحديد»: لتحديد الأصناف دفعة واحدة.'},
  {sel:'button:has-text("حذف كل الأصناف")',t:'«حذف كل الأصناف»: يفرغ القائمة بالكامل.'},
  {sel:'label.sw',t:'«إزالة الأسعار»: تُخفى الأسعار من العرض دون حذفها.'},
  {sel:'button:has-text("تراجع")',t:'«تراجع»: يتراجع عن آخر إضافة أو حذف.'},
  {sel:'button:has-text("معاينة منبثقة")',t:'«معاينة منبثقة»: نافذة عائمة تبقى مفتوحة أثناء تنقلك. اسحب شريطها لتحريكها، وركنها السفلي لتغيير حجمها، وقرّب الورقة بإصبعين.'},
  {sel:'button.btn:has-text("تنزيل")',t:'«تنزيل»: اختر الأقسام ثم PDF أو Excel أو طباعة.'},
  {sel:'[data-qact="wan"]',t:'«إدخال رقم»: أرسل العرض العام إلى أي رقم تكتبه. وعرض العميل يُرسل من «عروض العملاء» بعد اعتماده.'}]},
 custquote:{title:'عرض لعميل واعتماده',go:GO('quote'),steps:[
  {sel:'[data-qact="qmode"][data-v="cust"]',t:'اضغط «إنشاء عرض لعميل».'},
  {sel:'#qc-s',act:CUSTQ,t:'اكتب اسم العميل واختره من القائمة.'},
  {sel:'[data-qact="pick"]',act:CUSTQ,get t(){return bsrOn()?'«رفع طلب العميل»: صوّر طلبه أو ارفع ملفه، ويقرؤه «بصير».':'«رفع طلب العميل»: ارفع ملفه PDF أو Excel.'}},
  {sel:'label.sw:has-text("إزالة الكمية")',act:CUSTQ,t:'«إزالة الكمية»: تُخفى الكمية والمجموع من العرض دون حذفها.'},
  {sel:'[data-qact="apv"]',act:CUSTQ,t:'«اعتمد عرض سعر»: ينشئ العرض في أساس بعد تأكيدك.'},
  {sel:'[data-qact="apvb"]',act:CUSTQ,t:'«اعتمد حجز بضاعة»: ينشئ حجزًا للأصناف مباشرة، بلا عرض سعر.'}]},
 downloads:{title:'التنزيلات',go:()=>{},steps:[
  {sel:'#dlb',t:'«التنزيلات»: كل ملف PDF أو Excel تصدّره تجده هنا.'}]},
 manual:{title:'كتابة الأصناف',go:GO('quote'),steps:[
  {sel:'[data-qact="write"]',t:'اضغط «كتابة الأصناف».'},
  {sel:'#qw-t',act:()=>{const b=document.querySelector('[data-qact="write"]');b&&b.click()},t:'الصق الرسالة أو اكتب كل صنف في سطر.'},
  {sel:'#qw-ok',t:'«تم»: تنزل الأصناف في القائمة، واختر ما له أكثر من مطابق.'}]},
 hideprices:{title:'إخفاء الأسعار',go:GO('quote'),steps:[
  {sel:'label.sw',t:'فعّل «إزالة الأسعار» لإخفائها من العرض دون حذفها.'}]},
 undo:{title:'التراجع',go:GO('quote'),steps:[
  {sel:'button:has-text("تراجع")',t:'«تراجع»: يتراجع عن آخر إضافة أو حذف.'}]},
 stock:{feat:'stock',noPg:'asas-stock',title:'المخزون',go:GO('stock'),steps:[
  {sel:'.stk-sum',t:'بطاقات الملخص: عدد الأصناف وإجمالي الكمية وقيمة المخزون.'},
  {sel:'#stk-q',t:'ابحث برقم الصنف أو الاسم أو المجموعة.'},
  {sel:'.stk-bf',t:'التبويبات: اعرض أصناف نيسان أو تويوتا أو الكل.'},
  {sel:'#stk-up',t:'«تحديث المخزون من ملف»: ارفع تقرير الكميات الجديد ليحل محل القديم.'}]},
 vault:{feat:'vault',title:'الملفات',go:GO('vault'),steps:[
  {sel:'.vcr',t:'«الملفات»: ملفاتك وصورك محفوظة بأمان وتصل من أي جهاز.'},
  {sel:'button.vt.fd',t:'المجلدات: اضغط المجلد لفتح ما بداخله.'},
  {sel:'button.vdots:not(.tb)',t:'زر ⋮: على الملف أو المجلد «تحديد» لتنزيل عدة ملفات ومجلدات معًا، وفيه التسمية والنقل والحذف.'},
  {sel:'#v-q',t:'ابحث باسم ملف أو مجلد.'},
  {sel:'button.vdots.tb',t:'زر ⋮ العلوي: مجلد جديد و«تنزيل الكل» وتحديث القائمة.'},
  {sel:'button.btn.primary',t:'«رفع ملفات»: ارفع ملفات أو صورًا إلى المجلد الحالي.'}]},
 customers:{portal:true,title:'عملاء البوابة',go:GO('customers'),steps:[
  {sel:'[data-cu="new"]',t:'«عميل جديد»: أضف عميلًا باسم الشركة ورقم الجوال.'},
  {sel:'#cu-q',t:'ابحث باسم الشركة أو رقم الجوال.'},
  {sel:'#cu-tf',t:'صفِّ العملاء حسب الفئة.'},
  {sel:'[data-cu="act1"]',t:'«تفعيل الدخول»: يفتح للعميل حسابه في البوابة بكلمة مرور مؤقتة.'},
  {sel:'[data-cu="pw"]',t:'«كلمة مرور»: أعد تعيين كلمة المرور المؤقتة للعميل.'},
  {sel:'[data-cu="edit"]',t:'«تعديل»: غيّر بيانات العميل وفئته وإظهار الأسعار له.'}]},
 catalog:{portal:true,title:'دليل الأصناف',go:GO('catalog'),steps:[
  {sel:'#ca-q',t:'ابحث برقم الصنف أو وصفه.'},
  {sel:'#ca-bf',t:'اعرض أصناف نيسان أو تويوتا أو الكل.'},
  {sel:'#ca-cf',t:'صفِّ الأصناف حسب القسم.'},
  {sel:'[data-ca="new"]',t:'«صنف جديد»: أضف صنفًا إلى الدليل الذي يطلب منه العملاء.'},
  {sel:'[data-ca="imp"]',t:'«استيراد من إكسل»: أضف أصنافًا كثيرة دفعة واحدة من ملف.'}]},
 orders:{portal:true,title:'الطلبات الواردة',go:GO('orders'),steps:[
  {sel:'#or-q',t:'ابحث برقم الطلب أو باسم العميل.'},
  {sel:'#or-sf',t:'صفِّ الطلبات حسب الحالة، ولكل حالة لونها.'},
  {sel:'[data-or="open"]',t:'اضغط الطلب لفتحه ومراجعة أصنافه.'},
  {sel:'#or-bar',act:OPENORD,t:'شريط الحالة: اضغط أي حالة لتغييرها، ثم «حفظ». عند اختيار الإلغاء يُطلب منك سبب الإلغاء.'},
  {sel:'.or-pi',act:OPENORD,t:'اكتب السعر لكل صنف قبل الضريبة، ويُحسب الإجمالي تلقائيًا.'},
  {sel:'.or-docs',act:OPENORD,t:'مستندات الطلب: ارفع عرض سعر أو فاتورة ليفتحها العميل داخل البوابة.'},
  {sel:'button[data-or="save"]',act:OPENORD,t:'«حفظ الحالة والأسعار»: يحفظ ما غيّرته ويصل التنبيه للعميل.'}]},
 chats:{portal:true,title:'التواصل مع العميل',go:GO('chats'),steps:[
  {sel:'#sc-q',t:'ابحث عن محادثة باسم العميل.'},
  {sel:'#sc-list',t:'المحادثات: لكل عميل محادثة واحدة، وتظهر عليها عدد الرسائل الجديدة.'},
  {sel:'#sc-chat',t:'اكتب ردك هنا. يظهر لك ملخص إجابات العميل وتنبيه حيّ حين يكتب.'}]},
 returns:{portal:true,title:'المرتجعات',go:GO('returns'),steps:[
  {sel:'#rt-q',t:'ابحث برقم الطلب أو باسم العميل.'},
  {sel:'#rt-sf',t:'صفِّ الطلبات حسب حالة الإرجاع.'},
  {sel:'#rt-list',t:'افتح الطلب لتقبله أو ترفضه، ولكل حالة لونها.'}]},
 dash:{portal:true,title:'لوحة المتابعة',go:GO('dash'),steps:[
  {sel:'#db-body',t:'ملخص الطلبات: الجديدة وبانتظار التسعير وقيد التجهيز والجاهزة، ومبيعات ٣٠ يومًا وصافيها بعد المرتجعات، وأكثر الأصناف والعملاء طلبًا، وآخر الطلبات.'},
  {sel:'[data-db="reload"]',t:'«تحديث»: أعد تحميل الأرقام الآن.'}]},
 pstats:{portal:true,title:'الإحصاءات',go:GO('pstats'),steps:[
  {sel:'#ps-tabs',t:'تنقل بين «استخدام البوابة» و«المرتجعات» و«الشكاوى والاستفسارات».'},
  {sel:'#ps-body',t:'الأرقام والمخططات تتغير حسب التبويب والفترة المختارة.'}]},
 reports:{portal:true,title:'التقارير والأرباح',go:GO('rep-sales'),steps:[
  {sel:'#rp-from',t:'حدّد بداية الفترة.'},
  {sel:'#rp-to',t:'وحدّد نهايتها.'},
  {sel:'#rp-per',t:'اختر تجميع النتائج يوميًا أو شهريًا أو سنويًا.'},
  {sel:'#rp-st',t:'صفِّ حسب حالة الطلب.'},
  {sel:'#rp-body',t:'تظهر هنا النتائج، ويمكن تنزيلها.'}]},
 asstock:{pg:'asas-stock',title:'المخزون من أساس',go:GO('asas-stock'),steps:[
  {sel:'#as-top',t:'ملخص المخزون كما يأتي من أساس.'},
  {sel:'#as-q',t:'ابحث برقم الصنف أو الاسم أو التصنيف.'},
  {sel:'#as-cnt',t:'عدد الأصناف المعروضة بعد البحث والتصفية.'},
  {sel:'[data-as="inb"]',t:'«بضاعة في الطريق»: طلبات الشراء من الموردين التي لم تصل بعد.'},
  {sel:'.stk-bf',t:'التصفية: كل الأصناف، أو كميتها صفر أو أقل، أو سعرها مرتفع عن التكلفة (لمن له صلاحية رؤية التكلفة).'},
  {sel:'#as-body',t:'جدول الأصناف: الكمية والتكلفة وأدنى سعر وسعر الجملة والبيع.'}]},
 asbuy:{pg:'asas-buy',title:'قائمة الشراء',go:GO('asas-buy'),steps:[
  {sel:'#by-q',t:'ابحث برقم الصنف أو اسمه.'},
  {sel:'[data-by="ai"]',t:'«رأي بصير»: يقرأ المبيعات والكميات من أساس ويقترح ما يُشترى الآن وما يُراقب.'},
  {sel:'[data-by="export"]',t:'«عرض القائمة وتصديرها»: يجمع الأصناف التي حددتها بكمياتها، ويُنزَّل الملف من «التنزيلات».'},
  {sel:'#by-body',t:'حدّد الأصناف بالمربع، واكتب الكمية المطلوبة لكل صنف. العمود «يكفي» يبيّن كم يومًا تكفيك الكمية الحالية.'}]},
 asrecv:{pg:'asas-recv',title:'ذمم العملاء',go:GO('asas-recv'),steps:[
  {sel:'#rc-top',t:'إجمالي الذمم وعدد العملاء كما يأتي من أساس.'},
  {sel:'#rc-q',t:'ابحث برقم العميل أو اسمه أو جواله.'},
  {sel:'[data-rc="f"]',t:'التصفية: من عليهم رصيد، ومن تجاوزوا الحد، وأصحاب الأرصدة الدائنة، أو الكل.'},
  {sel:'#rc-body',t:'رصيد كل عميل.'},
  {sel:'[data-rc="reload"]',t:'«تحديث»: أعد جلب الأرقام الآن.'}]},
 asrcpt:{pg:'asas-rcpt',title:'سندات القبض',go:GO('asas-rcpt'),steps:[
  {sel:'#rcpt-top',t:'زر «تحديث» يعيد الجلب الآن.'},
  {sel:'#rc-q',t:'ابحث برقم السند أو باسم العميل.'},
  {sel:'#rc-rec',t:'التحصيل بالأرقام وطرق الدفع، ثم جدول السندات.'}]},
 asfin:{pg:'asas-fin',title:'التقارير المالية',go:GO('asas-fin'),steps:[
  {sel:'#rcpt-top',t:'زر «تحديث» يعيد الجلب.'},
  {sel:'[data-rc="bsrdig"]',t:'«ملخّص الأسبوع»: يلخّص «بصير» وضع التحصيل.'},
  {sel:'[data-rc="bsrchat"]',t:'«اسأل بصير»: اكتب سؤالك عن العملاء والسداد.'},
  {sel:'[data-rc="thr"]',t:'اختر مدة التأخر التي تعدّ العميل متأخرًا بعدها.'},
  {sel:'#rc-rec',t:'خطة اليوم: من نتصل به أو نراسله الآن مع السبب وتوصية بصير. ثم الإنذار المبكر، ثم العملاء الصامتون، ثم سلوك السداد.'}]},
 asstmt:{pg:'asas-stmt',title:'كشف الحساب',go:GO('asas-stmt'),steps:[
  {sel:'#stm-q',t:'ابحث عن العميل برقم حسابه أو اسمه أو جواله.'},
  {sel:'#stm-list',t:'القائمة تبدأ بأعلى الأرصدة. اضغط «عرض الكشف» لجلب كشف العميل من أساس.'},
  {sel:'#stm-from',t:'«من تاريخ» و«إلى تاريخ»: حدّد فترة الكشف.'},
  {sel:'#stm-view',t:'قراءة سريعة للعميل، ثم الفواتير التي تجاوزت الحد وحركة الحساب.'},
  {sel:'#stm-view [data-rc="wa"]',t:'زر الواتساب: يرسل صورة الكشف مع رسالة التحصيل.'}]},
 asbook:{pg:'asas-book',title:'حجز البضاعة',go:GO('asas-book'),steps:[
  {sel:'#bk-q',t:'ابحث برقم الحجز أو باسم العميل أو المندوب.'},
  {sel:'[data-bk="f"]',t:'صفِّ الحجوزات حسب حالتها في أساس.'},
  {sel:'[data-bk="view"]',t:'«عرض»: يفتح أصناف الحجز كما هي في أساس.'},
  {sel:'[data-bk="cancel"]',t:'«إلغاء»: اختر سببًا فيُحذف الحجز وعرض السعر المرتبط به من أساس نهائيًا، وتُحفظ نسخة من الحجز في «أرشيف الإلغاء».'},
  {sel:'[data-bk="reload"]',t:'«تحديث»: أعد جلب الحجوزات الآن.'}]},
 asoffer:{pg:'asas-offer',title:'عروض العملاء',go:GO('asas-offer'),steps:[
  {sel:'#of-q',t:'ابحث برقم العرض أو باسم العميل أو المندوب.'},
  {sel:'[data-of="f"]',t:'صفِّ العروض حسب الحالة كما تأتي من أساس.'},
  {sel:'[data-of="view"]',t:'«عرض»: يفتح أصناف العرض كما هي في أساس.'},
  {sel:'[data-pop="ofwa"]',t:'أيقونة واتساب: أرسل العرض للعميل، أو إلى رقم تكتبه.'},
  {sel:'[data-of="book"]',t:'«حوّل إلى حجز»: بعد تأكيدك ينشئ حجز بضاعة من العرض ثم يحذف العرض.'},
  {sel:'[data-of="cancel"]',t:'«حذف»: يحذف العرض من أساس نهائيًا بعد تأكيدك.'},
  {sel:'[data-of="reload"]',t:'«تحديث»: أعد جلب العروض الآن.'}]},
 asarch:{pg:'asas-arch',title:'أرشيف الإلغاء',go:GO('asas-arch'),steps:[
  {sel:'#ar-q',t:'ابحث برقم الحجز أو العميل أو السبب.'},
  {sel:'[data-ar="view"]',t:'«عرض»: يفتح النسخة المحفوظة من الحجز الملغى مع السبب ومن ألغاه ومتى.'}]},
 inputs:{pg:'inputs',title:'المدخلات',go:GO('inputs'),steps:[
  {sel:'[data-inp="cam"]',t:'«تصوير»: صوّر السند أو الفاتورة، فيحدد «بصير» نوعه ويقرأ تاريخه وطرفه ومبلغه.'},
  {sel:'[data-inp="manual"]',t:'«إدخال يدوي»: اكتب البيانات بنفسك، وأرفق الملف قبل «اعتمد».'},
  {sel:'[data-inp="file"]',t:'«إرفاق ملفات»: لمستند محفوظ في جهازك، ملفًا PDF أو Excel أو صورة من المعرض. أما التقاط صورة جديدة فبزر «تصوير».'},
  {sel:'[data-inp="f"]',t:'تبويبات البنود: سندات القبض وفواتير الشحن والبوليصة والبنزين والمشتريات الخدمية.'},
  {sel:'[data-inp="det"]',t:'«التفاصيل»: يفتح بيانات المدخل وملفه.'},
  {sel:'[data-inp="del"]',t:'«حذف»: يحذف المدخل وملفه من البرنامج بعد اختيار السبب. لا يمسّ أساس.'},
  {sel:'[data-inp="cam"]',t:'بعد التصوير راجع القراءة ثم «اعتمد»: سند القبض وفاتورة المشتريات يُنشآن في أساس. الشحن والبوليصة يلزمهما عدد الطرود، ولا تُقبل فاتورة بلا رقم فاتورة ورقم ضريبي. «البيان» وصف المستند، و«الملاحظة» لك.'}]},
 purch:{pg:'purch',title:'المشتريات',go:GO('purch'),steps:[
  {sel:'[data-pu="tab"][data-k="inv"]',t:'«الفواتير»: فواتير المشتريات من أساس.'},
  {sel:'#pu-q',t:'ابحث باسم المورد أو رقم الفاتورة أو رقم الصنف.'},
  {sel:'[data-pu="det"]',t:'«التفاصيل»: أصناف الفاتورة.'},
  {sel:'[data-pu="tab"][data-k="sup"]',t:'«الموردون»: مشترياتك من كل مورد.'},
  {sel:'[data-pu="tab"][data-k="pr"]',t:'«تغيّر الأسعار»: الأصناف التي تغيّر سعر شرائها.'}]},
 preview:{portal:true,title:'معاينة واجهة العميل',go:GO('customers'),steps:[
  {sel:'[data-pvw]',t:'«معاينة واجهة العميل»: ترى البوابة كما يراها عميلك دون إرسال طلبات.'}]}
};
const HELP=[
 {g:'البداية والحساب',q:'كيف أغيّر المظهر بين الداكن والفاتح؟',tour:'theme'},
 {g:'البداية والحساب',q:'كيف أغيّر كلمة المرور؟',tour:'password'},
 {g:'البداية والحساب',q:'كيف أسجّل الخروج؟',tour:'logout'},
 {g:'البداية والحساب',q:'كيف أضيف موظفًا وأحدد صلاحياته؟',tour:'staff'},
 {g:'البداية والحساب',q:'أين أجد الملفات التي صدّرتها؟',tour:'downloads'},
 {g:'البداية والحساب',q:'كيف أعدّل قائمة الدوائر الحكومية؟',tour:'gov',feat:'gov'},
 {g:'المقارنة',q:'كيف أقارن عروض الموردين وماذا يفعل كل زر؟',tour:'compare'},
 {g:'المقارنة',q:'كيف أعمل مقارنة خاصة لأصناف أختارها؟',tour:'special'},
 {g:'المقارنة',q:'كيف أنزّل نتيجة المقارنة بصيغة PDF أو Excel؟',tour:'download'},
 {g:'المقارنة',q:'كيف أسمّي الشركات بأسمائها الحقيقية؟',tour:'rename'},
 {g:'عرض سعر',q:'كيف أنشئ عرض سعر لعميلي؟',tour:'quote'},
 {g:'عرض سعر',q:'كيف أعمل عرضًا لعميل وأعتمده؟',tour:'custquote',pg:'asas-offer'},
 {g:'عرض سعر',q:'كيف أضيف صنفًا لم يرد في ملفي؟',tour:'manual'},
 {g:'عرض سعر',q:'كيف أخفي الأسعار من العرض؟',tour:'hideprices'},
 {g:'عرض سعر',q:'كيف أتراجع عن حذف أو إضافة؟',tour:'undo'},
 {g:'المقارنات السابقة وعروضي',q:'أين أجد المقارنات المحفوظة؟',tour:'history'},
 {g:'المقارنات السابقة وعروضي',q:'كيف أحفظ عروضي وأراجعها؟',tour:'mine'},
 {g:'المقارنات السابقة وعروضي',q:'كيف أرتّب القائمة؟',tour:'history'},
 {g:'حسب الصلاحية',q:'كيف أحدّث المخزون وأعرف الأصناف المنخفضة؟',tour:'stock',feat:'stock',noPg:'asas-stock'},
 {g:'حسب الصلاحية',q:'كيف أنظّم ملفاتي في مجلدات؟',tour:'vault',feat:'vault'},
 {g:'بوابة الطلبات',q:'كيف أضيف عميلًا وأفتح له الدخول؟',tour:'customers',portal:true},
 {g:'بوابة الطلبات',q:'كيف أدير دليل الأصناف؟',tour:'catalog',portal:true},
 {g:'بوابة الطلبات',q:'كيف أستقبل الطلبات وأسعّرها وأرفع الفاتورة؟',tour:'orders',portal:true},
 {g:'بوابة الطلبات',q:'كيف أردّ على استفسارات العملاء وشكاواهم؟',tour:'chats',portal:true},
 {g:'بوابة الطلبات',q:'كيف أراجع طلبات الإرجاع؟',tour:'returns',portal:true},
 {g:'بوابة الطلبات',q:'كيف أتابع المبيعات في لوحة المتابعة؟',tour:'dash',portal:true},
 {g:'بوابة الطلبات',q:'كيف أقرأ الإحصاءات؟',tour:'pstats',portal:true},
 {g:'بوابة الطلبات',q:'كيف أعاين واجهة العميل؟',tour:'preview',portal:true},
 {g:'مركز العمليات',q:'كيف أقرأ المخزون من أساس؟',tour:'asstock',pg:'asas-stock'},
 {g:'مركز العمليات',q:'كيف أبني قائمة الشراء؟',tour:'asbuy',pg:'asas-buy'},
 {g:'مركز العمليات',q:'كيف أتابع ذمم العملاء؟',tour:'asrecv',pg:'asas-recv'},
 {g:'مركز العمليات',q:'كيف أتابع سندات القبض والتحصيل؟',tour:'asrcpt',pg:'asas-rcpt'},
 {g:'مركز العمليات',q:'كيف أتابع العملاء الصامتين وسلوك السداد؟',tour:'asfin',pg:'asas-fin'},
 {g:'مركز العمليات',q:'كيف أتابع المشتريات وتغيّر أسعارها؟',tour:'purch',pg:'purch'},
 {g:'مركز العمليات',q:'كيف أقرأ كشف حساب عميل؟',tour:'asstmt',pg:'asas-stmt'},
 {g:'مركز العمليات',q:'كيف أراجع حجز البضاعة وألغيه؟',tour:'asbook',pg:'asas-book'},
 {g:'مركز العمليات',q:'كيف أراجع عروض العملاء وألغيها؟',tour:'asoffer',pg:'asas-offer'},
 {g:'مركز العمليات',q:'أين أجد ما أُلغي؟',tour:'asarch',pg:'asas-arch'},
 {g:'مركز العمليات',q:'كيف أُدخل سندًا أو فاتورة بالتصوير؟',tour:'inputs',pg:'inputs'}
];
const has=p=>typeof asasPg==='function'&&asasPg(p);
const ok=o=>(!o.feat||typeof coFeat!=='function'||coFeat(o.feat))&&(!o.portal||(typeof portalOk==='function'&&portalOk()&&typeof superOk==='function'&&superOk()))&&(!o.admin||(typeof superOk==='function'&&superOk()))&&(!o.pg||has(o.pg))&&(!o.noPg||!has(o.noPg));
const css=`#bwt-r{position:fixed;z-index:99998;border-radius:14px;pointer-events:none;box-shadow:0 0 0 9999px rgba(0,0,0,.6),0 0 0 3px var(--accent-fill,#d6382f),0 0 26px 6px color-mix(in srgb,var(--accent-fill,#d6382f) 55%,transparent);transition:all .45s cubic-bezier(.4,0,.2,1)}
#bwt-r::after{content:"";position:absolute;inset:-6px;border-radius:18px;border:2px solid var(--accent-fill,#d6382f);animation:bwp 1.4s ease-out infinite}
@keyframes bwp{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}
#bwt-c{position:fixed;z-index:99999;box-sizing:border-box;width:min(340px,calc(100vw - 32px));max-width:calc(100vw - 32px);direction:rtl;background:var(--panel);color:var(--ink);border-radius:18px;padding:14px 16px;font-family:var(--font-body,Cairo,system-ui,sans-serif);box-shadow:0 18px 50px rgba(0,0,0,.45),0 0 0 1.5px var(--accent-fill,#d6382f);transition:top .45s,left .45s,opacity .25s;overflow:hidden}
#bwt-c *{box-sizing:border-box}
#bwt-c b{color:var(--accent-fill,#d6382f);font-weight:900}#bwt-c p{margin:6px 0 12px;font-size:15px;font-weight:700;line-height:1.8;overflow-wrap:anywhere}
#bwt-c .h{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--ink2)}
#bwt-c .bar{display:flex;gap:4px;margin:0 0 12px;flex-wrap:wrap}#bwt-c .bar i{flex:1;min-width:8px;max-width:22px;height:4px;border-radius:2px;background:var(--line)}#bwt-c .bar i.on{background:var(--accent-fill,#d6382f)}
#bwt-c .f{display:flex;gap:8px;width:100%}#bwt-c button{font:inherit;font-weight:800;font-size:14px;border:0;border-radius:12px;padding:9px 14px;cursor:pointer}
#bwt-c .n{background:var(--accent-fill,#d6382f);color:#fff;flex:1}#bwt-c .p{background:var(--panel2);color:var(--ink)}#bwt-c .x{background:none;color:var(--ink2);padding:0;font-size:12px}`;
let st=null,raf=0,seq=0;
function q(sel){const m=sel.match(/^(.*?):has-text\("([^"]*)"\)(.*)$/);if(!m)return document.querySelector(sel);
  return [...document.querySelectorAll(m[1]||'*')].find(e=>e.offsetParent&&e.innerText&&e.innerText.includes(m[2]))||null}
function el(h){const d=document.createElement('div');d.innerHTML=h;return d.firstChild}
function fmt(t){return t.replace(/«([^»]*)»/g,'<b>$1</b>')}
function place(){
  if(!st)return; const s=st.steps[st.i], e=q(s.sel); const r=st.r,c=st.c;
  /* على الجوال: ما كان داخل قائمة الأقسام المنزلقة تُفتح له القائمة، وغيره تُغلق */
  if(e&&innerWidth<=820)document.body.classList.toggle('mnu-open',!!e.closest('.side'));
  if(e){const vh=innerHeight,ch=c.offsetHeight||150;
    /* لا يُعاد التمرير في كل إطار: مرة لكل خطوة؛ والعنصر الطويل يُرفع أعلى الشاشة ليبقى تحته مكان للبطاقة */
    if(st.scr!==st.i+':'+Math.round(e.offsetHeight)){st.scr=st.i+':'+Math.round(e.offsetHeight);e.scrollIntoView({block:e.offsetHeight+ch+40>vh?'start':'nearest'});
      if(innerWidth<=820&&!e.closest('.side,dialog')){const t=e.getBoundingClientRect();if(t.top<70)scrollBy(0,t.top-70);else if(t.bottom+ch+24>vh&&t.height+ch+100<vh)scrollBy(0,t.bottom+ch+24-vh)}}
    const b=e.getBoundingClientRect(),p=8;
    Object.assign(r.style,{top:b.top-p+'px',left:b.left-p+'px',width:b.width+2*p+'px',height:b.height+2*p+'px',opacity:1});
    const cw=c.offsetWidth||360;let top=b.bottom+p+16;if(top+ch>vh-12){top=b.top-p-16-ch;if(top<12)top=vh-ch-12}
    let left=Math.min(innerWidth-cw-16,Math.max(16,b.left+b.width/2-cw/2));c.style.top=top+'px';c.style.left=left+'px'}
  else{r.style.opacity=0;c.style.top=(innerHeight-c.offsetHeight)/2+'px';c.style.left=(innerWidth-c.offsetWidth)/2+'px'}
  raf=requestAnimationFrame(place)}
function host(){return document.querySelector('dialog[open]')||document.body}
function show(i){st.i=i;const s=st.steps[i],n=st.steps.length;
  if(s.act){try{s.act()}catch(e){}st.opened=true}
  setTimeout(()=>{if(st){const h=host();st.r.parentNode!==h&&h.append(st.r,st.c)}},350);
  st.c.innerHTML=`<div class="h"><span>${st.title} · ${i+1} من ${n}</span><button class="x">إنهاء</button></div><p>${fmt(s.t)}</p><div class="bar">${st.steps.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div><div class="f">${i?'<button class="p">السابق</button>':''}<button class="n">${i==n-1?'تم':'التالي'}</button></div>`;
  st.c.querySelector('.n').onclick=()=>i==n-1?end():show(i+1);
  const p=st.c.querySelector('.p');p&&(p.onclick=()=>show(i-1));st.c.querySelector('.x').onclick=end}
function end(){seq++;document.body.classList.remove('mnu-open');window.__bwTourOn=false;cancelAnimationFrame(raf);document.querySelectorAll('dialog[open]').forEach(d=>{if(st&&st.opened&&d.id!=='help-d')try{d.close()}catch(e){}});st&&(st.r.remove(),st.c.remove());st=null}
function start(k){
  const T=TOURS[k]; if(!T||!ok(T))return false;
  end(); if(!document.getElementById('bwt-s')){const s=document.createElement('style');s.id='bwt-s';s.textContent=css;document.head.appendChild(s)}
  /* أثناء الجولة لا تُفتح الصفحة الرئيسية فوق الشاشة، وإن كانت مفتوحة تُغلق */
  window.__bwTourOn=true; const hb=document.getElementById('hub'); if(hb&&!hb.hidden){hb.hidden=true;document.body.style.overflow=''}
  T.go&&T.go();
  /* تنتظر الجولة اكتمال تحميل الصفحة (الطلبات والعملاء تُجلب من الخادم) قبل أن تختار خطواتها، بدل أن تحذف خطوات لم تظهر عناصرها بعد */
  const me=seq, t0=Date.now(), run=()=>{ if(!window.__bwTourOn||me!==seq)return; /* جولة أحدث تلغي المنتظرة */
    const busy=!!document.querySelector('#hist .ldr,#hist [aria-busy="true"]'), hit=T.steps.some(x=>!x.act&&q(x.sel));
    if((busy||!hit)&&Date.now()-t0<9000){setTimeout(run,300);return}
    const o=T.steps.filter(x=>x.act||q(x.sel)); if(!o.length){o.push({sel:'body',t:'لا توجد عناصر لشرحها الآن. جرّب بعد إضافة بيانات إلى هذه الصفحة.'})}
    st={...T,steps:o,r:el('<div id="bwt-r"></div>'),c:el('<div id="bwt-c"></div>')};document.body.append(st.r,st.c);show(0);place()};
  setTimeout(run,800);return true}
window.bwTour={start,end,HELP,has,probe:k=>TOURS[k].steps.map(x=>[x.sel,!!q(x.sel)]),help:()=>HELP.filter(ok),list:()=>Object.keys(TOURS).filter(k=>ok(TOURS[k]))};
})();
