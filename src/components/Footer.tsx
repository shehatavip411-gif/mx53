export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-10">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-bold tracking-tight text-slate-950">
              NERVO
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-sm text-slate-500">
              للتسويق الإلكتروني والإنتاج المرئي والإعلانات الصحفية
            </span>
          </div>

          <nav aria-label="روابط التذييل" className="flex items-center gap-6 text-sm text-slate-600">
            <a href="#showcase" className="hover:text-slate-950 transition-colors whitespace-nowrap">
              أعمالنا
            </a>
            <a href="#about" className="hover:text-slate-950 transition-colors whitespace-nowrap">
              عن الشركة
            </a>
            <a href="#services" className="hover:text-slate-950 transition-colors whitespace-nowrap">
              خدماتنا
            </a>
            <a href="#apply-form" className="hover:text-slate-950 transition-colors whitespace-nowrap">
              قدم الآن
            </a>
          </nav>
        </div>

        <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>العنوان: محافظة الجيزة - نصر الدين</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              رقم التسجيل الضريبي:{' '}
              <span dir="ltr" className="tabular-nums font-medium text-slate-700">
                100-972-632
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-slate-700">نقدم خدماتنا أونلاين</span>
          </div>

          <p className="tabular-nums shrink-0">© 2023 NERVO. جميع الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}
