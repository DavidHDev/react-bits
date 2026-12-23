import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowUpRight, LuDownload, LuFileText, LuTerminal } from 'react-icons/lu';
import { PAGE_METADATA } from '../constants/pageMetadata';
import { SKILL_COMMAND, SKILL_PATH, SKILL_PROMPTS } from '../constants/skill';
import useScrollToTop from '../hooks/useScrollToTop';
import skill from '../../skills/react-bits/SKILL.md?standalone';
import { CopyButton } from './CommandList';
import CopyPageButton from './CopyPageButton';
import DocsButtonBar from './DocsButtonBar';

const Skill = () => {
  useScrollToTop();

  return (
    <section className="docs-section">
      <div className="docs-page-header">
        <h1 className="docs-title">Skill</h1>
        <CopyPageButton />
      </div>

      <p className="docs-lead">{PAGE_METADATA['/get-started/skill'].intro}</p>

      <h2 className="docs-section-title">Install the skill</h2>
      <p className="docs-paragraph">
        Run this in your project to install the skill and its guides. For manual setup, save the all-in-one file as{' '}
        <code>react-bits/SKILL.md</code> in your agent&apos;s skills folder.
      </p>
      <div className="docs-cmds docs-skill-install">
        <div className="docs-prompt">
          <LuTerminal aria-hidden="true" />
          <span className="docs-cmd-line">
            <code className="docs-cmd-code">
              {SKILL_COMMAND.split(' ').map((word, index) => (
                <Fragment key={word}>
                  {index > 0 && ' '}
                  <span>{word}</span>
                </Fragment>
              ))}
            </code>
            <CopyButton text={SKILL_COMMAND} label="Copy install command" />
          </span>
        </div>
        <div className="docs-prompt">
          <LuFileText aria-hidden="true" />
          <a className="docs-cmd-head" href={SKILL_PATH} target="_blank" rel="noreferrer">
            SKILL.md <LuArrowUpRight aria-hidden="true" />
          </a>
          <div className="docs-skill-actions">
            <CopyButton text={skill} label="Copy SKILL.md" />
            <a
              className="docs-row-copy"
              href={SKILL_PATH}
              download="SKILL.md"
              aria-label="Download SKILL.md"
              title="Download SKILL.md"
            >
              <LuDownload aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <h2 className="docs-section-title">Try a prompt</h2>
      <p className="docs-paragraph">Give your agent a subject, a detail to bring out and a constraint to respect.</p>
      <ul className="docs-cmds">
        {SKILL_PROMPTS.map((prompt, index) => (
          <li className="docs-prompt" key={prompt}>
            <span className="docs-prompt-text">{prompt}</span>
            <CopyButton text={prompt} label={`Copy prompt ${index + 1}`} />
          </li>
        ))}
      </ul>

      <h2 className="docs-section-title">Do I need MCP?</h2>
      <p className="docs-paragraph">
        No. Your agent can use the registry directly. The optional{' '}
        <Link className="docs-inline-link" to="/get-started/mcp">
          MCP server
        </Link>{' '}
        helps it search, inspect components and prepare install commands.
      </p>

      <DocsButtonBar
        previous={{ label: 'MCP Server', route: '/get-started/mcp' }}
        next={{ label: 'Browse Components', route: '/get-started/index' }}
      />
    </section>
  );
};

export default Skill;
