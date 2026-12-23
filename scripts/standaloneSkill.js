import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SKILL_PATH } from '../src/constants/skill.js';

// The skills CLI copies the whole folder. A file saved from the docs must also work offline.
export function standaloneSkill(root, watch) {
  const entry = path.join(root, SKILL_PATH);
  const guides = new Map();
  const core = readFileSync(entry, 'utf8').replace(/\(references\/([a-z0-9-]+)\.md\)/g, (_, slug) => {
    const file = path.join(path.dirname(entry), 'references', slug + '.md');
    watch?.(file);
    const markdown = readFileSync(file, 'utf8').trim();
    guides.set(slug, markdown.replace(/^(#+) /gm, '#$1 '));
    return `(#${slug})`;
  });
  return [core.trimEnd(), ...guides.values()].join('\n\n') + '\n';
}
