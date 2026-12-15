// Adapt only the live previews. Registry builds, downloaded files and Vite's ?raw
// code samples must keep their native device checks.
export const previewMotion = {
  name: 'react-bits-preview-motion',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('/src/content/') || !id.endsWith('.jsx')) return;

    let output = code;
    if (code.includes('useReducedMotion') || code.includes('MotionConfig')) {
      output = output.replace(/from (['"])motion\/react\1/g, "from '@/utils/previewMotion'");
    }

    // Both matchMedia and GSAP accept these always/never queries. Previews that
    // read their query only on mount are restarted when the effective mode changes.
    if (code.includes('prefers-reduced-motion')) {
      output = output.replace(/(['"])\(prefers-reduced-motion:\s*(reduce|no-preference)\)\1/g, (_, quote, value) =>
        value === 'reduce' ? "(__rbReduced() ? 'all' : 'not all')" : "(__rbReduced() ? 'not all' : 'all')"
      );
      output += "\nimport { prefersReducedMotion as __rbReduced } from '@/utils/motionPreference';";
    }
    if (output !== code) return output;
  }
};

// Apply the same preference to eagerly and lazily loaded CSS, keeping selector
// specificity intact and leaving nested @keyframes untouched.
export const siteMotionStyles = {
  postcssPlugin: 'react-bits-motion-styles',
  Once(root) {
    root.walkAtRules('media', media => {
      const match = media.params.match(/^\(prefers-reduced-motion:\s*(reduce|no-preference)\)$/);
      if (!match) return;
      const mode = match[1] === 'reduce' ? 'reduced' : 'full';
      media.each(rule => {
        if (rule.type === 'rule') {
          rule.selectors = rule.selectors.map(selector => `:where([data-rb-motion="${mode}"]) ${selector}`);
        }
      });
      media.replaceWith(...media.nodes);
    });
  }
};
