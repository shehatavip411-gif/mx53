import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { FormEvent, RefObject, useState } from 'react';
import { EGYPT_GOVERNORATES, SERVICE_OPTIONS } from '../data/nervoData';

export interface SubmittedRequest {
  id?: number;
  referenceId: string;
  service: string;
  name: string;
  governorate: string;
  phone: string;
  details: string;
  createdAt: string;
}

interface ServiceRequestFormProps {
  selectedService: string;
  onServiceChange: (service: string) => void;
  nameInputRef: RefObject<HTMLInputElement | null>;
}

interface FormErrors {
  service?: string;
  name?: string;
  governorate?: string;
  phone?: string;
  details?: string;
  submit?: string;
}

export function ServiceRequestForm({
  selectedService,
  onServiceChange,
  nameInputRef,
}: ServiceRequestFormProps) {
  const [name, setName] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [latestConfirmation, setLatestConfirmation] = useState<SubmittedRequest | null>(null);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!selectedService.trim()) {
      nextErrors.service = 'يرجى اختيار الخدمة المطلوبة.';
    }
    if (name.trim().length < 2) {
      nextErrors.name = 'يرجى كتابة الاسم بشكل صحيح.';
    }
    if (!governorate) {
      nextErrors.governorate = 'يرجى اختيار المحافظة.';
    }
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    if (!/^(\+?\d{10,15}|01[0125]\d{8})$/.test(cleanPhone)) {
      nextErrors.phone = 'يرجى إدخال رقم تواصل صحيح (مثال: 01012345678).';
    }
    if (details.trim().length < 5) {
      nextErrors.details = 'يرجى كتابة تفاصيل الخدمة المطلوبة.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service: selectedService,
          name: name.trim(),
          governorate,
          phone: phone.trim(),
          details: details.trim(),
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        lead?: SubmittedRequest;
      };

      if (!response.ok || !data.ok || !data.lead) {
        setErrors({ submit: data.error || 'تعذر إرسال الطلب. حاول مرة أخرى.' });
        return;
      }

      setLatestConfirmation(data.lead);
      setName('');
      setGovernorate('');
      setPhone('');
      setDetails('');
      setErrors({});
    } catch {
      setErrors({ submit: 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="apply-form" className="py-16 sm:py-24 bg-[#F8FAFC]">
      <div className="max-w-[740px] mx-auto px-4 sm:px-6">
        <div className="text-center space-y-3 mb-10">
          <p className="text-sm font-semibold text-[#1D4ED8]">قدم الآن</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-950">
            اكتب الخدمة اللي عايزها وهنكلمك
          </h2>
          <p className="text-base text-slate-600 max-w-xl mx-auto">
            املأ النموذج التالي وسيتواصل معك فريق NERVO مباشرة لتحديد التفاصيل والبدء في التنفيذ.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs">
          {latestConfirmation ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-950">
                    تم استلام طلبك بنجاح
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 mt-1">
                    شكرًا لك يا {latestConfirmation.name}. سنتواصل معك على الرقم{' '}
                    <span dir="ltr" className="font-semibold text-slate-950 tabular-nums">
                      {latestConfirmation.phone}
                    </span>{' '}
                    في أقرب وقت.
                  </p>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                  <span className="text-slate-500">رقم الطلب</span>
                  <span dir="ltr" className="font-bold text-slate-950 tabular-nums">
                    {latestConfirmation.referenceId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 shrink-0">الخدمة</span>
                  <span className="font-semibold text-slate-950 text-left">
                    {latestConfirmation.service}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 shrink-0">المحافظة</span>
                  <span className="font-medium text-slate-950">
                    {latestConfirmation.governorate}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-slate-200">
                  <span className="text-slate-500 block mb-1">تفاصيل الخدمة</span>
                  <p className="text-slate-800 leading-relaxed">{latestConfirmation.details}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLatestConfirmation(null)}
                className="w-full sm:w-auto px-7 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer"
              >
                تقديم طلب جديد
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {errors.submit && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errors.submit}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="service-select"
                  className="block text-sm font-semibold text-slate-900 mb-2"
                >
                  اختر الخدمة المطلوبة
                </label>
                <select
                  id="service-select"
                  value={selectedService}
                  onChange={(e) => {
                    onServiceChange(e.target.value);
                    if (errors.service) setErrors((prev) => ({ ...prev, service: undefined }));
                  }}
                  className={`w-full h-12 px-4 rounded-xl bg-white border text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                    errors.service ? 'border-red-600' : 'border-slate-300'
                  }`}
                >
                  <option value="">-- اختر الخدمة المطلوبة --</option>
                  {SERVICE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {errors.service && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.service}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="client-name"
                    className="block text-sm font-semibold text-slate-900 mb-2"
                  >
                    الاسم
                  </label>
                  <input
                    ref={nameInputRef}
                    id="client-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="اكتب اسمك"
                    className={`w-full h-12 px-4 rounded-xl bg-white border text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                      errors.name ? 'border-red-600' : 'border-slate-300'
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="client-governorate"
                    className="block text-sm font-semibold text-slate-900 mb-2"
                  >
                    المحافظة
                  </label>
                  <select
                    id="client-governorate"
                    value={governorate}
                    onChange={(e) => {
                      setGovernorate(e.target.value);
                      if (errors.governorate) {
                        setErrors((prev) => ({ ...prev, governorate: undefined }));
                      }
                    }}
                    className={`w-full h-12 px-4 rounded-xl bg-white border text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                      errors.governorate ? 'border-red-600' : 'border-slate-300'
                    }`}
                  >
                    <option value="">-- اختر المحافظة --</option>
                    {EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                  {errors.governorate && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.governorate}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="client-phone"
                  className="block text-sm font-semibold text-slate-900 mb-2"
                >
                  رقم للتواصل
                </label>
                <input
                  id="client-phone"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="01012345678"
                  className={`w-full h-12 px-4 rounded-xl bg-white border text-right text-sm sm:text-base text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                    errors.phone ? 'border-red-600' : 'border-slate-300'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.phone}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="service-details"
                  className="block text-sm font-semibold text-slate-900 mb-2"
                >
                  اكتب الخدمة اللي عايزها وهنكلمك
                </label>
                <textarea
                  id="service-details"
                  rows={4}
                  value={details}
                  onChange={(e) => {
                    setDetails(e.target.value);
                    if (errors.details) setErrors((prev) => ({ ...prev, details: undefined }));
                  }}
                  placeholder="اكتب الخدمة اللي عايزها وتفاصيل مشروعك (محل، مطعم، شركة، مصنع، إعلان فيسبوك أو إنستجرام أو جريدة)..."
                  className={`w-full p-4 rounded-xl bg-white border text-sm sm:text-base text-slate-900 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] resize-y ${
                    errors.details ? 'border-red-600' : 'border-slate-300'
                  }`}
                />
                {errors.details && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.details}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-13 inline-flex items-center justify-center gap-2 text-base font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'جاري إرسال الطلب...' : 'تأكيد'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
