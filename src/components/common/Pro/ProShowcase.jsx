import { useState } from 'react';
import { LuArrowUpRight } from 'react-icons/lu';

import { PRO_SECTIONS, PRO_SHOWCASE_ITEMS } from '../../../constants/Pro';
import { proLinkProps } from '../../../utils/pro';
import { useColorModeValue } from '../../setup/color-mode';
import './ProShowcase.css';

const sections = PRO_SECTIONS.filter(section => PRO_SHOWCASE_ITEMS[section.slug]?.length);

const ProShowcase = () => {
  const [active, setActive] = useState(0);
  const light = useColorModeValue(true, false);
  const section = sections[active];

  const move = event => {
    const next = {
      ArrowRight: (active + 1) % sections.length,
      ArrowLeft: (active - 1 + sections.length) % sections.length,
      Home: 0,
      End: sections.length - 1
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    event.currentTarget.children[next].focus();
  };

  if (!section) return null;

  return (
    <div className="prox-showcase">
      <div className="prox-showcase-tabs" role="tablist" aria-label="Preview category" onKeyDown={move}>
        {sections.map(({ slug, label, icon: Icon }, index) => (
          <button
            key={slug}
            type="button"
            role="tab"
            id={`preview-tab-${slug}`}
            aria-controls="pro-previews"
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            className="prox-showcase-tab"
            onClick={() => setActive(index)}
          >
            <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <div
        key={section.slug}
        className="prox-wall"
        role="tabpanel"
        id="pro-previews"
        aria-labelledby={`preview-tab-${section.slug}`}
      >
        {PRO_SHOWCASE_ITEMS[section.slug].map((item, index) => {
          const label = item.href.endsWith(section.proPath) ? `Browse ${section.label}` : item.name;
          return (
            <a
              key={item.slug}
              className="prox-wall-tile"
              aria-label={label}
              style={{ '--delay': `${(index % 3) * 38}ms` }}
              {...proLinkProps(item.href, 'pro-hub-showcase', {
                params: { section: section.slug, item: item.slug },
                extra: { rb_item: item.slug }
              })}
            >
              <img src={light ? item.imageLight || item.image : item.image} alt="" decoding="async" />
              <span aria-hidden="true">
                {label}
                <LuArrowUpRight size={14} />
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default ProShowcase;
