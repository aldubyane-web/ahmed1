import React, { useState } from 'react';
import {
  X,
  Satellite,
  Flame,
  Radar,
  Activity,
  Download,
  Layers,
  Cpu,
  Info,
  ShieldCheck,
  Users,
  Wifi,
  Trees,
  CheckCircle2,
  XCircle,
  Ban,
  CheckCircle
} from 'lucide-react';
import { SuspiciousSite, CoherenceHistoryPoint } from '../data/mockData';

interface ForensicModalProps {
  isOpen: boolean;
  onClose: () => void;
  site: SuspiciousSite;
  allSites: SuspiciousSite[];
  onSelectSite: (site: SuspiciousSite) => void;
}

export const ForensicModal: React.FC<ForensicModalProps> = ({
  isOpen,
  onClose,
  site,
  allSites,
  onSelectSite
}) => {
  const [activeViewTab, setActiveViewTab] = useState<'all' | 'optical' | 'thermal' | 'sar'>('all');
  const [hoveredPoint, setHoveredPoint] = useState<CoherenceHistoryPoint | null>(null);
  const [exportNotice, setExportNotice] = useState<boolean>(false);

  if (!isOpen) return null;

  const history = site.s1_coherence_history;
  const fusion = site.fusion_details;
  const gate = site.correlation_gate;
  const isProtected = site.is_protected_zone;

  // Chart SVG Dimensions
  const chartWidth = 720;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;
  const graphWidth = chartWidth - paddingX * 2;
  const graphHeight = chartHeight - paddingY * 2;

  const minVal = 0.0;
  const maxVal = 1.0;

  const polylinePoints = history
    .map((pt, idx) => {
      const x = paddingX + (idx / (history.length - 1)) * graphWidth;
      const y = paddingY + graphHeight - ((pt.coherence - minVal) / (maxVal - minVal)) * graphHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const baselineY =
    paddingY + graphHeight - ((site.s1_coherence_baseline - minVal) / (maxVal - minVal)) * graphHeight;
  const threshold40Val = site.s1_coherence_baseline * 0.6;
  const threshold40Y =
    paddingY + graphHeight - ((threshold40Val - minVal) / (maxVal - minVal)) * graphHeight;

  const getIndicatorIcon = (key: string) => {
    switch (key) {
      case 'nocturnal_thermal':
        return <Flame className="w-4 h-4" />;
      case 'spectral_ndvi':
        return <Trees className="w-4 h-4" />;
      case 'abnormal_movement':
        return <Users className="w-4 h-4" />;
      case 'unauthorized_rf':
        return <Wifi className="w-4 h-4" />;
      default:
        return <Radar className="w-4 h-4" />;
    }
  };

  const handleExport = () => {
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-6xl rounded-3xl bg-[#070b14] border border-[#d4af37]/60 shadow-[0_0_60px_rgba(212,175,55,0.3)] flex flex-col max-h-[94vh] overflow-hidden my-auto animate-fadeIn">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-[#0d1424] via-[#090e1a] to-[#0d1424]">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl p-0.5 flex items-center justify-center shadow-lg ${
                isProtected
                  ? 'bg-gradient-to-br from-emerald-400 to-emerald-700'
                  : 'bg-gradient-to-br from-[#d4af37] to-amber-600'
              }`}
            >
              <div className="w-full h-full rounded-[10px] bg-[#090e1a] flex items-center justify-center">
                {isProtected ? (
                  <ShieldCheck className="w-6 h-6 text-emerald-400" />
                ) : (
                  <Radar className="w-6 h-6 text-amber-400 animate-pulse" />
                )}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  نظام التأكيد عالي الدقة وبوابة تقاطع المؤشرات الأربعة
                </h3>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isProtected
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : 'bg-amber-950 text-amber-300 border-amber-600'
                  }`}
                >
                  {isProtected ? 'PROTECTED BENIGN ZONE' : 'HIGH-ACCURACY FORENSIC LAYER'}
                </span>
              </div>
              <p className="text-xs text-amber-300/90 font-medium">
                تمييز سياق الحركة (حراج/أسواق vs مناطق نائية) + ربط الحرارة والـ NDVI والحركة وإشارات الاتصالات
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Switcher */}
        <div className="px-6 py-3 bg-[#05080f] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <span className="text-slate-400 font-semibold shrink-0">اختيار الموقع:</span>
            {allSites.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectSite(s)}
                className={`px-3 py-1 rounded-lg font-mono text-xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  site.id === s.id
                    ? s.is_protected_zone
                      ? 'bg-emerald-400 text-slate-950 font-bold'
                      : 'bg-amber-400 text-slate-950 font-bold shadow-[0_0_12px_rgba(212,175,55,0.4)]'
                    : 'bg-[#0f172a] text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    s.is_protected_zone
                      ? 'bg-emerald-400'
                      : s.alert_level === 'red'
                      ? 'bg-red-500'
                      : 'bg-amber-400'
                  }`}
                />
                <span>{s.id}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="text-slate-400">
              الإحداثيات:{' '}
              <strong className="text-amber-300">
                {site.coordinates[0].toFixed(4)}°N, {site.coordinates[1].toFixed(4)}°E
              </strong>
            </span>
            <span className="text-slate-400">
              تقاطع المؤشرات:{' '}
              <strong className={isProtected ? 'text-emerald-400' : 'text-red-400'}>
                {isProtected ? 'محمي / مستثنى' : `${gate.active_count} / 4`}
              </strong>
            </span>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* 0. Phase 3: 4-Indicator Intersection Gate & Contextual Mobility Panel */}
          <div
            className={`rounded-2xl p-5 border shadow-xl ${
              isProtected
                ? 'bg-emerald-950/25 border-emerald-500/50'
                : 'bg-gradient-to-br from-[#0e1526] to-[#080c16] border-[#d4af37]/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
              <div>
                <h4 className="text-base font-black text-white flex items-center gap-2">
                  {isProtected ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Layers className="w-5 h-5 text-amber-400" />
                  )}
                  <span>بوابة تقاطع المؤشرات الأربعة وتصنيف الحركة — {site.name}</span>
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  السياق الجغرافي:{' '}
                  <strong className={isProtected ? 'text-emerald-300' : 'text-amber-300'}>
                    {site.zone_context_label}
                  </strong>{' '}
                  • {site.movement_pattern.mobility_verdict}
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-xl border shrink-0 ${
                  isProtected
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                    : gate.active_count === 4
                    ? 'bg-red-950 text-red-300 border-red-600'
                    : 'bg-amber-950 text-amber-300 border-amber-600'
                }`}
              >
                {gate.verdict_label}
              </span>
            </div>

            {isProtected && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-600/60 text-xs text-emerald-200 flex items-start gap-2.5">
                <Ban className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-emerald-300 block mb-0.5">
                    سبب كتم الإنذار وحماية الموقع البريء:
                  </strong>
                  {site.suppression_reason}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {site.indicators.map((ind) => (
                <div
                  key={ind.key}
                  className={`p-3.5 rounded-xl border transition-all ${
                    ind.active && !isProtected
                      ? 'bg-red-950/25 border-red-500/50'
                      : 'bg-[#070b14] border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`p-1.5 rounded-lg ${
                        ind.active && !isProtected
                          ? 'bg-red-500/15 text-red-400'
                          : 'bg-emerald-500/10 text-emerald-400'
                      }`}
                    >
                      {getIndicatorIcon(ind.key)}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        ind.active && !isProtected
                          ? 'bg-red-950 text-red-300 border border-red-700/60'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                      }`}
                    >
                      {ind.active && !isProtected ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> متقاطع
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" /> غير نشط
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white mb-1">{ind.label}</div>
                  <div className="text-sm font-mono font-black text-amber-300 mb-1">
                    {ind.value_display}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{ind.detail}</div>
                </div>
              ))}
            </div>

            {/* Mobility & RF Metadata Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#060911] border border-slate-800 rounded-xl p-3">
              <div>
                <span className="text-slate-400 block mb-0.5">كثافة الحركة (14 يوماً):</span>
                <strong className="text-white">
                  {site.movement_pattern.recurring_gatherings_14d} تجمع •{' '}
                  {site.movement_pattern.peak_window}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">الموقع بالنسبة للأسواق والمحاور:</span>
                <strong className={isProtected ? 'text-emerald-400' : 'text-amber-300'}>
                  {site.movement_pattern.is_known_public_hub
                    ? 'داخل منطقة عامة/مرخصة معروفة'
                    : `يبعد ${site.movement_pattern.distance_from_hub_km} كم (نطاق معزول)`}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">إشارات الاتصالات (RF):</span>
                <strong
                  className={
                    site.rf_signal_summary.unauthorized_flag ? 'text-red-400' : 'text-emerald-400'
                  }
                >
                  {site.rf_signal_summary.signal_type}
                </strong>
              </div>
            </div>
          </div>

          {/* 1. Forensic Triad Visual Comparison Cards */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white">
                  الأدلة الفضائية الثلاثة لنقطة التحقق ({site.id})
                </h4>
              </div>

              <div className="flex items-center gap-1 bg-[#050810] p-1 rounded-lg border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveViewTab('all')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    activeViewTab === 'all'
                      ? 'bg-[#d4af37] text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  عرض شامل (3 صور)
                </button>
                <button
                  onClick={() => setActiveViewTab('optical')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    activeViewTab === 'optical'
                      ? 'bg-[#d4af37] text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  بصري 10م
                </button>
                <button
                  onClick={() => setActiveViewTab('thermal')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    activeViewTab === 'thermal'
                      ? 'bg-[#d4af37] text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  حراري Landsat
                </button>
                <button
                  onClick={() => setActiveViewTab('sar')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    activeViewTab === 'sar'
                      ? 'bg-[#d4af37] text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  راداري InSAR
                </button>
              </div>
            </div>

            <div
              className={`grid gap-4 ${
                activeViewTab === 'all' ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 max-w-2xl mx-auto'
              }`}
            >
              {(activeViewTab === 'all' || activeViewTab === 'optical') && (
                <div className="rounded-2xl bg-[#090e18] border border-emerald-500/40 overflow-hidden shadow-xl">
                  <div className="p-3 bg-[#0d1424] border-b border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Satellite className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Sentinel-2 True Color (10m)</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                      دقة 10 أمتار
                    </span>
                  </div>
                  <div className="relative aspect-square w-full bg-black overflow-hidden group">
                    <img
                      src={site.optical_image_url}
                      alt="صورة بصرية عالية الدقة من Sentinel-2"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/75 border border-emerald-500/50 text-[10px] font-mono text-emerald-300">
                      BAND: B4-B3-B2 (RGB)
                    </div>
                  </div>
                  <div className="p-3.5 text-xs text-slate-300 flex justify-between">
                    <span className="text-slate-400">مؤشر NDVI الطيفي:</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      +{site.ndvi_delta} Delta
                    </span>
                  </div>
                </div>
              )}

              {(activeViewTab === 'all' || activeViewTab === 'thermal') && (
                <div className="rounded-2xl bg-[#090e18] border border-amber-500/40 overflow-hidden shadow-xl">
                  <div className="p-3 bg-[#0d1424] border-b border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>Landsat-9 TIRS & ECOSTRESS</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700">
                      دقة 70م - 100م
                    </span>
                  </div>
                  <div className="relative aspect-square w-full bg-black overflow-hidden group">
                    <img
                      src={site.thermal_image_url}
                      alt="صورة حرارية دقيقة من Landsat TIRS Band 10"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/75 border border-amber-500/50 text-[10px] font-mono text-amber-300 font-bold">
                      PEAK: {site.landsat_tirs_temp_k} K
                    </div>
                  </div>
                  <div className="p-3.5 text-xs text-slate-300 flex justify-between">
                    <span className="text-slate-400">التأكد من مصدر الحرارة:</span>
                    <span className="font-bold text-amber-300">
                      {isProtected
                        ? 'نشاط طبيعي/مرخص'
                        : site.thermal_engine_confirmed
                        ? 'محرك/نشاط مؤكد'
                        : 'قيد التدقيق'}
                    </span>
                  </div>
                </div>
              )}

              {(activeViewTab === 'all' || activeViewTab === 'sar') && (
                <div className="rounded-2xl bg-[#090e18] border border-red-500/40 overflow-hidden shadow-xl">
                  <div className="p-3 bg-[#0d1424] border-b border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                      <Radar className="w-3.5 h-3.5 text-red-400" />
                      <span>Sentinel-1 InSAR Coherence</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-700">
                      رادار يخترق الغيوم
                    </span>
                  </div>
                  <div className="relative aspect-square w-full bg-black overflow-hidden group">
                    <img
                      src={site.sar_coherence_image_url}
                      alt="خريطة التداخل الراداري InSAR واضطراب التماسك"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/75 border border-red-500/50 text-[10px] font-mono text-red-300 font-bold">
                      DROP: -{site.s1_coherence_drop_percent}%
                    </div>
                  </div>
                  <div className="p-3.5 text-xs text-slate-300 flex justify-between">
                    <span className="text-slate-400">حالة التماسك الأرضي:</span>
                    <span
                      className={`font-bold ${
                        site.s1_coherence_drop_percent > 40 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {site.s1_coherence_drop_percent > 40 ? 'حفر مؤكد (>40%)' : 'مستقر'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Interactive 30-Day Coherence Chart */}
          <div className="rounded-2xl bg-[#080d1a] border border-[#d4af37]/40 p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-bold text-white">
                    الرسم البياني لتغير التماسك الراداري (Sentinel-1 InSAR) لآخر 30 يوماً
                  </h4>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  معدل تغير التماسك في الموقع: -{site.s1_coherence_drop_percent}%
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <span className="w-3 h-0.5 bg-blue-400" />
                  خط الأساس ({site.s1_coherence_baseline})
                </span>
                <span className="flex items-center gap-1.5 text-red-400">
                  <span className="w-3 h-0.5 bg-red-500" />
                  عتبة 40% ({threshold40Val.toFixed(2)})
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto bg-[#04060b] rounded-xl p-3 border border-slate-800/80">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-52 select-none font-mono text-[10px]"
              >
                {[0.2, 0.4, 0.6, 0.8, 1.0].map((v) => {
                  const y = paddingY + graphHeight - ((v - minVal) / (maxVal - minVal)) * graphHeight;
                  return (
                    <g key={v}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={chartWidth - paddingX}
                        y2={y}
                        stroke="#1e293b"
                        strokeDasharray="3 3"
                      />
                      <text x={paddingX - 8} y={y + 3} fill="#64748b" textAnchor="end">
                        {v.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
                <line
                  x1={paddingX}
                  y1={baselineY}
                  x2={chartWidth - paddingX}
                  y2={baselineY}
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  opacity="0.7"
                />
                <line
                  x1={paddingX}
                  y1={threshold40Y}
                  x2={chartWidth - paddingX}
                  y2={threshold40Y}
                  stroke="#ef4444"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                  opacity="0.8"
                />
                <polygon
                  points={`${paddingX},${paddingY + graphHeight} ${polylinePoints} ${chartWidth - paddingX},${paddingY + graphHeight}`}
                  fill="url(#coherenceGradient)"
                  opacity="0.25"
                />
                <defs>
                  <linearGradient id="coherenceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isProtected ? '#10b981' : '#d4af37'} stopOpacity="0.8" />
                    <stop offset="100%" stopColor={isProtected ? '#10b981' : '#ef4444'} stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <polyline
                  fill="none"
                  stroke={isProtected ? '#10b981' : '#d4af37'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
                {history.map((pt, idx) => {
                  const x = paddingX + (idx / (history.length - 1)) * graphWidth;
                  const y =
                    paddingY + graphHeight - ((pt.coherence - minVal) / (maxVal - minVal)) * graphHeight;
                  const isDrop = pt.is_drop_event && !isProtected;
                  return (
                    <g key={idx} className="cursor-pointer" onMouseEnter={() => setHoveredPoint(pt)}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isDrop ? 6 : 3}
                        fill={isDrop ? '#ef4444' : isProtected ? '#10b981' : '#d4af37'}
                        stroke="#070b14"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
                {history
                  .filter((_, i) => i % 5 === 0 || i === history.length - 1)
                  .map((pt, i) => {
                    const origIdx = history.indexOf(pt);
                    const x = paddingX + (origIdx / (history.length - 1)) * graphWidth;
                    return (
                      <text key={i} x={x} y={chartHeight - 8} fill="#94a3b8" textAnchor="middle">
                        {pt.date}
                      </text>
                    );
                  })}
              </svg>
            </div>

            <div className="mt-3 p-2.5 rounded-lg bg-[#0e1628] border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2 font-mono">
              <span className="text-slate-300">
                المرور: <strong className="text-amber-300">{hoveredPoint ? hoveredPoint.date : 'أحدث مرور'}</strong> •
                التماسك:{' '}
                <strong className="text-emerald-400">
                  {hoveredPoint ? hoveredPoint.coherence : site.s1_coherence_current}
                </strong>
              </span>
              <span className="text-slate-400">
                {hoveredPoint ? hoveredPoint.pass_orbit : 'Sentinel-1 IW Orbit 131'}
              </span>
            </div>
          </div>

          {/* 3. Fusion Formula Breakdown */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0c1322] to-[#070b14] border border-[#d4af37]/50 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-amber-400" />
                <h4 className="text-base font-black text-white">
                  معادلة الدمج الجنائي المساندة (Fusion Logic)
                </h4>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-[#d4af37]/20 text-amber-300 border border-[#d4af37]/40">
                شرط التصعيد: تقاطع المؤشرات + Score &gt; 90%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="p-3 rounded-xl bg-[#090f1d] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">VIIRS (30%)</span>
                <span className="text-lg font-mono font-bold text-amber-400">
                  {fusion.viirs_anomaly}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#090f1d] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Landsat TIRS (30%)</span>
                <span className="text-lg font-mono font-bold text-amber-400">
                  {fusion.landsat_tirs_confirm}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#090f1d] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">S1 Coherence (25%)</span>
                <span className="text-lg font-mono font-bold text-red-400">
                  {fusion.s1_coherence_drop}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#090f1d] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">S2 NDVI (15%)</span>
                <span className="text-lg font-mono font-bold text-emerald-400">
                  {fusion.s2_ndvi_anomaly}%
                </span>
              </div>
            </div>

            <div
              className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
                isProtected
                  ? 'bg-emerald-950/40 border-emerald-500/60'
                  : fusion.final_score >= 90 && gate.active_count === 4
                  ? 'bg-red-950/40 border-red-500/60'
                  : 'bg-amber-950/40 border-amber-500/60'
              }`}
            >
              <div>
                <h5 className="text-sm font-bold text-white">{gate.verdict_label}</h5>
                <p className="text-xs text-slate-300 mt-0.5">{gate.rule_applied}</p>
              </div>
              <div className="text-lg font-mono font-black px-4 py-1.5 rounded-lg bg-black/60 border border-slate-700 text-amber-300">
                {isProtected ? 'SUPPRESSED' : `${fusion.final_score}%`}
              </div>
            </div>
          </div>

          {exportNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                تم تجهيز حزمة التحقق الجنائي للموقع {site.id} شاملة مصفوفة تقاطع المؤشرات الأربعة وبيانات InSAR.
              </span>
            </div>
          )}

          {/* Committee Statement */}
          <div className="p-4 rounded-2xl bg-[#090d18] border border-slate-800 text-xs sm:text-sm text-slate-300 leading-relaxed flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <blockquote className="text-amber-200 border-r-2 border-amber-400 pr-3">
              «نظام حِصْن لا يُصدر إنذاراً لمجرد حركة أو حرارة منفردة؛ بل يحمي الحراج والأسواق والمواقع البريئة تلقائياً، ويشترط تقاطع الحرارة الليلية والشذوذ الطيفي والحركة غير الطبيعية وإشارات الاتصالات غير المصرح بها في نفس النقطة المعزولة.»
            </blockquote>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#090e1a] border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-400 font-mono">
            {isProtected
              ? 'Protected Zone Whitelist Active'
              : `Multi-Indicator Gate: ${gate.active_count}/4 Intersected`}
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="px-4 py-2 rounded-xl bg-[#0e1628] hover:bg-[#15223c] border border-[#d4af37]/40 text-amber-300 font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>تصدير ملف التحقق الكامل</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#d4af37] hover:bg-amber-400 text-slate-950 font-black transition-all shadow-md cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
