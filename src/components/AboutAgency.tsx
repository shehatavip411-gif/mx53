import { PROOF_METRICS } from '../data/nervoData';

export function AboutAgency() {
  return (
    <section id="about" className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="max-w-3xl space-y-4 mb-12">
          <p className="text-sm font-semibold text-[#1D4ED8]">عن شركة NERVO</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 leading-snug">
            نجمع بين التسويق الإلكتروني والتصوير الاحترافي والإعلان الصحفي
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            شركة <strong className="font-semibold text-slate-900">NERVO</strong> متخصصة في بناء الحضور الرقمي والتجاري للمشروعات والمحلات والشركات والمطاعم والمصانع. ننفذ جلسات تصوير احترافية بأحدث الكاميرات وبجميع أنواع الجودة، وندير الحملات الممولة على فيسبوك وإنستجرام، بالإضافة إلى حجز وتنسيق الإعلانات في الجرائد، كما نقدم خدماتنا أونلاين في جميع المحافظات.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700">
            <span>
              <strong className="font-semibold text-slate-900">العنوان:</strong> محافظة الجيزة - نصر الدين
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              <strong className="font-semibold text-slate-900">رقم التسجيل الضريبي:</strong>{' '}
              <span dir="ltr" className="tabular-nums font-medium">
                100-972-632
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-[#1D4ED8]">نقدم خدماتنا أونلاين</span>
          </div>
        </div>

        {/* Neat 4-Column Structured Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-2xl bg-white divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 overflow-hidden">
          {PROOF_METRICS.map((metric) => (
            <div key={metric.label} className="p-6 space-y-1.5">
              <div className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums">
                {metric.value}
              </div>
              <div className="text-sm font-semibold text-slate-900">{metric.label}</div>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{metric.context}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
