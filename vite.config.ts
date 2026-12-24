import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ahmed/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'mock-madinah-api',
      configureServer(server) {
        const apiHandler = (_req: any, res: any) => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          const data = {
            status: 'success',
            region: 'المدينة المنورة',
            target_boundary: 'Al-Madinah Al-Munawwarah Metropolitan & Rural Fringe',
            timestamp: new Date().toISOString(),
            algorithm_version: 'HISN-FORENSIC-v3.0 (Phase 3 - Multi-Indicator Gate)',
            satellites: [
              'NASA FIRMS (VIIRS 375m & MODIS 1km)',
              'Landsat 8/9 Collection 2 Level 2 (TIRS Band 10 100m)',
              'NASA ECOSTRESS L2 LST (70m)',
              'Copernicus Sentinel-1 GRD InSAR Coherence (Radar SAR)',
              'Copernicus Sentinel-2 MSI (10m Optical / NDVI)',
              'Contextual Mobility & RF Spectrum Filter',
            ],
            correlation_gate_rule: {
              required_indicators: [
                'nocturnal_thermal (الانبعاث الحراري الليلي)',
                'spectral_ndvi (الشذوذ الطيفي النباتي)',
                'abnormal_movement (كثافة الحركة غير الطبيعية)',
                'unauthorized_rf (إشارات الاتصالات والأجهزة غير المصرح بها)',
              ],
              minimum_to_alert: 3,
              thresholds: {
                '0-1': 'suppressed (لا يُصدر إنذار)',
                '2': 'monitoring (رصد صامت للمتابعة فقط)',
                '3': 'yellow (إنذار أصفر - تحقق إضافي)',
                '4': 'red (إنذار أحمر مؤكد - إحالة أمنية)',
              },
            },
            mobility_context_filter: {
              protected_zone_types: ['known_market', 'authorized_industrial', 'public_corridor'],
              protected_zones_count: 4,
              suppressed_false_alarms: 119,
              false_alarm_reduction_percent: 96.0,
            },
            total_detected_suspicious: 5,
            protected_benign_zones: [
              {
                id: 'HISN-SAFE-001',
                name: 'حراج المدينة المنورة العام',
                zone_context: 'known_market',
                alert_level: 'suppressed',
                is_protected_zone: true,
                suppression_reason: 'حركة حراج وتجارة يومية مشروعة — مستثنى لحماية الموقع البريء',
              },
              {
                id: 'HISN-SAFE-002',
                name: 'السوق المركزي للخضار والفواكه',
                zone_context: 'known_market',
                alert_level: 'suppressed',
                is_protected_zone: true,
                suppression_reason: 'شحن وإمداد غذائي فجري معتمد — لا يُصدر إنذار',
              },
              {
                id: 'HISN-SAFE-003',
                name: 'المنطقة الصناعية المعتمدة',
                zone_context: 'authorized_industrial',
                alert_level: 'suppressed',
                is_protected_zone: true,
                suppression_reason: 'حرارة مصانع وترددات صناعية مرخصة رسمياً',
              },
              {
                id: 'HISN-SAFE-004',
                name: 'محطة استراحة طريق الهجرة المعتمدة',
                zone_context: 'public_corridor',
                alert_level: 'suppressed',
                is_protected_zone: true,
                suppression_reason: 'حركة مسافرين اعتيادية على محور طريق عام',
              },
            ],
            sites: [
              {
                id: 'HISN-MED-001',
                name: 'وادي العقيق الغربي - النطاق الصحراوي المحمي',
                name_en: 'Western Wadi Al-Aqiq Desert Margin',
                coordinates: [24.412, 39.489],
                zone_context: 'remote_isolated',
                is_protected_zone: false,
                alert_level: 'red',
                alert_label: 'إنذار أحمر - تقاطع كامل (4/4) وتأكيد جنائي',
                threat_score: 96.4,
                landsat_tirs_temp_k: 335.6,
                ecostress_lst_k: 336.8,
                s1_coherence_drop_percent: 46.3,
                ndvi_delta: 0.41,
                indicators_intersected: 4,
                indicators: {
                  nocturnal_thermal: true,
                  spectral_ndvi: true,
                  abnormal_movement: true,
                  unauthorized_rf: true,
                },
                movement_pattern: '6 تجمعات ليلية متكررة في منطقة نائية تبعد 14.8 كم عن أقرب سوق',
                rf_signals: '4 أجهزة لاسلكية مشفرة VHF + طرفية فضائية غير مسجلة',
              },
              {
                id: 'HISN-MED-002',
                name: 'حرة خيبر الجنوبية - النطاق البركاني الوعر',
                name_en: 'Southern Khaybar Volcanic Plateau',
                coordinates: [24.8912, 39.734],
                zone_context: 'remote_isolated',
                is_protected_zone: false,
                alert_level: 'red',
                alert_label: 'إنذار أحمر - تقاطع كامل (4/4) في حرة بركانية',
                threat_score: 95.1,
                landsat_tirs_temp_k: 337.9,
                ecostress_lst_k: 339.1,
                s1_coherence_drop_percent: 48.1,
                ndvi_delta: 0.19,
                indicators_intersected: 4,
                indicators: {
                  nocturnal_thermal: true,
                  spectral_ndvi: true,
                  abnormal_movement: true,
                  unauthorized_rf: true,
                },
                movement_pattern: '5 تجمعات ليلية عبر مسلك وعر يبعد 29.4 كم عن أقرب مركز تجاري',
                rf_signals: 'جهازا راديو VHF قصير المدى غير مرخصين',
              },
              {
                id: 'HISN-MED-003',
                name: 'الحناكية - أطراف وادي المحفر الشرقية',
                name_en: 'Al-Hinakiyah - Al-Mahfar Border Range',
                coordinates: [24.521, 40.115],
                zone_context: 'remote_isolated',
                is_protected_zone: false,
                alert_level: 'yellow',
                alert_label: 'إنذار أصفر - تقاطع ثلاثي (3/4) بانتظار التحقق الرابع',
                threat_score: 84.2,
                landsat_tirs_temp_k: 326.8,
                ecostress_lst_k: 327.4,
                s1_coherence_drop_percent: 24.5,
                ndvi_delta: 0.38,
                indicators_intersected: 3,
                indicators: {
                  nocturnal_thermal: true,
                  spectral_ndvi: true,
                  abnormal_movement: true,
                  unauthorized_rf: false,
                },
                movement_pattern: '3 تجمعات ليلية محدودة في موقع يبعد 19.2 كم عن أقرب سوق',
                rf_signals: 'لا توجد إشارات غير مصرح بها',
              },
              {
                id: 'HISN-MED-004',
                name: 'ممر بدر - ينبع الشرقي (نطاق الإمداد)',
                name_en: 'Badr - East Yanbu Logistics Corridor',
                coordinates: [24.115, 38.982],
                zone_context: 'remote_isolated',
                is_protected_zone: false,
                alert_level: 'yellow',
                alert_label: 'إنذار أصفر - تقاطع ثلاثي (3/4) قيد الرصد',
                threat_score: 79.5,
                landsat_tirs_temp_k: 328.2,
                ecostress_lst_k: 329.0,
                s1_coherence_drop_percent: 28.0,
                ndvi_delta: 0.06,
                indicators_intersected: 3,
                indicators: {
                  nocturnal_thermal: true,
                  spectral_ndvi: false,
                  abnormal_movement: true,
                  unauthorized_rf: true,
                },
                movement_pattern: '4 تجمعات ليلية في مسار جبلي فرعي يبعد 16.5 كم عن أقرب محطة',
                rf_signals: 'جهاز اتصال ثنائي الاتجاه غير مسجل',
              },
              {
                id: 'HISN-MED-005',
                name: 'شمال العلا - السهل الرملي المحاذي للحرار',
                name_en: 'North Al-Ula Desert-Lava Boundary',
                coordinates: [25.184, 39.312],
                zone_context: 'remote_isolated',
                is_protected_zone: false,
                alert_level: 'red',
                alert_label: 'إنذار أحمر - تقاطع كامل (4/4) وتأكيد جنائي',
                threat_score: 95.1,
                landsat_tirs_temp_k: 336.5,
                ecostress_lst_k: 337.2,
                s1_coherence_drop_percent: 49.8,
                ndvi_delta: 0.44,
                indicators_intersected: 4,
                indicators: {
                  nocturnal_thermal: true,
                  spectral_ndvi: true,
                  abnormal_movement: true,
                  unauthorized_rf: true,
                },
                movement_pattern: '7 تجمعات ليلية مكثفة في جيب صحراوي مغلق يبعد 31.6 كم',
                rf_signals: 'شبكة بث محلي مشفر + مكرر إشارة غير مرخص',
              },
            ],
          };
          res.end(JSON.stringify(data, null, 2));
        };

        server.middlewares.use('/api/suspicious/madinah', apiHandler);
        server.middlewares.use('/ahmed/api/suspicious/madinah', apiHandler);

        server.middlewares.use((req: any, res: any, next: any) => {
          if (req.url === '/' || req.url === '') {
            res.writeHead(302, { Location: '/ahmed/' });
            res.end();
            return;
          }
          next();
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname || process.cwd(), '.'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
