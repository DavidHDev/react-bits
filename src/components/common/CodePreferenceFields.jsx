import { LANGUAGES, STYLES } from '../../constants/codePreferences';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import { useOptions } from '../context/OptionsContext/useOptions';
import './CodePreferenceFields.css';

const MOTION = [
  ['system', 'System', null, 'Follow your device’s motion setting'],
  ['full', 'Full', null, 'Play animations across React Bits'],
  ['reduced', 'Reduced', null, 'Reduce animations across React Bits']
];

function PreferenceGroup({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label}>
      <span className="code-pref-label">{label}</span>
      <div className="code-pref-options">
        {options.map(([id, name, icon, title]) => (
          <button
            type="button"
            key={id}
            className="code-pref-choice"
            title={title}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
          >
            {icon && <img src={icon} width={16} height={16} alt="" />}
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MotionPreferenceField() {
  const { motionPreference, setMotionPreference } = useMotionPreference();

  return <PreferenceGroup label="Motion" options={MOTION} value={motionPreference} onChange={setMotionPreference} />;
}

export default function CodePreferenceFields() {
  const { languagePreset, setLanguagePreset, stylePreset, setStylePreset } = useOptions();

  return (
    <>
      <PreferenceGroup label="Language" options={LANGUAGES} value={languagePreset} onChange={setLanguagePreset} />
      <PreferenceGroup label="Styling" options={STYLES} value={stylePreset} onChange={setStylePreset} />
    </>
  );
}
