import { sentinel2Optical, landsatThermal, sentinel1Sar } from '../assets';

export type AlertLevel = 'red' | 'yellow' | 'monitoring' | 'suppressed';

export type ZoneContextType =
  | 'remote_isolated'
  | 'known_market'
  | 'authorized_industrial'
  | 'public_corridor';

export type IndicatorKey =
  | 'nocturnal_thermal'
  | 'spectral_ndvi'
  | 'abnormal_movement'
  | 'unauthorized_rf';

export interface IndicatorEvaluation {
  key: IndicatorKey;
  label: string;
  short_label: string;
  active: boolean;
  value_display: string;
  threshold_display: string;
  score: number; // 0-100
  detail: string;
}

export interface MovementPattern {
  context_label: string;
  recurring_gatherings_14d: number;
  peak_window: string;
  distance_from_hub_km: number;
  is_known_public_hub: boolean;
  mobility_verdict: string;
}

export interface RfSignalSummary {
  detected_devices_count: number;
  signal_type: string;
  coverage_zone_status: string;
  unauthorized_flag: boolean;
  detail: string;
}

export interface CorrelationGateResult {
  active_count: number;
  total_indicators: 4;
  gate_passed: boolean;
  verdict_level: AlertLevel;
  verdict_label: string;
  rule_applied: string;
  suppression_reason?: string;
}

export interface CoherenceHistoryPoint {
  day: number;
  date: string;
  coherence: number; // 0.0 to 1.0
  threshold: number; // baseline
  pass_orbit: string;
  is_drop_event?: boolean;
}

export interface FusionScoreDetails {
  viirs_anomaly: number;
  landsat_tirs_confirm: number;
  s1_coherence_drop: number;
  s2_ndvi_anomaly: number;
  final_score: number;
  is_escalated_to_red: boolean;
}

export interface SuspiciousSite {
  id: string;
  name: string;
  name_en: string;
  coordinates: [number, number]; // [lat, lng]
  alert_level: AlertLevel;
  alert_label: string;
  threat_score: number;
  consecutive_nights: number;
  brightness_temperature_k: number;
  ndvi_delta: number;
  cluster_radius_km: number;
  sensor_source: string;
  first_detected: string;
  last_pass: string;
  classification: string;
  description: string;
  action_status: string;
  terrain_type: string;
  recommended_response: string;

  // Phase 2: High-Accuracy Forensic Confirmation Layer
  landsat_tirs_temp_k: number;
  ecostress_lst_k: number;
  s1_coherence_baseline: number;
  s1_coherence_current: number;
  s1_coherence_drop_percent: number;
  s1_coherence_history: CoherenceHistoryPoint[];
  fusion_details: FusionScoreDetails;
  optical_image_url: string;
  thermal_image_url: string;
  sar_coherence_image_url: string;
  surface_disturbance_confirmed: boolean;
  thermal_engine_confirmed: boolean;

  // Phase 3: Contextual Mobility & 4-Indicator Intersection Gate
  zone_context: ZoneContextType;
  zone_context_label: string;
  is_protected_zone: boolean;
  suppression_reason?: string;
  movement_pattern: MovementPattern;
  rf_signal_summary: RfSignalSummary;
  indicators: IndicatorEvaluation[];
  correlation_gate: CorrelationGateResult;
}

// Generate realistic 30-day coherence history data
const generateCoherenceHistory = (dropDay: number, dropRate: number): CoherenceHistoryPoint[] => {
  const points: CoherenceHistoryPoint[] = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dayIndex = 30 - i;
    const dateStr = d.toLocaleDateString('ar-SA', { month: 'numeric', day: 'numeric' });

    let val: number;
    let isDrop = false;

    if (dayIndex < dropDay) {
      val = 0.84 + Math.sin(dayIndex * 1.5) * 0.03;
    } else if (dayIndex === dropDay) {
      val = 0.84 * (1 - dropRate / 100);
      isDrop = true;
    } else {
      val = 0.84 * (1 - dropRate / 100) + Math.sin(dayIndex) * 0.02;
    }

    points.push({
      day: dayIndex,
      date: dateStr,
      coherence: Math.max(0.1, Number(val.toFixed(3))),
      threshold: 0.84,
      pass_orbit: `Sentinel-1 ${dayIndex % 2 === 0 ? 'Descending (Track 131)' : 'Ascending (Track 58)'}`,
      is_drop_event: isDrop,
    });
  }
  return points;
};

// Phase 2 Fusion Formula
export const calculateFusionScore = (
  viirs: number,
  landsat: number,
  s1Drop: number,
  s2Ndvi: number
): FusionScoreDetails => {
  const score = viirs * 0.3 + landsat * 0.3 + s1Drop * 0.25 + s2Ndvi * 0.15;
  const rounded = Number(score.toFixed(1));
  return {
    viirs_anomaly: viirs,
    landsat_tirs_confirm: landsat,
    s1_coherence_drop: s1Drop,
    s2_ndvi_anomaly: s2Ndvi,
    final_score: rounded,
    is_escalated_to_red: rounded >= 90.0,
  };
};

