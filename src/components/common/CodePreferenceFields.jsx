import { LANGUAGES, STYLES } from '../../constants/codePreferences';
import { useOptions } from '../context/OptionsContext/useOptions';
import './CodePreferenceFields.css';

function PreferenceGroup({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label}>
      <span className="code-pref-label">{label}</span>
      <div className="code-pref-options">
        {options.map(([id, name, icon]) => (
          <button
            type="button"
            key={id}
            className="code-pref-choice"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
          >
            <img src={icon} width={16} height={16} alt="" />
            {name}
          </button>
        ))}
      </div>
    </div>
  );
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
