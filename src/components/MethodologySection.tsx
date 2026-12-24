import React, { useState } from 'react';
import {
  Satellite,
  Sliders,
  ShieldCheck,
  Radar,
  Flame,
  Trees,
  Users,
  Wifi,
  CheckCircle2,
  XCircle,
  Ban
} from 'lucide-react';
import {
  ALGORITHM_STEPS,
  CORRELATION_INDICATORS_META,
  evaluateCorrelationGate,
  IndicatorEvaluation,
  ZoneContextType
} from '../data/mockData';

export const MethodologySection: React.FC = () => {
  const [zoneContext, setZoneContext] = useState<ZoneContextType>('remote_isolated');
  const [hasThermal, setHasThermal] = useState<boolean>(true);
  const [hasNdvi, setHasNdvi] = useState<boolean>(true);
  const [hasMovement, setHasMovement] = useState<boolean>(true);
  const [hasRf, setHasRf] = useState<boolean>(true);

  const isProtected = zoneContext !== 'remote_isolated';

  const simulatedIndicators: IndicatorEvaluation[] = [
    {
      key: 'nocturnal_thermal',
      label: 'الانبعاث الحراري الليلي',
      short_label: 'الحرارة الليلية',
      active: hasThermal,
      value_display: hasThermal ? '335.6 K' : '308.0 K',
      threshold_display: '> 328 K',
      score: hasThermal ? 96 : 15,
      detail: ''
    },
    {
      key: 'spectral_ndvi',
      label: 'الشذوذ الطيفي النباتي',
      short_label: 'الشذوذ الطيفي',
      active: hasNdvi,
      value_display: hasNdvi ? 'Δ +0.41' : 'Δ +0.02',
      threshold_display: 'Δ > +0.15',
      score: hasNdvi ? 93 : 10,
      detail: ''
    },
    {
      key: 'abnormal_movement',
      label: 'كثافة الحركة غير الطبيعية',
      short_label: 'الحركة المشبوهة',
      active: isProtected ? false : hasMovement,
      value_display: isProtected
        ? 'حركة عامة معتادة'
        : hasMovement
        ? '6 تجمعات / 14ي'
        : '0 تجمعات',
      threshold_display: '≥ 3 في موقع معزول',
      score: isProtected ? 0 : hasMovement ? 95 : 5,
      detail: ''
    },
    {
      key: 'unauthorized_rf',
      label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
      short_label: 'إشارات RF',
      active: isProtected ? false : hasRf,
      value_display: isProtected
        ? 'إشارات مدنية/مرخصة'
        : hasRf
        ? '4 أجهزة مشفّرة'
        : '0 أجهزة',
      threshold_display: '≥ 1 غير مصرح',
      score: isProtected ? 0 : hasRf ? 94 : 0,
      detail: ''
    }
  ];

  const suppressionReason =
    zoneContext === 'known_market'
      ? 'الموقع يقع داخل حراج أو سوق عام معروف — تُستثنى كثافة الحركة والاتصالات لحماية المواطنين والتجار.'
      : zoneContext === 'authorized_industrial'
      ? 'الموقع منطقة صناعية معتمدة — الانبعاث الحراري والترددات ناتجة عن منشآت مرخصة رسمياً.'
      : zoneContext === 'public_corridor'
      ? 'الموقع محور نقل واستراحة عامة — تجمع المركبات ليلاً نشاط سفر طبيعي معتاد.'
      : undefined;

  const gateResult = evaluateCorrelationGate(isProtected, simulatedIndicators, suppressionReason);

  const getMetaIcon = (key: string) => {
    switch (key) {
      case 'nocturnal_thermal':
        return <Flame className="w-5 h-5 text-amber-400" />;
      case 'spectral_ndvi':
        return <Trees className="w-5 h-5 text-emerald-400" />;
      case 'abnormal_movement':
        return <Users className="w-5 h-5 text-sky-400" />;
      case 'unauthorized_rf':
        return <Wifi className="w-5 h-5 text-red-400" />;
      default:
        return <Radar className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <section id="methodology" className="py-24 bg-[#05080f] relative border-t border-[#d4af37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 text-amber-300 text-xs font-bold mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>القسم الثاني: المنهجية الهندسية وبوابة تقاطع المؤشرات</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            لا إنذار دون <span className="gold-gradient-text">تقاطع المؤشرات الأربعة</span>
          </h2>

          <div className="w-24 h-1 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent mb-6" />

          <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
            يدمج «حِصْن» فلتر <strong className="text-emerald-400">سياق الحركة الجغرافي</strong> (لعزل الحراج والأسواق والمناطق الصناعية) مع <strong className="text-amber-300">بوابة تقاطع المؤشرات الأربعة</strong> لضمان حماية المواقع البريئة وتقليص البلاغات الكاذبة بنسبة 96%.
          </p>
        </div>

        {/* 1. The 4 Required Correlated Indicators Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
          {CORRELATION_INDICATORS_META.map((item, idx) => (
            <div
              key={item.key}
              className="rounded-2xl bg-[#090e18] border border-slate-800 hover:border-[#d4af37]/50 p-5 shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#0e1526] border border-slate-700 flex items-center justify-center">
                    {getMetaIcon(item.key)}
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#d4af37]/10 text-amber-300 border border-[#d4af37]/30">
                    مؤشر #{idx + 1}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mb-1">{item.title}</h3>
                <span className="text-[11px] font-mono text-slate-400 block mb-2.5">{item.en}</span>
                <p className="text-xs text-slate-300 leading-relaxed mb-4">{item.description}</p>
              </div>
              <div className="pt-3 border-t border-slate-800 text-[10px] font-mono text-amber-300/90">
                {item.source}
              </div>
            </div>
          ))}
        </div>

        {/* 2. Four Pipeline Stages */}
        <div className="mb-16">
          <div className="text-center mb-10">
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              مراحل التحقق والترشيد الميداني
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              من المسح الفضائي الواسع إلى التأكيد متعدد المؤشرات وحماية المواقع البريئة
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {ALGORITHM_STEPS.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl bg-[#090e18] border border-[#d4af37]/30 p-6 shadow-xl relative flex flex-col justify-between hover:border-amber-400 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#d4af37] to-amber-600 text-slate-950 font-black text-base flex items-center justify-center shadow-md shrink-0">
                      {step.step}
                    </span>
                    <span className="text-[10px] font-mono text-amber-300 bg-[#d4af37]/10 px-2 py-0.5 rounded border border-[#d4af37]/30 font-semibold text-center">
                      {step.highlight}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-white mb-1 group-hover:text-amber-300 transition-colors">
                    {step.title}
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400 block mb-3">{step.en}</span>
                  <p className="text-xs text-slate-300 leading-relaxed mb-4">{step.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <Satellite className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-400 truncate max-w-[180px]">{step.tech}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Interactive Multi-Indicator Intersection Gate Simulator */}
        <div className="rounded-2xl bg-gradient-to-br from-[#0c1322] to-[#070b13] border border-[#d4af37]/40 p-6 sm:p-8 shadow-[0_0_30px_rgba(212,175,55,0.15)]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <h3 className="text-xl font-bold text-white">
                  مختبر بوابة تقاطع المؤشرات وتصنيف المواقع
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                جرّب تبديل نوع الموقع (منطقة معزولة مقابل حراج/سوق أو صناعية) وفعّل المؤشرات الأربعة لترى متى يُصدر الإنذار ومتى يُمنع لحماية المواقع البريئة.
              </p>
            </div>

            <button
              onClick={() => {
                setZoneContext('remote_isolated');
                setHasThermal(true);
                setHasNdvi(true);
                setHasMovement(true);
                setHasRf(true);
              }}
              className="text-xs px-3.5 py-1.5 rounded-lg bg-[#d4af37]/10 hover:bg-[#d4af37]/20 border border-[#d4af37]/40 text-amber-300 font-semibold transition-colors cursor-pointer"
            >
              سيناريو وادي العقيق (4/4)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Controls */}
            <div className="lg:col-span-7 space-y-5">
              {/* Zone Context Selector */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2.5">
                  1. اختر السياق الجغرافي للموقع:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'remote_isolated' as ZoneContextType, label: 'منطقة نائية ومعزولة' },
                    { id: 'known_market' as ZoneContextType, label: 'حراج / سوق معروف' },
                    { id: 'authorized_industrial' as ZoneContextType, label: 'منطقة صناعية معتمدة' },
                    { id: 'public_corridor' as ZoneContextType, label: 'محور نقل عام' }
                  ].map((ctx) => (
                    <button
                      key={ctx.id}
                      onClick={() => setZoneContext(ctx.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        zoneContext === ctx.id
                          ? ctx.id === 'remote_isolated'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-[#080c16] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ctx.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Indicator Toggles */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2.5">
                  2. فعّل أو ألغِ المؤشرات المرصودة في نفس الإحداثي:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      checked: hasThermal,
                      toggle: () => setHasThermal(!hasThermal),
                      label: 'الانبعاث الحراري الليلي',
                      sub: 'Landsat TIRS / VIIRS (> 328K)',
                      icon: <Flame className="w-4 h-4 text-amber-400" />
                    },
                    {
                      checked: hasNdvi,
                      toggle: () => setHasNdvi(!hasNdvi),
                      label: 'الشذوذ الطيفي النباتي',
                      sub: 'Sentinel-2 NDVI (Δ > +0.15)',
                      icon: <Trees className="w-4 h-4 text-emerald-400" />
                    },
                    {
                      checked: hasMovement,
                      toggle: () => setHasMovement(!hasMovement),
                      label: 'كثافة الحركة غير الطبيعية',
                      sub: 'تجمعات متكررة (≥ 3 / 14 يوماً)',
                      icon: <Users className="w-4 h-4 text-sky-400" />
                    },
                    {
                      checked: hasRf,
                      toggle: () => setHasRf(!hasRf),
                      label: 'إشارات اتصالات غير مصرح بها',
                      sub: 'أجهزة VHF / طرفيات غير مسجّلة',
                      icon: <Wifi className="w-4 h-4 text-red-400" />
                    }
                  ].map((item, i) => (
                    <button
                      key={i}
                      onClick={item.toggle}
                      className={`p-3.5 rounded-xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        item.checked
                          ? 'bg-[#10192b] border-[#d4af37]/60 text-white'
                          : 'bg-[#080c16] border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {item.icon}
                        <div>
                          <div className="text-xs font-bold">{item.label}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{item.sub}</div>
                        </div>
                      </div>
                      {item.checked ? (
                        <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-slate-600 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Verdict Card */}
            <div
              className={`lg:col-span-5 rounded-2xl border p-6 flex flex-col justify-between text-center ${
                isProtected
                  ? 'bg-emerald-950/30 border-emerald-500/60'
                  : gateResult.verdict_level === 'red'
                  ? 'bg-red-950/35 border-red-500/60 shadow-[0_0_25px_rgba(239,68,68,0.25)]'
                  : gateResult.verdict_level === 'yellow'
                  ? 'bg-amber-950/30 border-amber-500/60'
                  : 'bg-[#060910] border-slate-700'
              }`}
            >
              <div>
                <span className="text-xs text-slate-400 font-mono block mb-2">
                  قرار بوابة التحقق والربط
                </span>

                <div className="my-3 flex items-center justify-center">
                  {isProtected ? (
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center">
                      <Ban className="w-8 h-8 text-emerald-400" />
                    </div>
                  ) : (
                    <div
                      className={`text-5xl font-black font-mono ${
                        gateResult.verdict_level === 'red'
                          ? 'text-red-400'
                          : gateResult.verdict_level === 'yellow'
                          ? 'text-amber-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {gateResult.active_count}/4
                    </div>
                  )}
                </div>

                <h4
                  className={`text-base font-black mb-2 ${
                    isProtected
                      ? 'text-emerald-300'
                      : gateResult.verdict_level === 'red'
                      ? 'text-red-300'
                      : gateResult.verdict_level === 'yellow'
                      ? 'text-amber-300'
                      : 'text-slate-200'
                  }`}
                >
                  {gateResult.verdict_label}
                </h4>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {isProtected ? gateResult.suppression_reason : gateResult.rule_applied}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-2 text-xs font-bold text-amber-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  {gateResult.gate_passed
                    ? 'تم تجاوز شرط التقاطع — يُصرّح بإصدار الإنذار'
                    : 'الإنذار محجوب تلقائياً — حماية المواقع البريئة'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