// Phase 3 Multi-Indicator Intersection Gate
// Rule: No alert is issued for protected/known public zones, nor for fewer than 3 intersecting indicators.
export const evaluateCorrelationGate = (
  isProtectedZone: boolean,
  indicators: IndicatorEvaluation[],
  suppressionReason?: string
): CorrelationGateResult => {
  const activeCount = indicators.filter((ind) => ind.active).length;

  if (isProtectedZone) {
    return {
      active_count: activeCount,
      total_indicators: 4,
      gate_passed: false,
      verdict_level: 'suppressed',
      verdict_label: 'موقع محمي ومستثنى تلقائياً — لا يُصدر إنذار',
      rule_applied: 'فلتر السياق الجغرافي: منطقة تجارية/عامة معتمدة',
      suppression_reason:
        suppressionReason || 'منطقة نشاط طبيعي معروفة؛ يتم قمع الإنذار لحماية المواقع البريئة وترشيد الموارد.',
    };
  }

  if (activeCount >= 4) {
    return {
      active_count: activeCount,
      total_indicators: 4,
      gate_passed: true,
      verdict_level: 'red',
      verdict_label: 'إنذار أحمر — تقاطع كامل للمؤشرات الأربعة (4/4)',
      rule_applied: 'تقاطع رباعي في موقع ناءٍ ومعزول',
    };
  }

  if (activeCount === 3) {
    return {
      active_count: activeCount,
      total_indicators: 4,
      gate_passed: true,
      verdict_level: 'yellow',
      verdict_label: 'إنذار أصفر — تقاطع ثلاثي يتطلب تحققاً إضافياً (3/4)',
      rule_applied: 'تقاطع ثلاثي؛ بانتظار المؤشر الرابع للتصعيد للأحمر',
    };
  }

  if (activeCount === 2) {
    return {
      active_count: activeCount,
      total_indicators: 4,
      gate_passed: false,
      verdict_level: 'monitoring',
      verdict_label: 'رصد صامت للمتابعة فقط — لا يُصدر إنذار (2/4)',
      rule_applied: 'عدم اكتمال عتبة التقاطع (الحد الأدنى 3 مؤشرات)',
    };
  }

  return {
    active_count: activeCount,
    total_indicators: 4,
    gate_passed: false,
    verdict_level: 'suppressed',
    verdict_label: `لا يُصدر إنذار — مؤشر غير كافٍ (${activeCount}/4)`,
    rule_applied: 'منع الإنذار الفردي لتفادي البلاغات الكاذبة',
  };
};

const buildSite = (
  base: Omit<SuspiciousSite, 'correlation_gate' | 'alert_level' | 'alert_label'> & {
    alert_label_override?: string;
  }
): SuspiciousSite => {
  const gate = evaluateCorrelationGate(
    base.is_protected_zone,
    base.indicators,
    base.suppression_reason
  );
  const { alert_label_override, ...rest } = base;
  return {
    ...rest,
    alert_level: gate.verdict_level,
    alert_label: alert_label_override || gate.verdict_label,
    correlation_gate: gate,
  };
};

