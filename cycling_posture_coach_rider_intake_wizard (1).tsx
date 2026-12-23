import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bike,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  Ruler,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';

// ============================================================================
// CONSTANTS & EXACT 19-COLUMN SCHEMA FOR `cycling-posture-coach-db` -> `Riders`
// ============================================================================

const RIDERS_COLUMNS = [
  'rider_id',
  'rider_name',
  'age_years',
  'sex',
  'experience_level',
  'primary_goal',
  'weekly_hours',
  'height_cm',
  'weight_kg',
  'inseam_cm',
  'torso_length_cm',
  'arm_length_cm',
  'femur_length_cm',
  'shoe_size_eu',
  'hamstring_flexibility',
  'hip_mobility',
  'core_stability',
  'discomfort_areas',
  'injury_history_notes',
];

const STORAGE_KEYS = {
  RIDERS: 'cpc_saved_riders_v1',
  SYNC_CONFIG: 'cpc_sheets_sync_config_v1',
};

const SEX_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

const EXPERIENCE_LEVELS = [
  {
    value: 'Beginner',
    subtitle: 'New to structured cycling or < 1 year',
    hint: 'Prioritizes stability & comfort',
  },
  {
    value: 'Intermediate',
    subtitle: 'Consistent weekly rides, 1–3 years',
    hint: 'Balanced efficiency & endurance',
  },
  {
    value: 'Advanced',
    subtitle: 'High volume, group rides or events',
    hint: 'Supports lower, efficient posture',
  },
  {
    value: 'Competitive',
    subtitle: 'Racing, time trials, or peak output',
    hint: 'Aggressive aerodynamic targets',
  },
];

const PRIMARY_GOALS = [
  {
    value: 'Comfort/Endurance',
    postureHint: 'Upright torso (45°–55°), relaxed reach',
  },
  {
    value: 'Balanced',
    postureHint: 'Neutral all-road posture (40°–48°)',
  },
  {
    value: 'Performance',
    postureHint: 'Forward pelvic tilt (35°–43°), power focus',
  },
  {
    value: 'Aero/Racing',
    postureHint: 'Low frontal area (25°–36°), deep hip angle',
  },
  {
    value: 'Rehab',
    postureHint: 'Conservative joint angles, low lumbar load',
  },
];

const HAMSTRING_OPTIONS = [
  {
    value: 'Low',
    title: 'Low Flexibility',
    desc: 'Standing straight-leg reach: fingertips stop above mid-shin.',
    badge: 'Triggers +4° to +5° upright torso adjustment',
    badgeType: 'amber',
  },
  {
    value: 'Moderate',
    title: 'Moderate Flexibility',
    desc: 'Fingertips reach ankles or lightly brush toes without rounding heavily.',
    badge: 'Standard benchmark range',
    badgeType: 'teal',
  },
  {
    value: 'High',
    title: 'High Flexibility',
    desc: 'Palms or knuckles rest comfortably on the floor with straight legs.',
    badge: 'Supports deeper aero drop',
    badgeType: 'emerald',
  },
];

const HIP_OPTIONS = [
  {
    value: 'Low',
    title: 'Low Mobility',
    desc: 'Lying flat, pulled knee stops short of chest or opposite thigh lifts off floor.',
  },
  {
    value: 'Moderate',
    title: 'Moderate Mobility',
    desc: 'Thigh approaches chest with mild stretch while opposite leg stays relaxed.',
  },
  {
    value: 'High',
    title: 'High Mobility',
    desc: 'Thigh comfortably meets chest with opposite leg resting flat on the floor.',
  },
];

const CORE_OPTIONS = [
  { value: 1, label: '1', plank: '< 30s', note: 'Heavy hand pressure on bars' },
  { value: 2, label: '2', plank: '30–45s', note: 'Fatigues on longer rides' },
  { value: 3, label: '3', plank: '45–75s', note: 'Solid endurance baseline' },
  { value: 4, label: '4', plank: '75–120s', note: 'Strong pelvic stability' },
  { value: 5, label: '5', plank: '> 2 min', note: 'Light hands, aero-ready' },
];

const DISCOMFORT_OPTIONS = [
  'None',
  'Anterior Knee',
  'Posterior Knee',
  'Lower Back',
  'Neck/Shoulders',
  'Hands/Wrists',
  'Saddle',
  'Feet',
];

const MEASUREMENT_GUIDES = {
  height_cm: {
    title: 'Standing Height',
    instruction:
      'Stand barefoot with heels and back flat against a wall; measure vertically from the floor to the crown of your head.',
    rangeText: '120 – 230 cm (47.2 – 90.6 in)',
  },
  inseam_cm: {
    title: 'Cycling Inseam (Book Method)',
    instruction:
      'Stand barefoot with feet 15 cm apart, pull a hardcover book firmly up into your crotch level against a wall, and measure floor to top edge of the book.',
    rangeText: '55 – 115 cm (21.7 – 45.3 in)',
  },
  weight_kg: {
    title: 'Body Weight',
    instruction:
      'Weigh yourself in light cycling kit or underwear; used to contextualize saddle pressure and power-to-weight metrics.',
    rangeText: '30 – 200 kg (66 – 441 lbs)',
  },
  torso_length_cm: {
    title: 'Seated Torso Length',
    instruction:
      'Sit upright on a flat stool against a wall and measure vertically from the seat surface to your sternal notch (top center of breastbone).',
    rangeText: '35 – 90 cm (13.8 – 35.4 in)',
  },
  arm_length_cm: {
    title: 'Extended Arm Length',
    instruction:
      'Hold one arm straight out gripping a pen vertically; measure from the bony tip of your shoulder (acromion) to the center of the pen.',
    rangeText: '40 – 95 cm (15.7 – 37.4 in)',
  },
  femur_length_cm: {
    title: 'Seated Femur Length',
    instruction:
      'Sit on a chair with knees bent 90° and back flat against a wall; measure horizontally from the wall to the front of your kneecap.',
    rangeText: '25 – 65 cm (9.8 – 25.6 in)',
  },
  shoe_size_eu: {
    title: 'Cycling Shoe Size (EU)',
    instruction:
      'Enter your standard European cycling shoe size (e.g., 43) to help contextualize cleat setback and ankle angle range.',
    rangeText: 'EU 33 – 52',
  },
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const round1 = (num) => Math.round(num * 10) / 10;

/**
 * Converts a user-entered numeric string into normalized metric (cm or kg).
 */
function parseToMetric(rawValue, kind, unitSystem) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return null;
  const num = Number(rawValue);
  if (Number.isNaN(num)) return null;
  if (unitSystem === 'metric') return round1(num);
  if (kind === 'length') return round1(num * 2.54);
  if (kind === 'weight') return round1(num * 0.45359237);
  return round1(num);
}

