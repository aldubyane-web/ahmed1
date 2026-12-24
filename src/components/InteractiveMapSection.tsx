import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Radio,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Flame,
  Trees,
  RotateCcw,
  Terminal,
  CheckCircle,
  Navigation,
  Radar,
  Wifi,
  Users,
  XCircle,
  CheckCircle2,
  Ban
} from 'lucide-react';
import {
  ALL_MONITORED_SITES,
  SUSPICIOUS_SITES_MOCK,
  PROTECTED_ZONES_MOCK,
  SuspiciousSite
} from '../data/mockData';
import { ApiInspectorModal } from './ApiInspectorModal';
import { ForensicModal } from './ForensicModal';

export const InteractiveMapSection: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const circlesLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedSite, setSelectedSite] = useState<SuspiciousSite | null>(SUSPICIOUS_SITES_MOCK[0]);
  const [filterLevel, setFilterLevel] = useState<'all' | 'red' | 'yellow' | 'suppressed'>('all');
  const [showBuffers, setShowBuffers] = useState<boolean>(true);
  const [mapType, setMapType] = useState<'dark' | 'satellite'>('dark');
  const [isApiModalOpen, setIsApiModalOpen] = useState<boolean>(false);
  const [isForensicModalOpen, setIsForensicModalOpen] = useState<boolean>(false);
  const [apiData, setApiData] = useState<any>(null);
  const [isApiLoading, setIsApiLoading] = useState<boolean>(false);
  const [dispatchAlertSuccess, setDispatchAlertSuccess] = useState<boolean>(false);

  const fetchMockApi = async () => {
    setIsApiLoading(true);
    try {
      const baseUrl = import.meta.env.BASE_URL || '/';
      const apiUrl = baseUrl.endsWith('/')
        ? `${baseUrl}api/suspicious/madinah`
        : `${baseUrl}/api/suspicious/madinah`;
      let res = await fetch(apiUrl).catch(() => null);
      if (!res || !res.ok) {
        res = await fetch('/api/suspicious/madinah').catch(() => null);
      }
      if (res && res.ok) {
        const json = await res.json();
        setApiData(json);
      } else {
        setApiData({
          status: 'success',
          region: 'المدينة المنورة',
          timestamp: new Date().toISOString(),
          algorithm_version: 'HISN-FORENSIC-v3.0 (Phase 3 - Multi-Indicator Gate)',
          protected_benign_zones: PROTECTED_ZONES_MOCK.map((z) => ({
            id: z.id,
            name: z.name,
            zone_context: z.zone_context,
            alert_level: z.alert_level,
            suppression_reason: z.suppression_reason
          })),
          sites: SUSPICIOUS_SITES_MOCK
        });
      }
    } catch {
      setApiData({
        status: 'success',
        region: 'المدينة المنورة',
        timestamp: new Date().toISOString(),
        algorithm_version: 'HISN-FORENSIC-v3.0 (Phase 3 - Multi-Indicator Gate)',
        sites: SUSPICIOUS_SITES_MOCK
      });
    } finally {
      setIsApiLoading(false);
    }
  };

  const handleOpenApiInspector = () => {
    setIsApiModalOpen(true);
    if (!apiData) {
      fetchMockApi();
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [24.4672, 39.6111],
      zoom: 9,
      zoomControl: false,
      attributionControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 18,
      subdomains: 'abcd'
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);
    const circlesGroup = L.layerGroup().addTo(map);

    markersLayerRef.current = markersGroup;
    circlesLayerRef.current = circlesGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Tile Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    if (mapType === 'dark') {
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 18,
        subdomains: 'abcd'
      }).addTo(map);
    } else {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18
        }
      ).addTo(map);
    }
  }, [mapType]);

  // Render Markers and Buffers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    const circlesGroup = circlesLayerRef.current;

    if (!map || !markersGroup || !circlesGroup) return;

    markersGroup.clearLayers();
    circlesGroup.clearLayers();

    const filteredSites = ALL_MONITORED_SITES.filter((site) => {
      if (filterLevel === 'all') return true;
      return site.alert_level === filterLevel;
    });

    filteredSites.forEach((site) => {
      const isProtected = site.is_protected_zone;
      const isRed = site.alert_level === 'red';
      const colorHex = isProtected ? '#10b981' : isRed ? '#ef4444' : '#eab308';
      const glowColor = isProtected
        ? 'rgba(16, 185, 129, 0.45)'
        : isRed
        ? 'rgba(239, 68, 68, 0.5)'
        : 'rgba(234, 179, 8, 0.5)';

      if (showBuffers) {
        const radiusMeters = site.cluster_radius_km * 1000;
        L.circle(site.coordinates, {
          radius: radiusMeters,
          color: colorHex,
          weight: isProtected ? 1.5 : 1.8,
          opacity: isProtected ? 0.65 : 0.85,
          fillColor: colorHex,
          fillOpacity: isProtected ? 0.08 : 0.13,
          dashArray: isProtected ? '6, 6' : '4, 4'
        }).addTo(circlesGroup);
      }

      const customIcon = L.divIcon({
        className: 'custom-satellite-pin',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -20],
        html: isProtected
          ? `
            <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              <div style="position: relative; width: 24px; height: 24px; border-radius: 7px; background: #061812; border: 2px solid #10b981; box-shadow: 0 0 10px ${glowColor}; display: flex; align-items: center; justify-content: center; color: #34d399; font-weight: 900; font-size: 12px;">
                ✓
              </div>
            </div>
          `
          : `
            <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              <div style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background: ${colorHex}; opacity: 0.4; animation: radar-pulse 2s infinite ease-out;"></div>
              <div style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: #080c14; border: 2.5px solid ${colorHex}; box-shadow: 0 0 12px ${glowColor}; display: flex; align-items: center; justify-content: center;">
                <div style="width: 8px; height: 8px; border-radius: 50%; background: ${colorHex};"></div>
              </div>
            </div>
          `
      });

      const marker = L.marker(site.coordinates, { icon: customIcon });

      const activeCount = site.correlation_gate.active_count;
      const popupHtml = `
        <div style="direction: rtl; text-align: right; font-family: 'Tajawal', sans-serif; min-width: 245px; padding: 4px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; border-bottom: 1px solid rgba(212,175,55,0.25); padding-bottom: 4px;">
            <span style="font-weight: 800; font-size: 13px; color: ${colorHex};">${site.id}</span>
            <span style="font-size: 10px; background: rgba(0,0,0,0.45); padding: 2px 6px; border-radius: 4px; border: 1px solid ${colorHex}; color: ${colorHex}; font-weight: bold;">
              ${
                isProtected
                  ? 'موقع محمي — مستثنى تلقائياً'
                  : isRed
                  ? `إنذار أحمر (${activeCount}/4 مؤشرات)`
                  : `إنذار أصفر (${activeCount}/4 مؤشرات)`
              }
            </span>
          </div>
          <div style="font-size: 13px; font-weight: 700; color: #ffffff; margin-bottom: 3px;">${site.name}</div>
          <div style="font-size: 11px; color: ${isProtected ? '#34d399' : '#fbbf24'}; margin-bottom: 6px; font-weight: 600;">
            ${site.zone_context_label}
          </div>
          <div style="background: rgba(0,0,0,0.35); padding: 6px; border-radius: 6px; font-size: 11px; color: #cbd5e1; line-height: 1.6;">
            ${
              isProtected
                ? `<div style="color: #6ee7b7;">تم قمع الإنذار: ${site.suppression_reason}</div>`
                : `
                  <div>الحرارة الليلية: <strong style="color: #fbbf24;">${site.landsat_tirs_temp_k} K</strong></div>
                  <div>الشذوذ الطيفي NDVI: <strong style="color: #34d399;">+${site.ndvi_delta}</strong></div>
                  <div>كثافة الحركة: <strong style="color: #38bdf8;">${site.movement_pattern.recurring_gatherings_14d} تجمعات / 14ي</strong></div>
                  <div>إشارات RF غير مصرحة: <strong style="color: ${site.rf_signal_summary.unauthorized_flag ? '#f87171' : '#94a3b8'};">${site.rf_signal_summary.detected_devices_count} أجهزة</strong></div>
                `
            }
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        setSelectedSite(site);
        setDispatchAlertSuccess(false);
      });

      marker.addTo(markersGroup);
    });
  }, [filterLevel, showBuffers]);

  const recenterMap = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([24.4672, 39.6111], 9, { animate: true });
    }
  };

  const focusSite = (site: SuspiciousSite) => {
    setSelectedSite(site);
    setDispatchAlertSuccess(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(site.coordinates, site.is_protected_zone ? 12 : 11, {
        animate: true
      });
    }
  };

  const handleSimulateDispatch = () => {
    if (!selectedSite || selectedSite.is_protected_zone || !selectedSite.correlation_gate.gate_passed) {
      return;
    }
    setDispatchAlertSuccess(true);
    setTimeout(() => setDispatchAlertSuccess(false), 4500);
  };

  const getIndicatorIcon = (key: string) => {
    switch (key) {
      case 'nocturnal_thermal':
        return <Flame className="w-3.5 h-3.5" />;
      case 'spectral_ndvi':
        return <Trees className="w-3.5 h-3.5" />;
      case 'abnormal_movement':
        return <Users className="w-3.5 h-3.5" />;
      case 'unauthorized_rf':
        return <Wifi className="w-3.5 h-3.5" />;
      default:
        return <Radar className="w-3.5 h-3.5" />;
    }
  };

  const redCount = SUSPICIOUS_SITES_MOCK.filter((s) => s.alert_level === 'red').length;
  const yellowCount = SUSPICIOUS_SITES_MOCK.filter((s) => s.alert_level === 'yellow').length;
  const protectedCount = PROTECTED_ZONES_MOCK.length;

  return (
    <section id="map-section" className="py-20 bg-[#060910] relative border-t border-[#d4af37]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 text-amber-300 text-xs font-bold mb-3">
              <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>غرفة العمليات التفاعلية — بوابة تقاطع المؤشرات الأربعة</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              الاستشعار الفضائي وحماية المواقع البريئة -{' '}
              <span className="gold-gradient-text">المدينة المنورة</span>
            </h2>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl">
              يفصل النظام تلقائياً بين التجمعات الطبيعية في <strong className="text-emerald-300">الحراج والأسواق والمناطق الصناعية</strong> وبين التجمعات المتكررة في <strong className="text-amber-300">المناطق النائية والمعزولة</strong>، ولا يُصدر أي إنذار إلا عند تقاطع المؤشرات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleOpenApiInspector}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border border-[#d4af37]/50 text-amber-300 font-bold text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(212,175,55,0.2)] transition-all cursor-pointer"
            >
              <Terminal className="w-4 h-4 text-amber-400" />
              <span>فحص واجهة /api/suspicious/madinah</span>
            </button>

            <button
              onClick={recenterMap}
              className="px-3 py-2 rounded-xl bg-[#0e1422] hover:bg-[#152037] border border-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="إعادة ضبط الرؤية لمركز المدينة المنورة"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة التمركز</span>
            </button>
          </div>
        </div>

        {/* Filters and Layer Toggles Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0a0f1c] border border-slate-800 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-medium ml-1">تصفية المواقع:</span>
            <button
              onClick={() => setFilterLevel('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterLevel === 'all'
                  ? 'bg-gradient-to-r from-[#d4af37] to-amber-600 text-slate-950 font-black shadow-md'
                  : 'bg-[#121929] text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              جميع المواقع ({ALL_MONITORED_SITES.length})
            </button>
            <button
              onClick={() => setFilterLevel('red')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filterLevel === 'red'
                  ? 'bg-red-600 text-white shadow-[0_0_12px_rgba(239,68,68,0.5)]'
                  : 'bg-[#121929] text-red-400 hover:bg-red-950/40 border border-red-900/50'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-400" />
              <span>إنذار أحمر 4/4 ({redCount})</span>
            </button>
            <button
              onClick={() => setFilterLevel('yellow')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filterLevel === 'yellow'
                  ? 'bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                  : 'bg-[#121929] text-amber-300 hover:bg-amber-950/40 border border-amber-900/50'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>إنذار أصفر 3/4 ({yellowCount})</span>
            </button>
            <button
              onClick={() => setFilterLevel('suppressed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filterLevel === 'suppressed'
                  ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                  : 'bg-[#121929] text-emerald-400 hover:bg-emerald-950/40 border border-emerald-900/50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>محمية ومستثناة ({protectedCount})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 hidden sm:flex">
              <input
                type="checkbox"
                checked={showBuffers}
                onChange={(e) => setShowBuffers(e.target.checked)}
                className="accent-[#d4af37] rounded"
              />
              <span>نطاقات الفلترة الجغرافية</span>
            </label>

            <div className="h-4 w-px bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-1 bg-[#060910] p-1 rounded-lg border border-slate-800 text-xs">
              <button
                onClick={() => setMapType('dark')}
                className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                  mapType === 'dark'
                    ? 'bg-[#d4af37] text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                خريطة داكنة
              </button>
              <button
                onClick={() => setMapType('satellite')}
                className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                  mapType === 'satellite'
                    ? 'bg-[#d4af37] text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                صور الأقمار
              </button>

              <button
                onClick={() => setIsForensicModalOpen(true)}
                className="px-3 py-1 rounded font-bold text-xs bg-gradient-to-r from-red-600 via-amber-600 to-[#d4af37] hover:from-red-500 hover:to-amber-300 text-white transition-all shadow-[0_0_15px_rgba(212,175,55,0.45)] flex items-center gap-1.5 cursor-pointer mr-1"
                title="فتح نافذة التأكيد الجنائي وبوابة تقاطع المؤشرات الأربعة"
              >
                <Radar className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
                <span>تأكيد عالي الدقة 3م</span>
              </button>
            </div>
          </div>
        </div>

        {/* Map & Target Dossier Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Main Leaflet Map Viewport */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-2xl overflow-hidden border border-[#d4af37]/40 shadow-2xl bg-[#090d16] flex flex-col relative min-h-[620px]">
            {/* Top Map Legend Overlay */}
            <div className="absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="bg-[#070b14]/90 backdrop-blur-md border border-[#d4af37]/40 px-3 py-1.5 rounded-xl shadow-lg pointer-events-auto flex items-center gap-2 text-[11px] font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="text-red-300">تقاطع 4/4</span>
                <span className="text-slate-600">|</span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="text-amber-300">تقاطع 3/4</span>
                <span className="text-slate-600">|</span>
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                <span className="text-emerald-300">حراج/سوق محمي</span>
              </div>

              <div className="bg-[#070b14]/90 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl shadow-lg pointer-events-auto text-[11px] text-slate-300 font-medium hidden sm:flex items-center gap-2">
                <span>قاعدة الإصدار:</span>
                <span className="text-amber-300 font-bold">لا إنذار دون تقاطع ≥ 3 مؤشرات</span>
              </div>
            </div>

            <div ref={mapContainerRef} className="w-full h-full min-h-[540px] flex-1 z-0" />

            {/* Bottom Quick-Target Selector Pills */}
            <div className="p-3 bg-[#0a0f1d] border-t border-slate-800 space-y-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <span className="text-[11px] text-amber-300 shrink-0 font-bold">
                  المواقع المعزولة المرصودة:
                </span>
                {SUSPICIOUS_SITES_MOCK.map((site) => (
                  <button
                    key={site.id}
                    onClick={() => focusSite(site)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      selectedSite?.id === site.id
                        ? 'bg-amber-400 text-slate-950 font-bold shadow-md'
                        : site.alert_level === 'red'
                        ? 'bg-red-950/60 text-red-300 border border-red-800/60 hover:bg-red-900/40'
                        : 'bg-amber-950/60 text-amber-300 border border-amber-800/60 hover:bg-amber-900/40'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        site.alert_level === 'red' ? 'bg-red-400' : 'bg-amber-400'
                      }`}
                    />
                    <span>
                      {site.id} ({site.correlation_gate.active_count}/4)
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pt-1 border-t border-slate-800/80">
                <span className="text-[11px] text-emerald-400 shrink-0 font-bold">
                  مواقع محمية ومستثناة:
                </span>
                {PROTECTED_ZONES_MOCK.map((site) => (
                  <button
                    key={site.id}
                    onClick={() => focusSite(site)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      selectedSite?.id === site.id
                        ? 'bg-emerald-400 text-slate-950 font-bold shadow-md'
                        : 'bg-emerald-950/50 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/40'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>{site.name.split(' - ')[0].split(' (')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side: Detailed Intelligence & Correlation Gate Panel */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#0a0f1c] border border-[#d4af37]/40 p-5 shadow-2xl flex flex-col justify-between">
            {selectedSite ? (
              <div className="space-y-3.5">
                {/* Header */}
                <div className="pb-3 border-b border-slate-800">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`font-mono font-bold text-sm ${
                        selectedSite.is_protected_zone ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {selectedSite.id}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        selectedSite.is_protected_zone
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                          : selectedSite.alert_level === 'red'
                          ? 'bg-red-950 text-red-300 border-red-700'
                          : 'bg-amber-950 text-amber-300 border-amber-700'
                      }`}
                    >
                      {selectedSite.is_protected_zone
                        ? 'محمي ومستثنى — لا إنذار'
                        : selectedSite.alert_level === 'red'
                        ? `إنذار أحمر (${selectedSite.correlation_gate.active_count}/4)`
                        : `إنذار أصفر (${selectedSite.correlation_gate.active_count}/4)`}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                    {selectedSite.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                        selectedSite.is_protected_zone
                          ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                          : 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                      }`}
                    >
                      {selectedSite.is_protected_zone ? (
                        <ShieldCheck className="w-3 h-3" />
                      ) : (
                        <MapPin className="w-3 h-3" />
                      )}
                      {selectedSite.zone_context_label}
                    </span>
                  </div>
                </div>

                {/* Protected Zone Suppression Banner */}
                {selectedSite.is_protected_zone && (
                  <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/60 text-emerald-200 text-xs leading-relaxed flex items-start gap-2.5">
                    <Ban className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-emerald-300 block mb-0.5">
                        تم كتم الإنذار لحماية الموقع البريء:
                      </strong>
                      <span>{selectedSite.suppression_reason}</span>
                    </div>
                  </div>
                )}

                {/* 4-Indicator Intersection Gate Box */}
                <div className="p-3.5 rounded-xl bg-[#070b15] border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      بوابة تقاطع المؤشرات الأربعة
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                        selectedSite.is_protected_zone
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                          : selectedSite.correlation_gate.active_count === 4
                          ? 'bg-red-950 text-red-300 border border-red-700/60'
                          : 'bg-amber-950 text-amber-300 border border-amber-700/60'
                      }`}
                    >
                      {selectedSite.is_protected_zone
                        ? 'مستثنى سياقياً'
                        : `${selectedSite.correlation_gate.active_count} / 4 متقاطعة`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {selectedSite.indicators.map((ind) => (
                      <div
                        key={ind.key}
                        className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 text-[11px] ${
                          ind.active && !selectedSite.is_protected_zone
                            ? 'bg-red-950/25 border-red-800/50 text-red-200'
                            : ind.active && selectedSite.is_protected_zone
                            ? 'bg-slate-900/70 border-slate-700 text-slate-300'
                            : 'bg-[#0b1220] border-slate-800/90 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={
                              ind.active && !selectedSite.is_protected_zone
                                ? 'text-red-400'
                                : 'text-slate-500'
                            }
                          >
                            {getIndicatorIcon(ind.key)}
                          </span>
                          <span className="font-semibold truncate">{ind.short_label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                          <span className="text-slate-300">{ind.value_display}</span>
                          {ind.active && !selectedSite.is_protected_zone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-red-400" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-emerald-500/80" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mobility & RF Context Card */}
                <div className="p-3 rounded-xl bg-[#0e1628] border border-slate-800 text-xs space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-sky-400" />
                      التجمعات (14 يوماً):
                    </span>
                    <span className="text-white font-bold">
                      {selectedSite.movement_pattern.recurring_gatherings_14d} تجمع
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-slate-400">البعد عن أقرب سوق/محور:</span>
                    <span
                      className={`font-mono font-bold ${
                        selectedSite.movement_pattern.is_known_public_hub
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {selectedSite.movement_pattern.is_known_public_hub
                        ? 'داخل نطاق عام (0 كم)'
                        : `${selectedSite.movement_pattern.distance_from_hub_km} كم (معزول)`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Wifi className="w-3.5 h-3.5 text-amber-400" />
                      إشارات الأجهزة:
                    </span>
                    <span
                      className={`font-bold text-[11px] truncate max-w-[170px] ${
                        selectedSite.rf_signal_summary.unauthorized_flag
                          ? 'text-red-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {selectedSite.rf_signal_summary.unauthorized_flag
                        ? `${selectedSite.rf_signal_summary.detected_devices_count} أجهزة غير مصرحة`
                        : 'مدنية/مرخصة بالكامل'}
                    </span>
                  </div>
                </div>

                {/* Analytical Note */}
                <div className="p-3 rounded-lg bg-[#060910] border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <strong
                    className={`block mb-1 ${
                      selectedSite.is_protected_zone ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    قرار البوابة التحليلية:
                  </strong>
                  {selectedSite.description}
                </div>

                {dispatchAlertSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
                    <CheckCircle className="w-5 h-5 shrink-0" />
                    <span>
                      تم توجيه الإحالة الاستخبارية رقم #OP-{selectedSite.id} (تقاطع{' '}
                      {selectedSite.correlation_gate.active_count}/4 مؤشرات) لغرفة العمليات المشتركة.
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-slate-400 text-center">
                <MapPin className="w-8 h-8 text-amber-400 mb-2" />
                <p className="text-sm">اضغط على أي موقع على الخريطة لعرض نتيجة بوابة التقاطع</p>
              </div>
            )}

            {/* Dossier Action Buttons */}
            {selectedSite && (
              <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                {selectedSite.is_protected_zone ? (
                  <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/60 border border-emerald-600/70 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>موقع محمي — لا يُصدر إنذار ولا يتطلب تدخل ميداني</span>
                  </div>
                ) : (
                  <button
                    onClick={handleSimulateDispatch}
                    className={`w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      selectedSite.alert_level === 'red'
                        ? 'bg-gradient-to-r from-[#d4af37] to-amber-500 hover:from-amber-400 hover:to-amber-600 text-slate-950 shadow-[0_0_20px_rgba(212,175,55,0.35)]'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/60 text-amber-200'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4" />
                    <span>
                      {selectedSite.alert_level === 'red'
                        ? `إرسال إحالة أمنية عاجلة (${selectedSite.correlation_gate.active_count}/4 مؤكدة)`
                        : `جدولة تحقق ميداني إضافي (${selectedSite.correlation_gate.active_count}/4)`}
                    </span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsForensicModalOpen(true)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0e1628] hover:bg-[#16233d] border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Radar className="w-3.5 h-3.5 text-amber-400" />
                    <span>فحص الأدلة وبوابة التقاطع</span>
                  </button>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedSite.coordinates[0]},${selectedSite.coordinates[1]}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0e1628] hover:bg-[#16233d] border border-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 text-blue-400" />
                    <span>موقع الإحداثي</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Forensic Modal (Supports both Suspicious & Protected Benign sites) */}
      {selectedSite && (
        <ForensicModal
          isOpen={isForensicModalOpen}
          onClose={() => setIsForensicModalOpen(false)}
          site={selectedSite}
          allSites={ALL_MONITORED_SITES}
          onSelectSite={(s) => setSelectedSite(s)}
        />
      )}

      {/* API Inspector Modal */}
      <ApiInspectorModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
        apiData={apiData}
        isLoading={isApiLoading}
        onRefresh={fetchMockApi}
      />
    </section>
  );
};