export const SUSPICIOUS_SITES_MOCK: SuspiciousSite[] = [
  buildSite({
    id: 'HISN-MED-001',
    name: 'وادي العقيق الغربي - النطاق الصحراوي المحمي',
    name_en: 'Western Wadi Al-Aqiq Desert Margin',
    coordinates: [24.412, 39.489],
    alert_label_override: 'إنذار أحمر - تقاطع كامل (4/4) وتأكيد جنائي',
    threat_score: 96.4,
    consecutive_nights: 4,
    brightness_temperature_k: 334.8,
    ndvi_delta: 0.41,
    cluster_radius_km: 0.72,
    sensor_source: 'Multi-Sensor (VIIRS + Landsat 9 + S1 SAR + S2 + RF)',
    first_detected: '2026-10-16 02:40 AST',
    last_pass: '2026-10-19 03:15 AST',
    classification: 'معمل تصنيع ومستودع تمويهي متخفي',
    description:
      'اجتاز الموقع بوابة تقاطع المؤشرات الأربعة في منطقة نائية ومعزولة: انبعاث حراري ليلي (Landsat TIRS 335.6K)، شذوذ طيفي نباتي (+0.41)، تجمعات ليلية متكررة (6 مرات/14 يوماً)، وإشارات اتصالات غير مصرح بها في نطاق منعدم التغطية.',
    action_status: 'إحالة أمنية عاجلة لغرفة العمليات المشتركة (تقاطع 4/4 مؤكد)',
    terrain_type: 'شعب صحراوي صخري ذو تضاريس متدرجة',
    recommended_response: 'اعتراض تكتيكي مباشر وتطويق أمني محكم',
    landsat_tirs_temp_k: 335.6,
    ecostress_lst_k: 336.8,
    s1_coherence_baseline: 0.85,
    s1_coherence_current: 0.45,
    s1_coherence_drop_percent: 46.3,
    s1_coherence_history: generateCoherenceHistory(19, 46.3),
    fusion_details: calculateFusionScore(97.0, 98.2, 95.0, 92.5),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: true,
    thermal_engine_confirmed: true,
    zone_context: 'remote_isolated',
    zone_context_label: 'منطقة نائية ومعزولة',
    is_protected_zone: false,
    movement_pattern: {
      context_label: 'تجمعات ليلية متكررة خارج النطاق العمراني',
      recurring_gatherings_14d: 6,
      peak_window: '01:00 – 04:30 فجراً',
      distance_from_hub_km: 14.8,
      is_known_public_hub: false,
      mobility_verdict: 'حركة غير طبيعية عالية الخطورة (خارج الأسواق والمحاور المعتمدة)',
    },
    rf_signal_summary: {
      detected_devices_count: 4,
      signal_type: 'أجهزة لاسلكية مشفّرة VHF + طرفية فضائية غير مسجّلة',
      coverage_zone_status: 'خارج تغطية الأبراج التجارية المعتمدة',
      unauthorized_flag: true,
      detail: 'رصد 4 بصمات ترددية ليلية متكررة تتزامن مع ذروة الحرارة والمركبات.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '335.6 K',
        threshold_display: '> 328 K ليلاً',
        score: 97,
        detail: 'مؤكد عبر Landsat-9 TIRS و ECOSTRESS كمصدر محرك احتراق داخلي وليس صخوراً.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: true,
        value_display: 'Δ +0.41',
        threshold_display: 'Δ > +0.15',
        score: 93,
        detail: 'قفزة طيفية غير متوافقة مع طبيعة الشعب الصحراوي الجاف (احتمال تمويه أو استنبات).',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: true,
        value_display: '6 تجمعات / 14 يوماً',
        threshold_display: '≥ 3 في منطقة معزولة',
        score: 95,
        detail: 'توافد ليلي متكرر بقطر 720م وهبوط تماسك راداري InSAR بنسبة 46.3%.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: true,
        value_display: '4 أجهزة مشفّرة',
        threshold_display: '≥ 1 في نطاق معزول',
        score: 94,
        detail: 'بث لاسلكي وطرفية اتصال غير مسجلة في منطقة منعدمة التغطية المدنية.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-MED-002',
    name: 'حرة خيبر الجنوبية - النطاق البركاني الوعر',
    name_en: 'Southern Khaybar Volcanic Plateau',
    coordinates: [24.8912, 39.734],
    alert_label_override: 'إنذار أحمر - تقاطع كامل (4/4) في حرة بركانية',
    threat_score: 95.1,
    consecutive_nights: 5,
    brightness_temperature_k: 338.2,
    ndvi_delta: 0.19,
    cluster_radius_km: 0.85,
    sensor_source: 'Landsat-9 TIRS (100m) + Sentinel-1 SAR + RF Spectrum',
    first_detected: '2026-10-15 01:20 AST',
    last_pass: '2026-10-19 02:50 AST',
    classification: 'مستودع تهريب ونقطة لوجستية مخفية في تجاويف صخرية',
    description:
      'تقاطع كامل للمؤشرات الأربعة في حرة بازلتية وعرة تبعد 29 كم عن أقرب مركز تجاري: حرارة احتراق داخلي (337.9K)، شذوذ طيفي للغبار والتمويه (+0.19)، 5 تجمعات ليلية مع هبوط راداري 48.1%، وإشارتا اتصال قصير المدى غير مصرح بهما.',
    action_status: 'قيد المراقبة الفضائية عالية الدقة وتنسيق التدخل',
    terrain_type: 'حرات بركانية بازلتية وعرة ذات مسالك ضيقة',
    recommended_response: 'رصد جوي مسير ليلي وتحديد محاور الدخول والخروج',
    landsat_tirs_temp_k: 337.9,
    ecostress_lst_k: 339.1,
    s1_coherence_baseline: 0.88,
    s1_coherence_current: 0.45,
    s1_coherence_drop_percent: 48.1,
    s1_coherence_history: generateCoherenceHistory(17, 48.1),
    fusion_details: calculateFusionScore(96.0, 97.5, 96.0, 84.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: true,
    thermal_engine_confirmed: true,
    zone_context: 'remote_isolated',
    zone_context_label: 'منطقة نائية ومعزولة',
    is_protected_zone: false,
    movement_pattern: {
      context_label: 'نشاط مركبات متكرر عبر مسلك وعر غير مصنف',
      recurring_gatherings_14d: 5,
      peak_window: '00:30 – 03:45 فجراً',
      distance_from_hub_km: 29.4,
      is_known_public_hub: false,
      mobility_verdict: 'تجمع معزول مشبوه ومتكرر لمدة 5 ليالٍ متتالية',
    },
    rf_signal_summary: {
      detected_devices_count: 2,
      signal_type: 'إشارات راديو قصير المدى VHF غير مرخصة',
      coverage_zone_status: 'خارج نطاق التغطية المدنية',
      unauthorized_flag: true,
      detail: 'نبضات اتصال متزامنة مع دخول وخروج المركبات في المسلك الصخري.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '337.9 K',
        threshold_display: '> 328 K ليلاً',
        score: 98,
        detail: 'مصدر احتراق داخلي مؤكد في حرة بازلتية بعد عزل التسخين الشمسي.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: true,
        value_display: 'Δ +0.19',
        threshold_display: 'Δ > +0.15',
        score: 84,
        detail: 'تغيّر طيفي مخالف لبصمة الصخور البركانية يشير لاستخدام شباك أو أغطية تمويه.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: true,
        value_display: '5 تجمعات / 14 يوماً',
        threshold_display: '≥ 3 في منطقة معزولة',
        score: 96,
        detail: 'هبوط تماسك راداري InSAR بنسبة 48.1% يؤكد استحداث تجاويف وحركة ثقيلة.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: true,
        value_display: '2 جهاز غير مصرح',
        threshold_display: '≥ 1 في نطاق معزول',
        score: 89,
        detail: 'بث VHF ليلي متقطع غير مرتبط بأي جهة تشغيلية مصرحة.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-MED-003',
    name: 'الحناكية - أطراف وادي المحفر الشرقية',
    name_en: 'Al-Hinakiyah - Al-Mahfar Border Range',
    coordinates: [24.521, 40.115],
    alert_label_override: 'إنذار أصفر - تقاطع ثلاثي (3/4) بانتظار التحقق الرابع',
    threat_score: 84.2,
    consecutive_nights: 3,
    brightness_temperature_k: 331.4,
    ndvi_delta: 0.38,
    cluster_radius_km: 0.94,
    sensor_source: 'Sentinel-2 Multi-spectral + VIIRS + S1',
    first_detected: '2026-10-17 03:05 AST',
    last_pass: '2026-10-19 03:40 AST',
    classification: 'استنبات زراعي غير مصرح ذو ري موضعي مخفي',
    description:
      'تقاطع 3 مؤشرات فقط (حرارة ليلية، شذوذ طيفي نباتي +0.38، وحركة ليلية محدودة) دون رصد أي إشارات اتصالات غير مصرح بها. لذا يبقى ضمن الإنذار الأصفر للتحقق دون مداهمة عاجلة.',
    action_status: 'استطلاع جوي مسيّر وطواقم ميدانية مجدولة',
    terrain_type: 'منطقة كثبان رملية هلالية متداخلة مع مجاري سيول جافة',
    recommended_response: 'تحقق مساحي عبر الطائرات بدون طيار وفحص السجل الزراعي',
    landsat_tirs_temp_k: 326.8,
    ecostress_lst_k: 327.4,
    s1_coherence_baseline: 0.81,
    s1_coherence_current: 0.61,
    s1_coherence_drop_percent: 24.5,
    s1_coherence_history: generateCoherenceHistory(22, 24.5),
    fusion_details: calculateFusionScore(82.0, 80.0, 68.0, 95.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'remote_isolated',
    zone_context_label: 'منطقة نائية ومعزولة',
    is_protected_zone: false,
    movement_pattern: {
      context_label: 'تردد محدود لمركبات خفيفة ليلاً',
      recurring_gatherings_14d: 3,
      peak_window: '02:00 – 04:00 فجراً',
      distance_from_hub_km: 19.2,
      is_known_public_hub: false,
      mobility_verdict: 'تجمع متوسط التكرار — يتطلب تحققاً ميدانياً لطيفياً وزراعياً',
    },
    rf_signal_summary: {
      detected_devices_count: 0,
      signal_type: 'لا توجد إشارات غير مصرح بها',
      coverage_zone_status: 'نطاق ضعيف التغطية',
      unauthorized_flag: false,
      detail: 'لم يُرصد أي بث لاسلكي مشفّر أو أجهزة غير مسجلة في الموقع.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '331.4 K',
        threshold_display: '> 328 K ليلاً',
        score: 80,
        detail: 'بصمة حرارية متوسطة لمضخات ري أو مولدات صغيرة ليلاً.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: true,
        value_display: 'Δ +0.38',
        threshold_display: 'Δ > +0.15',
        score: 95,
        detail: 'طفرة نباتية واضحة في موقع غير مسجل كمزرعة مرخصة.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: true,
        value_display: '3 تجمعات / 14 يوماً',
        threshold_display: '≥ 3 في منطقة معزولة',
        score: 72,
        detail: 'تردد مركبات خفيفة مع هبوط تماسك راداري معتدل (24.5%).',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: false,
        value_display: '0 أجهزة',
        threshold_display: '≥ 1 في نطاق معزول',
        score: 10,
        detail: 'غير نشط — لا توجد إشارات اتصالات مشبوهة في الموقع.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-MED-004',
    name: 'ممر بدر - ينبع الشرقي (نطاق الإمداد)',
    name_en: 'Badr - East Yanbu Logistics Corridor',
    coordinates: [24.115, 38.982],
    alert_label_override: 'إنذار أصفر - تقاطع ثلاثي (3/4) قيد الرصد',
    threat_score: 79.5,
    consecutive_nights: 3,
    brightness_temperature_k: 332.6,
    ndvi_delta: 0.06,
    cluster_radius_km: 1.05,
    sensor_source: 'VIIRS 375m + Sentinel-1 GRD + RF',
    first_detected: '2026-10-17 02:15 AST',
    last_pass: '2026-10-19 01:55 AST',
    classification: 'نقطة تفريغ وتبديل مسارات ليلية',
    description:
      'تقاطع 3 مؤشرات (حرارة ليلية، حركة مركبات غير طبيعية، وجهاز اتصال غير مصرح به) مع غياب الشذوذ الطيفي النباتي (Δ +0.06). لذا يصدر إنذار أصفر للرصد الذكي دون تصعيده للأحمر.',
    action_status: 'مراقبة دوريات استطلاع ذكية ومسح مساري',
    terrain_type: 'أودية جبلية ضيقة متصلة بالسهل الساحلي',
    recommended_response: 'نصب كمائن إلكترونية ورادارات استشعار أرضي',
    landsat_tirs_temp_k: 328.2,
    ecostress_lst_k: 329.0,
    s1_coherence_baseline: 0.83,
    s1_coherence_current: 0.59,
    s1_coherence_drop_percent: 28.0,
    s1_coherence_history: generateCoherenceHistory(21, 28.0),
    fusion_details: calculateFusionScore(81.0, 78.0, 72.0, 65.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'remote_isolated',
    zone_context_label: 'منطقة نائية ومعزولة',
    is_protected_zone: false,
    movement_pattern: {
      context_label: 'توقف شاحنات ليلي في مسار جبلي فرعي',
      recurring_gatherings_14d: 4,
      peak_window: '01:15 – 03:30 فجراً',
      distance_from_hub_km: 16.5,
      is_known_public_hub: false,
      mobility_verdict: 'نقطة توقف متكررة خارج الاستراحات والمحطات المعتمدة',
    },
    rf_signal_summary: {
      detected_devices_count: 1,
      signal_type: 'جهاز اتصال ثنائي الاتجاه غير مسجل',
      coverage_zone_status: 'خارج التغطية الخلوية المستقرة',
      unauthorized_flag: true,
      detail: 'رصد نبضة اتصال وحيدة قصيرة بالتزامن مع توقف المركبات.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '332.6 K',
        threshold_display: '> 328 K ليلاً',
        score: 81,
        detail: 'حرارة محركات شاحنات متوقفة ليلاً في بطن وادٍ فرعي.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: false,
        value_display: 'Δ +0.06',
        threshold_display: 'Δ > +0.15',
        score: 24,
        detail: 'غير نشط — الغطاء الطيفي طبيعي ومطابق لبيئة الوادي الجاف.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: true,
        value_display: '4 تجمعات / 14 يوماً',
        threshold_display: '≥ 3 في منطقة معزولة',
        score: 79,
        detail: 'تجمع مركبات ليلي متكرر مع هبوط تماسك 28.0% دون إنشاءات ثابتة.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: true,
        value_display: '1 جهاز غير مسجل',
        threshold_display: '≥ 1 في نطاق معزول',
        score: 74,
        detail: 'إشارة تواصل لاسلكية واحدة غير مرتبطة بمحطات الطرق.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-MED-005',
    name: 'شمال العلا - السهل الرملي المحاذي للحرار',
    name_en: 'North Al-Ula Desert-Lava Boundary',
    coordinates: [25.184, 39.312],
    alert_label_override: 'إنذار أحمر - تقاطع كامل (4/4) وتأكيد جنائي',
    threat_score: 95.1,
    consecutive_nights: 4,
    brightness_temperature_k: 336.1,
    ndvi_delta: 0.44,
    cluster_radius_km: 0.68,
    sensor_source: 'Multi-Sensor (Landsat-9 100m + ECOSTRESS + S1 SAR + S2 + RF)',
    first_detected: '2026-10-16 01:45 AST',
    last_pass: '2026-10-19 02:30 AST',
    classification: 'معمل تصنيع وتعبئة مواد مخدرة مجهز بوحدات تبريد',
    description:
      'أعلى معايير التقاطع والتأكيد الجنائي: جميع المؤشرات الأربعة نشطة في منطقة نائية ومعزولة (حرارة 336.5K، شذوذ طيفي +0.44، هبوط تماسك راداري 49.8% مع 7 تجمعات ليلية، و3 أجهزة اتصال غير مصرح بها).',
    action_status: 'جاهز للمداهمة والتنسيق مع قوة التدخل السريع',
    terrain_type: 'هضاب رملية محاطة بواجهات جبلية صوانية حادة',
    recommended_response: 'مداهمة مشتركة جوية وبرية وتأمين الممرات',
    landsat_tirs_temp_k: 336.5,
    ecostress_lst_k: 337.2,
    s1_coherence_baseline: 0.86,
    s1_coherence_current: 0.43,
    s1_coherence_drop_percent: 49.8,
    s1_coherence_history: generateCoherenceHistory(18, 49.8),
    fusion_details: calculateFusionScore(95.0, 96.0, 96.5, 93.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: true,
    thermal_engine_confirmed: true,
    zone_context: 'remote_isolated',
    zone_context_label: 'منطقة نائية ومعزولة',
    is_protected_zone: false,
    movement_pattern: {
      context_label: 'حركة ليلية مكثفة في جيب صحراوي مغلق',
      recurring_gatherings_14d: 7,
      peak_window: '00:15 – 04:45 فجراً',
      distance_from_hub_km: 31.6,
      is_known_public_hub: false,
      mobility_verdict: 'تجمع معزول فائق التكرار مؤكد بالتداخل الراداري',
    },
    rf_signal_summary: {
      detected_devices_count: 3,
      signal_type: 'شبكة بث محلي مشفّر + مكرر إشارة غير مرخص',
      coverage_zone_status: 'منعدم التغطية المدنية',
      unauthorized_flag: true,
      detail: 'رصد مكرر إشارة غير مصرح به يتواصل مع 3 وحدات متنقلة ليلاً.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '336.5 K',
        threshold_display: '> 328 K ليلاً',
        score: 96,
        detail: 'انبعاث حراري مستمر من وحدات تبريد ومولدات طاقة ليلاً.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: true,
        value_display: 'Δ +0.44',
        threshold_display: 'Δ > +0.15',
        score: 93,
        detail: 'شذوذ طيفي مرتفع يدل على تغطية اصطناعية أو استنبات محمي.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: true,
        value_display: '7 تجمعات / 14 يوماً',
        threshold_display: '≥ 3 في منطقة معزولة',
        score: 97,
        detail: 'هبوط تماسك راداري InSAR بنسبة 49.8% يؤكد أعمال حفر ومخابئ.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: true,
        value_display: '3 أجهزة ومكرر',
        threshold_display: '≥ 1 في نطاق معزول',
        score: 95,
        detail: 'بث غير مرخص عالي الثقة في منطقة معزولة تماماً.',
      },
    ],
  }),
];

// Protected Benign Zones — Demonstrates automatic alert suppression to protect innocent sites
export const PROTECTED_ZONES_MOCK: SuspiciousSite[] = [
  buildSite({
    id: 'HISN-SAFE-001',
    name: 'حراج المدينة المنورة العام (سوق تجاري معتمد)',
    name_en: 'Al-Madinah Public Haraj Market',
    coordinates: [24.4326, 39.654],
    alert_label_override: 'موقع محمي ومستثنى — نشاط حراج وتجمع طبيعي',
    threat_score: 0.0,
    consecutive_nights: 0,
    brightness_temperature_k: 311.2,
    ndvi_delta: 0.02,
    cluster_radius_km: 0.55,
    sensor_source: 'Contextual Mobility Filter + Municipal Registry',
    first_detected: 'مسجّل مسبقاً كمنطقة تجارية عامة',
    last_pass: '2026-10-19 03:10 AST',
    classification: 'سوق وحراج عام — موقع بريء محمي من الإنذارات',
    description:
      'رغم ارتفاع كثافة الحركة اليومية والأجهزة الخلوية التجارية بشكل كبير، يصنّف النظام هذا الموقع تلقائياً ضمن «المواقع المعروفة والمعتمدة» ويمنع إصدار أي إنذار لحماية روّاد السوق وترشيد الجهود الأمنية.',
    action_status: 'مستثنى تلقائياً — لا يتطلب أي تدخل ميداني',
    terrain_type: 'نطاق تجاري حضري منظم',
    recommended_response: 'لا يوجد إجراء — استمرار الحماية والاستثناء السياقي',
    landsat_tirs_temp_k: 309.5,
    ecostress_lst_k: 310.1,
    s1_coherence_baseline: 0.52,
    s1_coherence_current: 0.49,
    s1_coherence_drop_percent: 5.8,
    s1_coherence_history: generateCoherenceHistory(15, 5.8),
    fusion_details: calculateFusionScore(18.0, 14.0, 8.0, 5.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'known_market',
    zone_context_label: 'حراج / سوق عام معروف (محمي)',
    is_protected_zone: true,
    suppression_reason:
      'كثافة التجمع والاتصالات ناتجة عن نشاط حراج وتجارة يومية مشروعة داخل نطاق معتمد — تم قمع الإنذار لحماية الموقع البريء.',
    movement_pattern: {
      context_label: 'حركة تجارية ومزاد عام طبيعي',
      recurring_gatherings_14d: 184,
      peak_window: '16:00 – 23:00 مساءً',
      distance_from_hub_km: 0.0,
      is_known_public_hub: true,
      mobility_verdict: 'تجمع حركي طبيعي متوقع — لا يُحتسب كمؤشر اشتباه',
    },
    rf_signal_summary: {
      detected_devices_count: 140,
      signal_type: 'هواتف خلوية مدنية ونقاط دفع إلكتروني مرخصة',
      coverage_zone_status: 'تغطية تجارية حضرية كاملة',
      unauthorized_flag: false,
      detail: 'جميع الإشارات متوافقة مع شبكات الاتصالات المدنية المعتمدة.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: false,
        value_display: '309.5 K',
        threshold_display: '> 328 K ليلاً',
        score: 14,
        detail: 'حرارة طبيعية ضمن المعدل الحضري المعتاد.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: false,
        value_display: 'Δ +0.02',
        threshold_display: 'Δ > +0.15',
        score: 5,
        detail: 'لا يوجد تغير طيفي غير طبيعي.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: false,
        value_display: 'حركة سوق طبيعية (184/14ي)',
        threshold_display: 'تُستثنى في الأسواق',
        score: 0,
        detail: 'رغم الكثافة العالية، الحركة طبيعية ومعتمدة داخل حراج معروف.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: false,
        value_display: 'إشارات مدنية مرخصة',
        threshold_display: '≥ 1 غير مصرح',
        score: 0,
        detail: 'هواتف وشبكات دفع مدنية طبيعية داخل نطاق التغطية.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-SAFE-002',
    name: 'السوق المركزي للخضار والفواكه - المدينة المنورة',
    name_en: 'Al-Madinah Central Produce Market',
    coordinates: [24.482, 39.591],
    alert_label_override: 'موقع محمي ومستثنى — شحن وإمداد غذائي ليلي',
    threat_score: 0.0,
    consecutive_nights: 0,
    brightness_temperature_k: 318.5,
    ndvi_delta: 0.04,
    cluster_radius_km: 0.48,
    sensor_source: 'Contextual Mobility Filter + Logistics Registry',
    first_detected: 'مسجّل مسبقاً كسوق إمداد مركزي',
    last_pass: '2026-10-19 03:20 AST',
    classification: 'سوق مركزي معتمد — موقع بريء محمي من الإنذارات',
    description:
      'يشهد السوق حركة شاحنات تبريد وتجمعات تجار في ساعات الفجر، وهي ظروف كانت ستُسبّب إنذاراً كاذباً بالأنظمة التقليدية. بوابة السياق في «حِصْن» تعزل النشاط تلقائياً وتحمي الموقع.',
    action_status: 'مستثنى تلقائياً — حركة إمداد غذائي معتمدة',
    terrain_type: 'سوق مركزي وساحات شحن حضرية',
    recommended_response: 'لا يوجد إجراء — الموقع محمي ضمن القائمة البيضاء المعتمدة',
    landsat_tirs_temp_k: 317.8,
    ecostress_lst_k: 318.2,
    s1_coherence_baseline: 0.49,
    s1_coherence_current: 0.46,
    s1_coherence_drop_percent: 6.1,
    s1_coherence_history: generateCoherenceHistory(12, 6.1),
    fusion_details: calculateFusionScore(24.0, 20.0, 9.0, 8.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'known_market',
    zone_context_label: 'حراج / سوق عام معروف (محمي)',
    is_protected_zone: true,
    suppression_reason:
      'حرارة شاحنات التبريد والتجمع الفجري نشاط لوجستي غذائي مشروع ومعتاد يومياً في السوق المركزي.',
    movement_pattern: {
      context_label: 'توريد وتفريغ منتجات زراعية يومياً',
      recurring_gatherings_14d: 210,
      peak_window: '03:00 – 07:30 صباحاً',
      distance_from_hub_km: 0.0,
      is_known_public_hub: true,
      mobility_verdict: 'تجمع تجاري متوقع — محمي من الإنذارات الكاذبة',
    },
    rf_signal_summary: {
      detected_devices_count: 95,
      signal_type: 'شبكات خلوية وأجهزة تتبع أساطيل مرخصة',
      coverage_zone_status: 'تغطية حضرية كاملة',
      unauthorized_flag: false,
      detail: 'كافة أجهزة التتبع والاتصالات ضمن التصاريح التجارية النظامية.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: false,
        value_display: '317.8 K',
        threshold_display: '> 328 K ليلاً',
        score: 20,
        detail: 'حرارة معتدلة ناتجة عن محركات التبريد المعتادة دون شذوذ.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: false,
        value_display: 'Δ +0.04',
        threshold_display: 'Δ > +0.15',
        score: 8,
        detail: 'بصمة طيفية مستقرة لموقع السوق المركزي.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: false,
        value_display: 'شحن وتوريد طبيعي (210/14ي)',
        threshold_display: 'تُستثنى في الأسواق',
        score: 0,
        detail: 'حركة شاحنات معتادة ومطابقة لجدول السوق المركزي.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: false,
        value_display: 'أجهزة أساطيل مرخصة',
        threshold_display: '≥ 1 غير مصرح',
        score: 0,
        detail: 'لا توجد إشارات مخفية أو غير مصرح بها.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-SAFE-003',
    name: 'المنطقة الصناعية المعتمدة - المدينة المنورة',
    name_en: 'Al-Madinah Authorized Industrial Zone',
    coordinates: [24.4055, 39.687],
    alert_label_override: 'موقع محمي ومستثنى — منشآت صناعية مرخصة',
    threat_score: 0.0,
    consecutive_nights: 0,
    brightness_temperature_k: 333.2,
    ndvi_delta: 0.01,
    cluster_radius_km: 1.2,
    sensor_source: 'Industrial Heat Whitelist + Multi-Indicator Gate',
    first_detected: 'مسجّل مسبقاً كمنطقة صناعية مرخصة',
    last_pass: '2026-10-19 03:12 AST',
    classification: 'منشآت صناعية مرخصة — استثناء تلقائي من الإنذارات',
    description:
      'يسجّل الموقع حرارة ليلية عالية (333.2K) وحركة شاحنات مستمرة، لكن وجوده ضمن السجل الصناعي المعتمد وعدم تقاطع الشذوذ الطيفي أو الاتصالات غير المصرح بها يمنع إصدار أي بلاغ كاذب.',
    action_status: 'مستثنى تلقائياً — حرارة مصانع مرخصة',
    terrain_type: 'منطقة صناعية مخططة',
    recommended_response: 'لا يوجد إجراء — ترشيد الدوريات للمواقع المعزولة فقط',
    landsat_tirs_temp_k: 332.4,
    ecostress_lst_k: 333.0,
    s1_coherence_baseline: 0.78,
    s1_coherence_current: 0.74,
    s1_coherence_drop_percent: 5.1,
    s1_coherence_history: generateCoherenceHistory(10, 5.1),
    fusion_details: calculateFusionScore(42.0, 38.0, 7.0, 4.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'authorized_industrial',
    zone_context_label: 'منطقة صناعية معتمدة (محمية)',
    is_protected_zone: true,
    suppression_reason:
      'الانبعاث الحراري الليلي صادر عن أفران ومولدات مصانع مرخصة رسمياً — تم كتم الإنذار لتفادي هدر الموارد الأمنية.',
    movement_pattern: {
      context_label: 'مناوبات عمالة وشحن صناعي مستمر',
      recurring_gatherings_14d: 320,
      peak_window: 'على مدار الساعة (مناوبات ليلية)',
      distance_from_hub_km: 0.0,
      is_known_public_hub: true,
      mobility_verdict: 'حركة تشغيلية صناعية طبيعية — مستثناة تلقائياً',
    },
    rf_signal_summary: {
      detected_devices_count: 28,
      signal_type: 'ترددات تشغيل صناعية مرخصة رسمياً',
      coverage_zone_status: 'نطاق صناعي مرخص ومراقب',
      unauthorized_flag: false,
      detail: 'كافة الترددات مطابقة لسجل هيئة الاتصالات للمصانع العاملة.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: true,
        value_display: '332.4 K (مرخّصة)',
        threshold_display: '> 328 K ليلاً',
        score: 38,
        detail: 'حرارة مرتفعة لكنها مفسّرة بنشاط مصانع مرخصة مسجّلة مسبقاً.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: false,
        value_display: 'Δ +0.01',
        threshold_display: 'Δ > +0.15',
        score: 4,
        detail: 'لا يوجد شذوذ نباتي أو تمويه.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: false,
        value_display: 'حركة صناعية معتادة',
        threshold_display: 'تُستثنى في الصناعية',
        score: 0,
        detail: 'حركة شاحنات ومناوبات مصانع ضمن السياق الطبيعي.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: false,
        value_display: 'ترددات مصانع مرخصة',
        threshold_display: '≥ 1 غير مصرح',
        score: 0,
        detail: 'جميع الإشارات مسجلة ومرخصة.',
      },
    ],
  }),

  buildSite({
    id: 'HISN-SAFE-004',
    name: 'محور ومحطة استراحة طريق الهجرة المعتمدة',
    name_en: 'Al-Hijrah Highway Public Rest Corridor',
    coordinates: [24.331, 39.528],
    alert_label_override: 'موقع محمي ومستثنى — ممر نقل وخدمات عامة',
    threat_score: 0.0,
    consecutive_nights: 0,
    brightness_temperature_k: 319.1,
    ndvi_delta: 0.03,
    cluster_radius_km: 0.6,
    sensor_source: 'Highway Corridor Whitelist + Mobility Context',
    first_detected: 'مسجّل مسبقاً كمحور نقل عام',
    last_pass: '2026-10-19 02:55 AST',
    classification: 'محور نقل وخدمات مسافريين — محمي من الإنذار',
    description:
      'توقف متكرر للمركبات ليلاً في استراحة ومضخة وقود على طريق الهجرة السريع. يفصل النظام بوضوح بين توقف المسافرين في المحاور العامة والتجمعات السرية في المناطق النائية.',
    action_status: 'مستثنى تلقائياً — حركة مسافرين اعتيادية',
    terrain_type: 'محور طريق سريع وخدمات عامة',
    recommended_response: 'لا يوجد إجراء — الموقع مصنف كآمن وطبيعي',
    landsat_tirs_temp_k: 318.2,
    ecostress_lst_k: 318.9,
    s1_coherence_baseline: 0.61,
    s1_coherence_current: 0.58,
    s1_coherence_drop_percent: 4.9,
    s1_coherence_history: generateCoherenceHistory(14, 4.9),
    fusion_details: calculateFusionScore(22.0, 18.0, 6.0, 6.0),
    optical_image_url: sentinel2Optical,
    thermal_image_url: landsatThermal,
    sar_coherence_image_url: sentinel1Sar,
    surface_disturbance_confirmed: false,
    thermal_engine_confirmed: false,
    zone_context: 'public_corridor',
    zone_context_label: 'محور نقل عام معتمد (محمي)',
    is_protected_zone: true,
    suppression_reason:
      'تجمع المركبات الليلي يقع مباشرة داخل محطة خدمات على طريق الهجرة العام وليس في نطاق ناءٍ أو معزول.',
    movement_pattern: {
      context_label: 'توقف مسافرين وحافلات على الطريق العام',
      recurring_gatherings_14d: 265,
      peak_window: '21:00 – 04:00 ليلاً',
      distance_from_hub_km: 0.0,
      is_known_public_hub: true,
      mobility_verdict: 'تجمع مسافرين اعتيادي على محور رسمي',
    },
    rf_signal_summary: {
      detected_devices_count: 64,
      signal_type: 'هواتف مسافرين ضمن تغطية برج الطريق السريع',
      coverage_zone_status: 'تغطية خلوية عامة مستقرة',
      unauthorized_flag: false,
      detail: 'لا توجد أي أجهزة راديو مشفرة أو غير مرخصة.',
    },
    indicators: [
      {
        key: 'nocturnal_thermal',
        label: 'الانبعاث الحراري الليلي',
        short_label: 'الحرارة الليلية',
        active: false,
        value_display: '318.2 K',
        threshold_display: '> 328 K ليلاً',
        score: 18,
        detail: 'حرارة عادية لمركبات مسافرين في استراحة عامة.',
      },
      {
        key: 'spectral_ndvi',
        label: 'الشذوذ الطيفي النباتي',
        short_label: 'الشذوذ الطيفي',
        active: false,
        value_display: 'Δ +0.03',
        threshold_display: 'Δ > +0.15',
        score: 6,
        detail: 'لا يوجد تغير طيفي غير طبيعي.',
      },
      {
        key: 'abnormal_movement',
        label: 'كثافة الحركة غير الطبيعية',
        short_label: 'الحركة المشبوهة',
        active: false,
        value_display: 'حركة طريق عام (265/14ي)',
        threshold_display: 'تُستثنى في المحاور',
        score: 0,
        detail: 'توقف اعتيادي للمسافرين في محطة خدمات معروفة.',
      },
      {
        key: 'unauthorized_rf',
        label: 'إشارات الاتصالات والأجهزة غير المصرح بها',
        short_label: 'إشارات RF غير مصرحة',
        active: false,
        value_display: 'أجهزة مسافرين مدنية',
        threshold_display: '≥ 1 غير مصرح',
        score: 0,
        detail: 'جميع الإشارات تابعة لشبكات الجوال المعتمدة.',
      },
    ],
  }),
];

export const ALL_MONITORED_SITES: SuspiciousSite[] = [
  ...SUSPICIOUS_SITES_MOCK,
  ...PROTECTED_ZONES_MOCK,
];

export const SYSTEM_METRICS = {
  accuracy_rate: 94.6,
  forensic_accuracy_rate: 98.2,
  detection_window_hours: 72,
  traditional_detection_days: 45,
  initial_alerts: 124,
  filtered_verified_targets: 5,
  protected_benign_zones_count: 4,
  suppressed_innocent_alerts: 119,
  false_alarm_reduction_percentage: 96.0,
  update_cycle_hours: 6,
  coverage_area_sqkm: '151,990 كم²',
  satellites_integrated: 6,
  monitored_region: 'منطقة المدينة المنورة والمحافظات التابعة',
  sar_coherence_threshold_percent: 40.0,
  thermal_spatial_resolution_meters: 100,
  ecostress_resolution_meters: 70,
  optical_resolution_meters: 10,
  min_intersecting_indicators: 3,
  total_correlation_indicators: 4,
};

export const CORRELATION_INDICATORS_META = [
  {
    key: 'nocturnal_thermal' as IndicatorKey,
    title: 'الانبعاث الحراري الليلي',
    en: 'Nocturnal Thermal Emission',
    source: 'VIIRS 375m + Landsat-9 TIRS (100m) + ECOSTRESS (70m)',
    description:
      'تمييز حرارة المولدات والمحركات والمعامل الليلية عن التسخين الشمسي الطبيعي للصخور والحرات البازلتية.',
  },
  {
    key: 'spectral_ndvi' as IndicatorKey,
    title: 'الشذوذ الطيفي النباتي',
    en: 'Spectral / NDVI Anomaly',
    source: 'Copernicus Sentinel-2 MSI (10m)',
    description:
      'اكتشاف الطفرات النباتية غير المفسّرة أو شباك وأغطية التمويه في البيئات الصحراوية الجافة.',
  },
  {
    key: 'abnormal_movement' as IndicatorKey,
    title: 'كثافة الحركة غير الطبيعية',
    en: 'Contextual Abnormal Mobility',
    source: 'Sentinel-1 SAR Coherence + Mobility Clustering',
    description:
      'التفريق الذكي بين الزحام الطبيعي في الحراج والأسواق وبين التجمعات المتكررة في المناطق النائية والمعزولة.',
  },
  {
    key: 'unauthorized_rf' as IndicatorKey,
    title: 'إشارات الاتصالات والأجهزة غير المصرح بها',
    en: 'Unauthorized Comms & RF Signals',
    source: 'RF Spectrum Filtering + Tower Coverage Context',
    description:
      'رصد البث اللاسلكي المشفّر أو الطرفيات غير المسجّلة في مناطق منعدمة التغطية المدنية، مع تجاهل هواتف الأسواق العامة.',
  },
];

export const ALGORITHM_STEPS = [
  {
    step: 1,
    title: '1. المسح الواسع: سحب بيانات NASA FIRMS كل 6 ساعات',
    en: 'Wide-Area Scanning (VIIRS 375m & MODIS 1km)',
    description:
      'المسح الاستطلاعي الأولي لمنطقة المدينة المنورة لرصد البؤر الحرارية الليلية واستخراج الإحداثيات الأولية.',
    tech: 'NASA FIRMS API / VIIRS I4 / MODIS',
    highlight: 'دقة 375م - 1 كم',
  },
  {
    step: 2,
    title: '2. التمييز السياقي للحركة وحماية المواقع البريئة',
    en: 'Contextual Mobility Filter (Markets vs Isolated Zones)',
    description:
      'تصفية الحراج والأسواق المركزية والمناطق الصناعية المعتمدة ومحاور النقل العامة تلقائياً، والتركيز فقط على التجمعات المتكررة في المناطق النائية والمعزولة.',
    tech: 'Mobility Context Engine / Protected Zone Registry',
    highlight: 'استثناء تلقائي للحراج والأسواق',
  },
  {
    step: 3,
    title: '3. التدقيق الحراري والراداري الثاقب (Landsat + Sentinel-1)',
    en: 'High-Resolution Thermal & SAR Coherence Confirmation',
    description:
      'التحقق عبر Landsat-9 TIRS (100م) و ECOSTRESS (70م) ورادار Sentinel-1 InSAR (هبوط تماسك > 40%) لكشف الحفر والتمويه حتى تحت الغيوم وليلاً.',
    tech: 'Landsat TIRS / ECOSTRESS / Sentinel-1 GRD',
    highlight: 'دقة 70م حراري + هبوط تماسك > 40%',
  },
  {
    step: 4,
    title: '4. بوابة تقاطع المؤشرات الأربعة قبل إصدار أي إنذار',
    en: '4-Indicator Intersection Gate',
    description:
      'لا يُصدر النظام أي إنذار عند وجود مؤشر واحد أو اثنين. تتطلب الإحالة تقاطع: الحرارة الليلية، الشذوذ الطيفي، كثافة الحركة غير الطبيعية، وإشارات الاتصالات غير المصرح بها (3/4 أصفر، 4/4 أحمر مؤكد).',
    tech: 'Cross-Correlation Gate / Weighted Forensic Fusion',
    highlight: '4/4 مؤشرات → إنذار أحمر مؤكد',
  },
];

export const VISION_2030_PILLARS = [
  {
    title: 'حماية المواقع البريئة والمجتمع',
    subtitle: 'تمييز عادل بين الحياة اليومية والنشاط المشبوه',
    text: 'عزل الحراج والأسواق والمناطق الصناعية والمحاور العامة تلقائياً يضمن عدم إزعاج الأنشطة المشروعة وحماية خصوصية المجتمع واستقراره.',
    icon: 'ShieldCheck',
  },
  {
    title: 'بوابة تقاطع المؤشرات الأربعة',
    subtitle: 'صفر إنذارات عشوائية أو فردية',
    text: 'ربط الحرارة الليلية بالشذوذ الطيفي والحركة غير الطبيعية وإشارات الاتصالات غير المصرح بها في نفس النقطة يمنع التصعيد غير المبرر.',
    icon: 'Satellite',
  },
  {
    title: 'ترشيد الجهود الأمنية بنسبة 96%',
    subtitle: 'توجيه الدوريات إلى الأهداف المؤكدة فقط',
    text: 'خفض 124 رصداً أولياً إلى 5 أهداف متقاطعة ومؤكدة يوفر ساعات الطيران والدوريات ويرفع الجاهزية الميدانية لأعلى مستوى.',
    icon: 'Target',
  },
  {
    title: 'الريادة الإقليمية للمدينة المنورة',
    subtitle: 'نموذج المدن الذكية الآمنة',
    text: 'تحويل منطقة المدينة المنورة إلى نموذج وطني قابل للاعتماد الميداني في توظيف الاستشعار الفضائي المتكامل لصون أمن أرض الحرمين الشريفين.',
    icon: 'Award',
  },
];