/**
 * Converts a numeric string between metric and imperial when toggling units.
 */
function convertInputBetweenUnits(rawValue, kind, fromSystem, toSystem) {
  if (rawValue === '' || fromSystem === toSystem) return rawValue;
  const num = Number(rawValue);
  if (Number.isNaN(num)) return rawValue;
  if (fromSystem === 'metric' && toSystem === 'imperial') {
    return kind === 'length'
      ? String(round1(num / 2.54))
      : String(round1(num / 0.45359237));
  }
  if (fromSystem === 'imperial' && toSystem === 'metric') {
    return kind === 'length'
      ? String(round1(num * 2.54))
      : String(round1(num * 0.45359237));
  }
  return rawValue;
}

/**
 * Generates next sequential rider_id (starts at RDR-0002 to follow RDR-0001 sample).
 */
function generateNextRiderId(savedRiders) {
  let maxNum = 1; // RDR-0001 is pre-populated in cycling-posture-coach-db
  savedRiders.forEach((r) => {
    const match = String(r.rider_id || '').match(/RDR-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  return `RDR-${String(maxNum + 1).padStart(4, '0')}`;
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(records) {
  const header = RIDERS_COLUMNS.join(',');
  const rows = records.map((rec) =>
    RIDERS_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  return [header, ...rows].join('\n');
}

function buildTsvRow(record) {
  return RIDERS_COLUMNS.map((col) => {
    const val = record[col];
    return val === null || val === undefined
      ? ''
      : String(val).replace(/\t|\r|\n/g, ' ');
  }).join('\t');
}

function downloadTextFile(content, filename, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// INTERACTIVE SVG ANATOMICAL MEASUREMENT GUIDE
// ============================================================================

function MeasurementDiagram({ activeField }) {
  const guide = MEASUREMENT_GUIDES[activeField] || MEASUREMENT_GUIDES.inseam_cm;

  const renderSvg = () => {
    switch (activeField) {
      case 'height_cm':
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Standing height diagram">
            {/* Wall & Floor */}
            <line x1="62" y1="20" x2="62" y2="198" stroke="#CBD5E1" strokeWidth="3" />
            <line x1="30" y1="198" x2="190" y2="198" stroke="#94A3B8" strokeWidth="2.5" />
            {/* Rider Silhouette */}
            <circle cx="88" cy="48" r="14" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <path
              d="M88 62 L88 124 M88 76 L72 110 M88 76 L104 110 M88 124 L78 196 M88 124 L98 196"
              stroke="#334155"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Top Level Marker */}
            <line x1="62" y1="34" x2="148" y2="34" stroke="#0F766E" strokeWidth="2" strokeDasharray="4 3" />
            {/* Highlighted Dimension Line */}
            <line x1="142" y1="36" x2="142" y2="196" stroke="#0F766E" strokeWidth="2.5" />
            <polygon points="142,34 137,43 147,43" fill="#0F766E" />
            <polygon points="142,198 137,189 147,189" fill="#0F766E" />
            <rect x="148" y="102" width="58" height="24" rx="6" fill="#0F766E" />
            <text x="177" y="118" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              Height
            </text>
          </svg>
        );

      case 'inseam_cm':
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Inseam book method diagram">
            {/* Wall & Floor */}
            <line x1="55" y1="20" x2="55" y2="198" stroke="#CBD5E1" strokeWidth="3" />
            <line x1="25" y1="198" x2="195" y2="198" stroke="#94A3B8" strokeWidth="2.5" />
            {/* Rider Legs Standing */}
            <circle cx="95" cy="46" r="13" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <path
              d="M95 59 L95 112 M95 72 L78 102 M95 72 L112 102 M95 112 L82 196 M95 112 L108 196"
              stroke="#334155"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Hardcover Book against wall */}
            <rect x="56" y="110" width="46" height="14" rx="2" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2" />
            <text x="79" y="120" textAnchor="middle" fill="#0F766E" fontSize="8.5" fontWeight="700">
              BOOK
            </text>
            {/* Dashed top-of-book guide */}
            <line x1="102" y1="110" x2="152" y2="110" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="4 3" />
            {/* Dimension Line */}
            <line x1="146" y1="112" x2="146" y2="196" stroke="#0F766E" strokeWidth="2.5" />
            <polygon points="146,110 141,119 151,119" fill="#0F766E" />
            <polygon points="146,198 141,189 151,189" fill="#0F766E" />
            <rect x="152" y="142" width="56" height="24" rx="6" fill="#0F766E" />
            <text x="180" y="158" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              Inseam
            </text>
          </svg>
        );

      case 'torso_length_cm':
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Seated torso length diagram">
            {/* Wall & Stool */}
            <line x1="58" y1="22" x2="58" y2="198" stroke="#CBD5E1" strokeWidth="3" />
            <rect x="58" y="144" width="66" height="8" rx="2" fill="#94A3B8" />
            <line x1="70" y1="152" x2="70" y2="198" stroke="#94A3B8" strokeWidth="3" />
            <line x1="112" y1="152" x2="112" y2="198" stroke="#94A3B8" strokeWidth="3" />
            {/* Seated Rider */}
            <circle cx="80" cy="54" r="13" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <path
              d="M80 67 L80 140 L128 140 L128 194"
              stroke="#334155"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Sternal Notch Dot */}
            <circle cx="82" cy="76" r="4" fill="#0F766E" />
            <line x1="82" y1="76" x2="152" y2="76" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="4 3" />
            <line x1="124" y1="144" x2="152" y2="144" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="4 3" />
            {/* Dimension Line */}
            <line x1="146" y1="78" x2="146" y2="142" stroke="#0F766E" strokeWidth="2.5" />
            <polygon points="146,76 141,85 151,85" fill="#0F766E" />
            <polygon points="146,144 141,135 151,135" fill="#0F766E" />
            <rect x="152" y="98" width="54" height="24" rx="6" fill="#0F766E" />
            <text x="179" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              Torso
            </text>
          </svg>
        );

      case 'arm_length_cm':
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Extended arm length diagram">
            {/* Rider Upper Body */}
            <circle cx="62" cy="64" r="14" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <path
              d="M62 78 L62 178 M62 94 L166 94"
              stroke="#334155"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Acromion (Shoulder tip) */}
            <circle cx="64" cy="94" r="4.5" fill="#0F766E" />
            {/* Vertical Pen in Hand */}
            <line x1="168" y1="74" x2="168" y2="114" stroke="#0F766E" strokeWidth="3.5" strokeLinecap="round" />
            {/* Dimension Line */}
            <line x1="64" y1="132" x2="168" y2="132" stroke="#0F766E" strokeWidth="2.5" />
            <line x1="64" y1="98" x2="64" y2="138" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="168" y1="114" x2="168" y2="138" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="3 3" />
            <polygon points="64,132 73,127 73,137" fill="#0F766E" />
            <polygon points="168,132 159,127 159,137" fill="#0F766E" />
            <rect x="88" y="144" width="56" height="24" rx="6" fill="#0F766E" />
            <text x="116" y="160" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              Arm
            </text>
          </svg>
        );

      case 'femur_length_cm':
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Seated femur length diagram">
            {/* Wall & Chair */}
            <line x1="56" y1="24" x2="56" y2="196" stroke="#CBD5E1" strokeWidth="3" />
            <rect x="56" y="140" width="68" height="8" rx="2" fill="#94A3B8" />
            <line x1="68" y1="148" x2="68" y2="196" stroke="#94A3B8" strokeWidth="3" />
            <line x1="112" y1="148" x2="112" y2="196" stroke="#94A3B8" strokeWidth="3" />
            {/* Seated Rider */}
            <circle cx="74" cy="54" r="13" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <path
              d="M74 67 L74 134 L144 134 L144 192"
              stroke="#334155"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Kneecap Dot */}
            <circle cx="146" cy="134" r="4.5" fill="#0F766E" />
            <line x1="146" y1="90" x2="146" y2="130" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="3 3" />
            {/* Horizontal Dimension Line */}
            <line x1="58" y1="96" x2="144" y2="96" stroke="#0F766E" strokeWidth="2.5" />
            <polygon points="56,96 65,91 65,101" fill="#0F766E" />
            <polygon points="146,96 137,91 137,101" fill="#0F766E" />
            <rect x="74" y="64" width="56" height="24" rx="6" fill="#0F766E" />
            <text x="102" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              Femur
            </text>
          </svg>
        );

      default:
        return (
          <svg viewBox="0 0 220 220" className="w-full h-48" aria-label="Biomechanics reference diagram">
            <circle cx="110" cy="110" r="66" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="2" />
            <path
              d="M72 138 A24 24 0 1 0 118 138 A24 24 0 1 0 72 138 M136 138 A24 24 0 1 0 182 138 A24 24 0 1 0 136 138"
              fill="none"
              stroke="#0F766E"
              strokeWidth="2.5"
              transform="translate(-17, -10) scale(0.95)"
            />
            <path
              d="M78 122 L106 86 L138 86 L112 122 Z M106 86 L98 72 M138 86 L146 122"
              fill="none"
              stroke="#334155"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="110" y="188" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="600">
              {guide.title}
            </text>
          </svg>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm sticky top-24">
      <div className="flex items-center justify-between mb-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
          <Ruler className="w-3.5 h-3.5" />
          Measurement Guide
        </span>
        <span className="text-xs text-slate-400 font-mono">{activeField}</span>
      </div>

      <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-2 mb-4 flex items-center justify-center">
        {renderSvg()}
      </div>

      <h4 className="text-sm font-semibold text-slate-900 mb-1.5">{guide.title}</h4>
      <p className="text-xs text-slate-600 leading-relaxed mb-3">{guide.instruction}</p>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
        <span className="text-slate-400">Valid Range</span>
        <span className="font-medium text-slate-700">{guide.rangeText}</span>
      </div>
    </div>
  );
}

