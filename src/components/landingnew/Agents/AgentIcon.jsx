import claude from '../../../assets/icons/claude.svg';
import cursor from '../../../assets/icons/cursor.svg';

export default function AgentIcon({ name }) {
  if (name === 'Codex') {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 1.5c2.4 0 4.4 1.3 5.3 3.2a5.4 5.4 0 0 1 4.1 8.6 5.3 5.3 0 0 1-5.8 8A5.2 5.2 0 0 1 12 23a5.2 5.2 0 0 1-3.6-1.7 5.3 5.3 0 0 1-5.8-8 5.4 5.4 0 0 1 4.1-8.6A5.8 5.8 0 0 1 12 1.5Z"
        />
        <path
          d="m8 10 2.5 2.3L8 14.6M13 14.6h3.4"
          stroke="var(--bg-body)"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.85"
        />
      </svg>
    );
  }
  return (
    <i
      style={{
        display: 'block',
        height: 20,
        width: 20,
        background: 'currentColor',
        mask: 'url("' + (name === 'Claude Code' ? claude : cursor) + '") center / contain no-repeat'
      }}
      aria-hidden="true"
    />
  );
}
