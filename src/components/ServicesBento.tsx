import { ArrowUpLeft, Camera } from 'lucide-react';
import { useState } from 'react';
import { SERVICES } from '../data/nervoData';

interface ServicesBentoProps {
  onSelectService: (serviceOptionValue: string) => void;
}

export function ServicesBento({ onSelectService }: ServicesBentoProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section id="services" className="py-16 sm:py-24 bg-white border-b border-slate-200">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-sm font-semibold text-[#1D4ED8] mb-2">خدماتنا</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              خدمات NERVO المتخصصة لنمو أعمالك
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 max-w-md">
            اختر الخدمة المطلوبة من البطاقات التالية للانتقال مباشرة إلى نموذج الحجز.
          </p>
        </div>

        {/* Clean Uniform Product/Service Cards: Medium Image -> Service Text -> Styled Colored Button */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((service) => {
            const isFailed = failedImages[service.id];
            return (
              <article
                key={service.id}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  {/* 1. Medium-Sized Image */}
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 border-b border-slate-200">
                    {isFailed ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center">
                        <Camera className="w-7 h-7 mb-2 text-slate-400" />
                        <span className="text-xs font-medium">{service.title}</span>
                      </div>
                    ) : (
                      <img
                        src={service.imageSrc}
                        alt={service.imageAlt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [service.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>

                  {/* 2. Service Text Underneath */}
                  <div className="p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-bold text-[#1D4ED8] tabular-nums">
                        {service.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{service.subtitle}</span>
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 leading-snug">
                      {service.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                {/* 3. Nicely Styled Colored Button Underneath */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectService(service.serviceOptionValue)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.98] rounded-xl shadow-xs transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                  >
                    <span>اطلب الخدمة الآن</span>
                    <ArrowUpLeft className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