// ============================================================================
// GOOGLE SHEETS SYNC SETTINGS MODAL
// ============================================================================

function SyncModal({ isOpen, onClose, syncConfig, onSaveConfig }) {
  const [url, setUrl] = useState(syncConfig.url || '');
  const [enabled, setEnabled] = useState(syncConfig.enabled || false);
  const [testState, setTestState] = useState({ status: 'idle', message: '' });

  useEffect(() => {
    if (isOpen) {
      setUrl(syncConfig.url || '');
      setEnabled(syncConfig.enabled || false);
      setTestState({ status: 'idle', message: '' });
    }
  }, [isOpen, syncConfig]);

  if (!isOpen) return null;

  const handleTest = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setTestState({
        status: 'error',
        message: 'Please paste a Google Apps Script Web App URL first.',
      });
      return;
    }
    setTestState({ status: 'testing', message: 'Sending ping to endpoint...' });
    try {
      const response = await fetch(trimmed, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'ping' }),
      });
      if (response.ok) {
        setTestState({
          status: 'success',
          message: 'Endpoint reachable! Ready for Live Sync.',
        });
      } else {
        setTestState({
          status: 'error',
          message: `Endpoint returned HTTP ${response.status}. Check Web App deployment permissions.`,
        });
      }
    } catch {
      setTestState({
        status: 'error',
        message:
          'Could not reach endpoint (CORS or network error). Ensure Web App access is set to "Anyone".',
      });
    }
  };

  const handleSave = () => {
    const trimmed = url.trim();
    onSaveConfig({
      url: trimmed,
      enabled: Boolean(trimmed) && enabled,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Google Sheets Sync</h3>
              <p className="text-xs text-slate-500">Connect to cycling-posture-coach-db</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-900">Live Sync Mode</p>
              <p className="text-xs text-slate-500">
                POSTs <code className="text-teal-700">{'{ action: "createRider", data }'}</code> on submit
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                enabled ? 'bg-teal-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* URL Input */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Google Apps Script Web App URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Uses <code className="font-mono text-slate-700">text/plain</code> POST body so Apps Script{' '}
              <code className="font-mono text-slate-700">doPost(e)</code> works without CORS preflight.
            </p>
          </div>

          {/* Test Result */}
          {testState.status !== 'idle' && (
            <div
              className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                testState.status === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : testState.status === 'error'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              {testState.status === 'testing' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{testState.message}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testState.status === 'testing'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Test Connection
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 transition-colors"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SAVED RIDERS SLIDE-OVER DRAWER
// ============================================================================

function SavedRidersDrawer({ isOpen, onClose, riders, onDeleteRider, onExportCsv }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Saved Riders</h3>
              <p className="text-xs text-slate-500">
                {riders.length} local {riders.length === 1 ? 'record' : 'records'} in browser storage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {riders.length === 0 ? (
            <div className="text-center py-14 px-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <User className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-700">No riders submitted yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Complete the 3-step intake wizard to save a rider profile here.
              </p>
            </div>
          ) : (
            riders.map((rider) => (
              <div
                key={rider.rider_id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-teal-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                        {rider.rider_id}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {rider.rider_name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {rider.primary_goal} · {rider.experience_level} · {rider.height_cm} cm /{' '}
                      {rider.inseam_cm} cm inseam
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRider(rider.rider_id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete local entry"
                    aria-label={`Delete ${rider.rider_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t border-slate-100 bg-slate-50/80">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={riders.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Export All as CSV (19 Riders Columns)
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

const INITIAL_FORM_STATE = {
  // Step 1
  rider_name: '',
  age_years: '',
  sex: '',
  experience_level: '',
  primary_goal: '',
  weekly_hours: '',
  // Step 2 (stored as raw input strings in active unit system)
  height: '',
  inseam: '',
  weight: '',
  torso_length: '',
  arm_length: '',
  femur_length: '',
  shoe_size_eu: '',
  // Step 3
  hamstring_flexibility: '',
  hip_mobility: '',
  core_stability: null,
  discomfort_areas: ['None'],
  injury_history_notes: '',
};

export default function App() {
  const [step, setStep] = useState(1); // 1, 2, 3, 4 (Confirmation)
  const [form, setForm] = useState(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState({});
  const [unitSystem, setUnitSystem] = useState('metric'); // 'metric' | 'imperial'
  const [showOptionalMeasurements, setShowOptionalMeasurements] = useState(false);
  const [activeGuideField, setActiveGuideField] = useState('inseam_cm');

  // Persistence & Modals
  const [savedRiders, setSavedRiders] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RIDERS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [syncConfig, setSyncConfig] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SYNC_CONFIG);
      return raw ? JSON.parse(raw) : { url: '', enabled: false };
    } catch {
      return { url: '', enabled: false };
    }
  });

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Submission & Confirmation state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [syncStatusBanner, setSyncStatusBanner] = useState(null);
  const [previewMode, setPreviewMode] = useState('tsv'); // 'tsv' | 'json'
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RIDERS, JSON.stringify(savedRiders));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedRiders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SYNC_CONFIG, JSON.stringify(syncConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [syncConfig]);

  // Derived normalized metric values for live preview & validation
  const metricValues = useMemo(
    () => ({
      height_cm: parseToMetric(form.height, 'length', unitSystem),
      inseam_cm: parseToMetric(form.inseam, 'length', unitSystem),
      weight_kg: parseToMetric(form.weight, 'weight', unitSystem),
      torso_length_cm: parseToMetric(form.torso_length, 'length', unitSystem),
      arm_length_cm: parseToMetric(form.arm_length, 'length', unitSystem),
      femur_length_cm: parseToMetric(form.femur_length, 'length', unitSystem),
    }),
    [form, unitSystem]
  );

  // LeMond 0.883x saddle height estimate
  const leMondSaddleHeight = useMemo(() => {
    const inseam = metricValues.inseam_cm;
    if (inseam !== null && inseam >= 55 && inseam <= 115) {
      return round1(inseam * 0.883);
    }
    return null;
  }, [metricValues.inseam_cm]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleUnitToggle = (nextSystem) => {
    if (nextSystem === unitSystem) return;
    setForm((prev) => ({
      ...prev,
      height: convertInputBetweenUnits(prev.height, 'length', unitSystem, nextSystem),
      inseam: convertInputBetweenUnits(prev.inseam, 'length', unitSystem, nextSystem),
      weight: convertInputBetweenUnits(prev.weight, 'weight', unitSystem, nextSystem),
      torso_length: convertInputBetweenUnits(prev.torso_length, 'length', unitSystem, nextSystem),
      arm_length: convertInputBetweenUnits(prev.arm_length, 'length', unitSystem, nextSystem),
      femur_length: convertInputBetweenUnits(prev.femur_length, 'length', unitSystem, nextSystem),
    }));
    setUnitSystem(nextSystem);
  };

  const toggleDiscomfortArea = (area) => {
    setForm((prev) => {
      let current = [...prev.discomfort_areas];
      if (area === 'None') {
        current = ['None'];
      } else {
        current = current.filter((item) => item !== 'None');
        if (current.includes(area)) {
          current = current.filter((item) => item !== area);
        } else {
          current.push(area);
        }
      }
      return { ...prev, discomfort_areas: current };
    });
    if (errors.discomfort_areas) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.discomfort_areas;
        return next;
      });
    }
  };

  // ============================================================================
  // STEP VALIDATION
  // ============================================================================

  const validateStep = (targetStep) => {
    const nextErrors = {};

    if (targetStep === 1) {
      if (!form.rider_name.trim() || form.rider_name.trim().length < 2) {
        nextErrors.rider_name = 'Please enter a name (at least 2 characters).';
      }
      const age = Number(form.age_years);
      if (
        form.age_years === '' ||
        !Number.isInteger(age) ||
        age < 10 ||
        age > 100
      ) {
        nextErrors.age_years = 'Enter a whole number between 10 and 100.';
      }
      if (!form.experience_level) {
        nextErrors.experience_level = 'Select your cycling experience level.';
      }
      if (!form.primary_goal) {
        nextErrors.primary_goal = 'Select your primary fit goal.';
      }
      if (form.weekly_hours !== '') {
        const hrs = Number(form.weekly_hours);
        if (Number.isNaN(hrs) || hrs < 0 || hrs > 40) {
          nextErrors.weekly_hours = 'Weekly hours must be between 0 and 40.';
        }
      }
    }

    if (targetStep === 2) {
      const h = metricValues.height_cm;
      if (h === null || h < 120 || h > 230) {
        nextErrors.height = 'Height must be between 120 and 230 cm (47.2–90.6 in).';
      }
      const ins = metricValues.inseam_cm;
      if (ins === null || ins < 55 || ins > 115) {
        nextErrors.inseam = 'Inseam must be between 55 and 115 cm (21.7–45.3 in).';
      }
      if (form.weight !== '') {
        const w = metricValues.weight_kg;
        if (w === null || w < 30 || w > 200) {
          nextErrors.weight = 'Weight must be between 30 and 200 kg (66–441 lbs).';
        }
      }
      if (form.torso_length !== '') {
        const t = metricValues.torso_length_cm;
        if (t === null || t < 35 || t > 90) {
          nextErrors.torso_length = 'Torso length must be between 35 and 90 cm.';
        }
      }
      if (form.arm_length !== '') {
        const a = metricValues.arm_length_cm;
        if (a === null || a < 40 || a > 95) {
          nextErrors.arm_length = 'Arm length must be between 40 and 95 cm.';
        }
      }
      if (form.femur_length !== '') {
        const f = metricValues.femur_length_cm;
        if (f === null || f < 25 || f > 65) {
          nextErrors.femur_length = 'Femur length must be between 25 and 65 cm.';
        }
      }
      if (form.shoe_size_eu !== '') {
        const s = Number(form.shoe_size_eu);
        if (Number.isNaN(s) || s < 33 || s > 52) {
          nextErrors.shoe_size_eu = 'EU shoe size must be between 33 and 52.';
        }
      }
    }

    if (targetStep === 3) {
      if (!form.hamstring_flexibility) {
        nextErrors.hamstring_flexibility = 'Please complete the hamstring flexibility self-check.';
      }
      if (!form.discomfort_areas || form.discomfort_areas.length === 0) {
        nextErrors.discomfort_areas = 'Select at least one option (or choose "None").';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ============================================================================
  // SUBMIT & GOOGLE SHEETS SYNC
  // ============================================================================

  const handleSubmit = async () => {
    if (!validateStep(3)) return;

    setIsSubmitting(true);
    setSyncStatusBanner(null);

    const localGeneratedId = generateNextRiderId(savedRiders);

    let riderRecord = {
      rider_id: localGeneratedId,
      rider_name: form.rider_name.trim(),
      age_years: parseInt(form.age_years, 10),
      sex: form.sex || '',
      experience_level: form.experience_level,
      primary_goal: form.primary_goal,
      weekly_hours: form.weekly_hours !== '' ? round1(Number(form.weekly_hours)) : '',
      height_cm: metricValues.height_cm,
      weight_kg: metricValues.weight_kg !== null ? metricValues.weight_kg : '',
      inseam_cm: metricValues.inseam_cm,
      torso_length_cm:
        metricValues.torso_length_cm !== null ? metricValues.torso_length_cm : '',
      arm_length_cm: metricValues.arm_length_cm !== null ? metricValues.arm_length_cm : '',
      femur_length_cm:
        metricValues.femur_length_cm !== null ? metricValues.femur_length_cm : '',
      shoe_size_eu: form.shoe_size_eu !== '' ? round1(Number(form.shoe_size_eu)) : '',
      hamstring_flexibility: form.hamstring_flexibility,
      hip_mobility: form.hip_mobility || '',
      core_stability: form.core_stability !== null ? form.core_stability : '',
      discomfort_areas: form.discomfort_areas.join(', '),
      injury_history_notes: form.injury_history_notes.trim(),
    };

    if (syncConfig.enabled && syncConfig.url) {
      try {
        const res = await fetch(syncConfig.url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'createRider', data: riderRecord }),
        });

        if (res.ok) {
          try {
            const json = await res.json();
            if (json && json.rider_id) {
              riderRecord = { ...riderRecord, rider_id: json.rider_id };
            }
          } catch {
            // Endpoint returned non-JSON text; keep localGeneratedId
          }
          setSyncStatusBanner({
            type: 'success',
            text: 'Synced live to Google Sheets (cycling-posture-coach-db → Riders).',
          });
        } else {
          setSyncStatusBanner({
            type: 'warning',
            text: `Saved locally. Google Sheets endpoint returned HTTP ${res.status}; you can copy or export the row below.`,
          });
        }
      } catch {
        setSyncStatusBanner({
          type: 'warning',
          text: 'Offline or endpoint unreachable. Saved locally so no data was lost — copy or export CSV below.',
        });
      }
    } else {
      setSyncStatusBanner({
        type: 'demo',
        text: 'Demo Mode: Saved locally in browser storage. Connect a Google Apps Script URL in "Google Sheets Sync" for live writes.',
      });
    }

    setSavedRiders((prev) => [riderRecord, ...prev]);
    setSubmittedRecord(riderRecord);
    setIsSubmitting(false);
    setStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    setForm(INITIAL_FORM_STATE);
    setErrors({});
    setSubmittedRecord(null);
    setSyncStatusBanner(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDeleteSavedRider = (riderId) => {
    setSavedRiders((prev) => prev.filter((r) => r.rider_id !== riderId));
  };

  const isLiveConnected = Boolean(syncConfig.enabled && syncConfig.url);

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-xs shrink-0">
              <Bike className="w-5 h-5" />
            </div>
            <div className="truncate">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate">
                cycling-posture-coach
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Rider Intake &amp; Anthropometrics · <span className="font-mono">Riders</span> Tab
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSyncModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              {isLiveConnected ? (
                <Cloud className="w-4 h-4 text-emerald-600" />
              ) : (
                <CloudOff className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">Google Sheets Sync</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                  isLiveConnected
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {isLiveConnected ? 'Connected' : 'Demo'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <Users className="w-4 h-4 text-teal-700" />
              <span className="hidden sm:inline">Saved Riders</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-teal-700 text-white text-[11px] font-bold">
                {savedRiders.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Horizontal 3-Step Progress Stepper */}
        <nav aria-label="Intake progress" className="mb-8">
          <ol className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              { num: 1, title: 'Profile & Goals', icon: User },
              { num: 2, title: 'Body Measurements', icon: Ruler },
              { num: 3, title: 'Mobility & Comfort', icon: Activity },
            ].map((item) => {
              const Icon = item.icon;
              const isCompleted = step > item.num;
              const isCurrent = step === item.num;
              return (
                <li
                  key={item.num}
                  className={`flex items-center gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-white border-teal-600 shadow-sm ring-1 ring-teal-600/15'
                      : isCompleted
                      ? 'bg-teal-50/70 border-teal-200'
                      : 'bg-white/60 border-slate-200 opacity-75'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                      isCompleted
                        ? 'bg-teal-700 text-white'
                        : isCurrent
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Step {item.num}
                    </p>
                    <p
                      className={`text-xs sm:text-sm font-semibold truncate ${
                        isCurrent || isCompleted ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* ====================================================================
            STEP 1: PROFILE & RIDING GOALS
           ==================================================================== */}
        {step === 1 && (
          <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Profile &amp; Riding Goals</h2>
              <p className="text-sm text-slate-500 mt-1">
                Optimal posture depends on your riding discipline, experience, and comfort vs. aerodynamic goals.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* rider_name */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Full Name or Display Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.rider_name}
                  onChange={(e) => updateField('rider_name', e.target.value)}
                  placeholder="e.g., Alex M."
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${
                    errors.rider_name
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                  }`}
                />
                {errors.rider_name && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{errors.rider_name}</p>
                )}
              </div>

              {/* age_years */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Age (Years) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  step="1"
                  value={form.age_years}
                  onChange={(e) => updateField('age_years', e.target.value)}
                  placeholder="34"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${
                    errors.age_years
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                  }`}
                />
                {errors.age_years && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{errors.age_years}</p>
                )}
              </div>

              {/* sex */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Sex <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </label>
                <select
                  value={form.sex}
                  onChange={(e) => updateField('sex', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 outline-none"
                >
                  <option value="">Select an option...</option>
                  {SEX_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* weekly_hours */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Typical Riding Volume (hrs/week){' '}
                  <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="40"
                  step="0.5"
                  value={form.weekly_hours}
                  onChange={(e) => updateField('weekly_hours', e.target.value)}
                  placeholder="6.5"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${
                    errors.weekly_hours
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                  }`}
                />
                {errors.weekly_hours && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{errors.weekly_hours}</p>
                )}
              </div>
            </div>

            {/* experience_level */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Cycling Experience Level <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {EXPERIENCE_LEVELS.map((lvl) => {
                  const selected = form.experience_level === lvl.value;
                  return (
                    <button
                      key={lvl.value}
                      type="button"
                      onClick={() => updateField('experience_level', lvl.value)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        selected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold text-slate-900">{lvl.value}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                      </div>
                      <p className="text-xs text-slate-600 leading-snug">{lvl.subtitle}</p>
                      <p className="text-[11px] text-teal-700 font-medium mt-1.5">{lvl.hint}</p>
                    </button>
                  );
                })}
              </div>
              {errors.experience_level && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  {errors.experience_level}
                </p>
              )}
            </div>

            {/* primary_goal */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Primary Fit Goal <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PRIMARY_GOALS.map((goal) => {
                  const selected = form.primary_goal === goal.value;
                  return (
                    <button
                      key={goal.value}
                      type="button"
                      onClick={() => updateField('primary_goal', goal.value)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        selected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold text-slate-900">{goal.value}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                      </div>
                      <p className="text-xs text-slate-500">{goal.postureHint}</p>
                    </button>
                  );
                })}
              </div>
              {errors.primary_goal && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">{errors.primary_goal}</p>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 shadow-xs transition-colors"
              >
                Continue to Body Measurements
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* ====================================================================
            STEP 2: BODY MEASUREMENTS (ANTHROPOMETRICS)
           ==================================================================== */}
        {step === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Body Measurements</h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Stored in normalized metric (<span className="font-mono">cm</span> /{' '}
                    <span className="font-mono">kg</span>) for video calibration.
                  </p>
                </div>

                {/* Metric vs Imperial Toggle */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('metric')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      unitSystem === 'metric'
                        ? 'bg-white text-teal-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Metric (cm / kg)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('imperial')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      unitSystem === 'imperial'
                        ? 'bg-white text-teal-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Imperial (in / lbs)
                  </button>
                </div>
              </div>

              {/* Required Baseline Measurements */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Required Baseline Inputs
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* height_cm */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Height ({unitSystem === 'metric' ? 'cm' : 'in'}){' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={form.height}
                      onFocus={() => setActiveGuideField('height_cm')}
                      onChange={(e) => updateField('height', e.target.value)}
                      placeholder={unitSystem === 'metric' ? '178.0' : '70.1'}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${
                        errors.height
                          ? 'border-rose-400 bg-rose-50/30'
                          : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                      }`}
                    />
                    {unitSystem === 'imperial' && metricValues.height_cm !== null && (
                      <p className="mt-1 text-xs text-teal-700 font-medium">
                        Stored as: <span className="font-mono">{metricValues.height_cm} cm</span>
                      </p>
                    )}
                    {errors.height && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{errors.height}</p>
                    )}
                  </div>

                  {/* inseam_cm */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Inseam ({unitSystem === 'metric' ? 'cm' : 'in'}){' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={form.inseam}
                      onFocus={() => setActiveGuideField('inseam_cm')}
                      onChange={(e) => updateField('inseam', e.target.value)}
                      placeholder={unitSystem === 'metric' ? '83.5' : '32.9'}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${
                        errors.inseam
                          ? 'border-rose-400 bg-rose-50/30'
                          : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                      }`}
                    />
                    {unitSystem === 'imperial' && metricValues.inseam_cm !== null && (
                      <p className="mt-1 text-xs text-teal-700 font-medium">
                        Stored as: <span className="font-mono">{metricValues.inseam_cm} cm</span>
                      </p>
                    )}
                    {errors.inseam && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{errors.inseam}</p>
                    )}
                  </div>
                </div>

                {/* Live LeMond 0.883x Saddle Height Chip */}
                {leMondSaddleHeight !== null && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900">
                    <Sparkles className="w-4 h-4 text-teal-700 shrink-0" />
                    <div className="text-xs">
                      <span className="font-semibold">
                        Estimated Starting Saddle Height (LeMond 0.883×):
                      </span>{' '}
                      <span className="font-mono font-bold text-teal-800 bg-white px-2 py-0.5 rounded-md border border-teal-200 ml-1">
                        {leMondSaddleHeight} cm
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Optional Detailed Measurements */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowOptionalMeasurements((prev) => !prev)}
                  className="w-full flex items-center justify-between px-4 py-3.5 bg-slate-50 hover:bg-slate-100/80 transition-colors text-left"
                >
                  <div>
                    <span className="text-sm font-semibold text-slate-800">
                      Detailed Measurements (Optional)
                    </span>
                    <p className="text-xs text-slate-500">
                      Weight, torso, arm, femur &amp; EU shoe size for finer reach &amp; KOPS analysis
                    </p>
                  </div>
                  {showOptionalMeasurements ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>

                {showOptionalMeasurements && (
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border-t border-slate-200">
                    {/* weight_kg */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Weight ({unitSystem === 'metric' ? 'kg' : 'lbs'})
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={form.weight}
                        onFocus={() => setActiveGuideField('weight_kg')}
                        onChange={(e) => updateField('weight', e.target.value)}
                        placeholder={unitSystem === 'metric' ? '74.5' : '164.2'}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 outline-none"
                      />
                      {unitSystem === 'imperial' && metricValues.weight_kg !== null && (
                        <p className="mt-1 text-[11px] text-teal-700 font-mono">
                          = {metricValues.weight_kg} kg
                        </p>
                      )}
                      {errors.weight && (
                        <p className="mt-1 text-xs text-rose-600">{errors.weight}</p>
                      )}
                    </div>

                    {/* torso_length_cm */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Torso Length ({unitSystem === 'metric' ? 'cm' : 'in'})
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={form.torso_length}
                        onFocus={() => setActiveGuideField('torso_length_cm')}
                        onChange={(e) => updateField('torso_length', e.target.value)}
                        placeholder={unitSystem === 'metric' ? '61.0' : '24.0'}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 outline-none"
                      />
                      {unitSystem === 'imperial' && metricValues.torso_length_cm !== null && (
                        <p className="mt-1 text-[11px] text-teal-700 font-mono">
                          = {metricValues.torso_length_cm} cm
                        </p>
                      )}
                      {errors.torso_length && (
                        <p className="mt-1 text-xs text-rose-600">{errors.torso_length}</p>
                      )}
                    </div>

                    {/* arm_length_cm */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Arm Length ({unitSystem === 'metric' ? 'cm' : 'in'})
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={form.arm_length}
                        onFocus={() => setActiveGuideField('arm_length_cm')}
                        onChange={(e) => updateField('arm_length', e.target.value)}
                        placeholder={unitSystem === 'metric' ? '64.0' : '25.2'}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 outline-none"
                      />
                      {unitSystem === 'imperial' && metricValues.arm_length_cm !== null && (
                        <p className="mt-1 text-[11px] text-teal-700 font-mono">
                          = {metricValues.arm_length_cm} cm
                        </p>
                      )}
                      {errors.arm_length && (
                        <p className="mt-1 text-xs text-rose-600">{errors.arm_length}</p>
                      )}
                    </div>

                    {/* femur_length_cm */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Femur Length ({unitSystem === 'metric' ? 'cm' : 'in'})
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={form.femur_length}
                        onFocus={() => setActiveGuideField('femur_length_cm')}
                        onChange={(e) => updateField('femur_length', e.target.value)}
                        placeholder={unitSystem === 'metric' ? '43.0' : '16.9'}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 outline-none"
                      />
                      {unitSystem === 'imperial' && metricValues.femur_length_cm !== null && (
                        <p className="mt-1 text-[11px] text-teal-700 font-mono">
                          = {metricValues.femur_length_cm} cm
                        </p>
                      )}
                      {errors.femur_length && (
                        <p className="mt-1 text-xs text-rose-600">{errors.femur_length}</p>
                      )}
                    </div>

                    {/* shoe_size_eu */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Cycling Shoe Size (EU)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="33"
                        max="52"
                        value={form.shoe_size_eu}
                        onFocus={() => setActiveGuideField('shoe_size_eu')}
                        onChange={(e) => updateField('shoe_size_eu', e.target.value)}
                        placeholder="43"
                        className="w-full sm:w-1/2 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 outline-none"
                      />
                      {errors.shoe_size_eu && (
                        <p className="mt-1 text-xs text-rose-600">{errors.shoe_size_eu}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 shadow-xs transition-colors"
                >
                  Continue to Mobility
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>

            {/* Side-by-Side Interactive SVG Measurement Guide */}
            <aside className="lg:col-span-5">
              <MeasurementDiagram activeField={activeGuideField} />
            </aside>
          </div>
        )}

        {/* ====================================================================
            STEP 3: MOBILITY & COMFORT SELF-CHECK
           ==================================================================== */}
        {step === 3 && (
          <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-7">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Mobility &amp; Comfort Self-Check</h2>
              <p className="text-sm text-slate-500 mt-1">
                Quick physical benchmarks ensure your optimal torso and hip angle ranges match your body.
              </p>
            </div>

            {/* hamstring_flexibility */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Hamstring Flexibility (Straight-Leg Toe Touch) <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {HAMSTRING_OPTIONS.map((opt) => {
                  const selected = form.hamstring_flexibility === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField('hamstring_flexibility', opt.value)}
                      className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        selected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-bold text-slate-900">{opt.title}</span>
                          {selected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{opt.desc}</p>
                      </div>
                      <span
                        className={`mt-3 inline-block text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                          opt.badgeType === 'amber'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : opt.badgeType === 'emerald'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.hamstring_flexibility && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  {errors.hamstring_flexibility}
                </p>
              )}
            </div>

            {/* hip_mobility */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Hip Mobility (Supine Knee-to-Chest){' '}
                <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {HIP_OPTIONS.map((opt) => {
                  const selected = form.hip_mobility === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        updateField('hip_mobility', selected ? '' : opt.value)
                      }
                      className={`text-left p-4 rounded-xl border transition-all ${
                        selected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold text-slate-900">{opt.title}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* core_stability */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Core Stability — Forearm Plank Hold (1–5){' '}
                <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {CORE_OPTIONS.map((opt) => {
                  const selected = form.core_stability === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        updateField('core_stability', selected ? null : opt.value)
                      }
                      className={`p-3 rounded-xl border text-center transition-all ${
                        selected
                          ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-lg font-bold">{opt.label}</div>
                      <div
                        className={`text-xs font-semibold ${
                          selected ? 'text-teal-100' : 'text-teal-700'
                        }`}
                      >
                        {opt.plank}
                      </div>
                      <div
                        className={`text-[10px] mt-1 leading-tight ${
                          selected ? 'text-teal-50/90' : 'text-slate-500'
                        }`}
                      >
                        {opt.note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* discomfort_areas */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Current Discomfort Areas <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {DISCOMFORT_OPTIONS.map((area) => {
                  const selected = form.discomfort_areas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleDiscomfortArea(area)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                        selected
                          ? area === 'None'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-teal-400'
                      }`}
                    >
                      {selected && <span className="mr-1.5">✓</span>}
                      {area}
                    </button>
                  );
                })}
              </div>
              {errors.discomfort_areas && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  {errors.discomfort_areas}
                </p>
              )}
            </div>

            {/* injury_history_notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Injury History &amp; Fit Notes{' '}
                <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <textarea
                rows={3}
                value={form.injury_history_notes}
                onChange={(e) => updateField('injury_history_notes', e.target.value)}
                placeholder="Right ACL surgery 2023; 5mm leg length discrepancy"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 shadow-xs transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving Rider Profile...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="w-4 h-4" />
                    Save Rider Profile
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* ====================================================================
            STEP 4: CONFIRMATION & SYNC SCREEN
           ==================================================================== */}
        {step === 4 && submittedRecord && (
          <section className="space-y-6">
            {/* Hero Confirmation Card */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Rider Profile Created</h2>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Ready to link with video analysis sessions in{' '}
                      <span className="font-mono text-slate-700">cycling-posture-coach-db</span>.
                    </p>
                  </div>
                </div>

                {/* Prominent rider_id with Copy */}
                <div className="flex items-center gap-2 bg-teal-50 border border-teal-200 rounded-xl px-4 py-2.5 self-start sm:self-auto">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      Generated Rider ID
                    </p>
                    <p className="text-lg font-mono font-bold text-teal-900">
                      {submittedRecord.rider_id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(submittedRecord.rider_id, 'id')}
                    className="ml-2 p-2 rounded-lg bg-white border border-teal-200 text-teal-700 hover:bg-teal-100 transition-colors"
                    title="Copy Rider ID"
                  >
                    {copiedKey === 'id' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Sync Status Banner */}
              {syncStatusBanner && (
                <div
                  className={`mt-5 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2.5 border ${
                    syncStatusBanner.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : syncStatusBanner.type === 'warning'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {syncStatusBanner.type === 'warning' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 shrink-0" />
                  )}
                  <span>{syncStatusBanner.text}</span>
                </div>
              )}

              {/* Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Rider</p>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {submittedRecord.rider_name}
                  </p>
                  <p className="text-xs text-slate-500">{submittedRecord.age_years} yrs</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Goal &amp; Level</p>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {submittedRecord.primary_goal}
                  </p>
                  <p className="text-xs text-slate-500">{submittedRecord.experience_level}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Height / Inseam</p>
                  <p className="text-sm font-bold text-slate-900 font-mono">
                    {submittedRecord.height_cm} / {submittedRecord.inseam_cm} cm
                  </p>
                  <p className="text-xs text-teal-700 font-medium">
                    LeMond: {round1(submittedRecord.inseam_cm * 0.883)} cm
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Hamstrings</p>
                  <p className="text-sm font-bold text-slate-900">
                    {submittedRecord.hamstring_flexibility}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {submittedRecord.discomfort_areas}
                  </p>
                </div>
              </div>
            </div>

            {/* Database Row Preview */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Database Row Preview (19 Columns)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Exact column order for <span className="font-mono">Riders!A:S</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('tsv')}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                        previewMode === 'tsv'
                          ? 'bg-white text-teal-800 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Sheets TSV Row
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('json')}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                        previewMode === 'json'
                          ? 'bg-white text-teal-800 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      JSON Payload
                    </button>
                  </div>
                </div>
              </div>

              <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {previewMode === 'tsv'
                  ? buildTsvRow(submittedRecord)
                  : JSON.stringify(submittedRecord, null, 2)}
              </pre>

              <div className="flex flex-wrap items-center gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      previewMode === 'tsv'
                        ? buildTsvRow(submittedRecord)
                        : JSON.stringify(submittedRecord, null, 2),
                      'payload'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                >
                  {copiedKey === 'payload' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy {previewMode === 'tsv' ? 'Tab-Separated Row' : 'JSON'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      buildCsv([submittedRecord]),
                      `${submittedRecord.rider_id.toLowerCase()}_rider_record.csv`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
              </div>
            </div>

            {/* Next Step Banner: Proceed to Video Upload (Sessions) */}
            <div className="bg-gradient-to-r from-teal-800 to-teal-700 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    Next Step: Proceed to Video Upload (Sessions)
                  </h3>
                  <p className="text-xs text-teal-100 mt-1 max-w-xl leading-relaxed">
                    Use <span className="font-mono font-bold text-white">{submittedRecord.rider_id}</span>{' '}
                    as the foreign key in the <span className="font-mono">Sessions</span> tab to link
                    your bike setup, hand position, and side-view cycling video for actual-vs-optimal posture analysis.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-bold shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Another Rider
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Modals & Drawers */}
      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        syncConfig={syncConfig}
        onSaveConfig={setSyncConfig}
      />

      <SavedRidersDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        riders={savedRiders}
        onDeleteRider={handleDeleteSavedRider}
        onExportCsv={() =>
          downloadTextFile(buildCsv(savedRiders), 'cycling-posture-coach-riders.csv')
        }
      />
    </div>
  );
}