export const getLanguage = key => {
  const languages = {
    code: 'jsx',
    usage: 'jsx',
    tailwind: 'jsx',
    presets: 'jsx',
    utility: 'jsx',
    installation: 'bash',
    css: 'css'
  };

  return languages[key];
};

export const decodeLabel = label =>
  label
    .split('-')
    .map(word => (word.toLowerCase() === 'crt' ? 'CRT' : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
