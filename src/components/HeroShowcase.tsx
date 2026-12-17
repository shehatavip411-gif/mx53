import { ArrowDownLeft, Camera, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SHOWCASE_SLIDES } from '../data/nervoData';

interface HeroShowcaseProps {
  onApplyClick: () => void;
  onSelectServiceFromSlide: (serviceId: string) => void;
}

export function HeroShowcase({ onApplyClick, onSelectServiceFromSlide }: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const currentSlide = SHOWCASE_SLIDES[activeIndex];

  const goToNext = () => {
    setActiveIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
  };

  const goToPrev = () => {
    setActiveIndex((prev) => (prev - 1 + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length);
  };

  return (
    <section id="showcase" className="bg-white pt-10 pb-16 sm:pt-16 sm:pb-24 border-b border-slate-200">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Right Column: Clear Value Proposition & Single Primary CTA */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#1D4ED8]">
                شركة NERVO للتسويق الإلكتروني
              </p>
              <h1
                className="font-display font-bold text-slate-950 leading-[1.22]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
              >
                تسويق رقمي وتصوير تجاري احترافي يضاعف مبيعات مشروعك
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                ندير إعلاناتك الممولة على فيسبوك وإنستجرام، ونصور محلك أو شركتك أو مطعمك أو مصنعك بأحدث الكاميرات وجميع أنواع الجودة، وننفذ إعلاناتك الرسمية في الجرائد.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onApplyClick}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-base font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>قدم الآن</span>
                <ArrowDownLeft className="w-4 h-4" />
              </button>
              <a
                href="#services"
                className="px-5 py-3.5 text-sm font-semibold text-slate-700 hover:text-slate-950 border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                عرض الخدمات
              </a>
            </div>
          </div>

          {/* Left Column: Clean 6-Image Animated Showcase Frame */}
          <div
            className="lg:col-span-7"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
              {/* 16:9 Clean Animated Image Stage */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                {SHOWCASE_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  const isFailed = failedImages[slide.id];
                  return (
                    <div
                      key={slide.id}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                        isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      {isFailed ? (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 p-6 text-center">
                          <Camera className="w-9 h-9 mb-2 text-slate-400" />
                          <p className="font-display text-base font-semibold text-white">
                            {slide.category}
                          </p>
                        </div>
                      ) : (
                        <img
                          src={slide.imageSrc}
                          alt={slide.imageAlt}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                          }
                          className={`w-full h-full object-cover ${
                            isActive ? 'nervo-slide-active' : ''
                          }`}
                        />
                      )}
                    </div>
                  );
                })}

                {/* Minimal Prev / Next Arrows */}
                <button
                  type="button"
                  onClick={goToPrev}
                  aria-label="الصورة السابقة"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="الصورة التالية"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>

              {/* Clean Caption & 6-Slide Selector Bar Below Image (Zero Clutter Over Image) */}
              <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
                      <span className="tabular-nums text-[#1D4ED8] font-semibold">
                        {currentSlide.indexLabel} / 06
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentSlide.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentSlide.qualitySpec}</span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                      {currentSlide.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectServiceFromSlide(currentSlide.serviceId)}
                    className="text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer py-1"
                  >
                    اطلب الخدمة
                  </button>
                </div>

                {/* Clean 6-Segment Progress Bar */}
                <div className="grid grid-cols-6 gap-2" role="tablist" aria-label="التنقل بين الصور الست">
                  {SHOWCASE_SLIDES.map((slide, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`صورة ${idx + 1}: ${slide.category}`}
                        onClick={() => setActiveIndex(idx)}
                        className="group py-2 cursor-pointer focus-visible:outline-none"
                      >
                        <div
                          className={`h-1.5 w-full rounded-full transition-colors ${
                            isActive
                              ? 'bg-[#1D4ED8]'
                              : 'bg-slate-200 group-hover:bg-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
