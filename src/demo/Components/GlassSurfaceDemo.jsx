import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';

import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import Customize from '../../components/common/Preview/Customize';
import CodeExample from '../../components/code/CodeExample';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';

import useComponentProps from '../../hooks/useComponentProps';
import useReducedMotion from '../../hooks/useReducedMotion';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';

import { glassSurface } from '../../constants/code/Components/glassSurfaceCode';
import logo from '../../assets/logos/react-bits-logo-small.svg';

import Clock from './glass-surface/Clock';
import Controls from './glass-surface/Controls';
import Logo from './glass-surface/Logo';
import Picker from './glass-surface/Picker';
import Player from './glass-surface/Player';
import TabBar from './glass-surface/TabBar';
import './glass-surface/scenes.css';

const LOOK = {
  borderRadius: 40,
  tint: 'auto',
  tintOpacity: 0.7,
  frost: 10,
  refraction: 1,
  depth: 20,
  zoom: 1,
  dispersion: 0,
  shine: 1,
  lightAngle: 315,
  shadow: 0.5,
  saturation: 1,
  brightness: 1,
  elasticity: 1,
  merge: 0,
  followPointer: true
};

const CRYSTAL = {
  ...LOOK,
  tint: '#ffffff',
  tintOpacity: 0.06,
  frost: 3,
  refraction: 1.6,
  dispersion: 0.8,
  shine: 3,
  shadow: 0.7,
  brightness: 1.08
};

const PRESETS = {
  tabs: LOOK,
  controls: { ...LOOK, tintOpacity: 0.2, frost: 5, shadow: 0.4, merge: 6 },
  player: { ...LOOK, borderRadius: 42 },
  picker: { ...LOOK, borderRadius: 44 },
  clock: { ...CRYSTAL, depth: 30 },
  logo: { ...CRYSTAL, depth: 34 }
};

const DEFAULT_PROPS = { preset: 'tabs', ...PRESETS.tabs, showFps: true };

const SCENES = { tabs: TabBar, controls: Controls, player: Player, picker: Picker, clock: Clock, logo: Logo };

const PRESET_OPTIONS = [
  { value: 'tabs', label: 'Tab Bar' },
  { value: 'controls', label: 'Controls' },
  { value: 'player', label: 'Player' },
  { value: 'picker', label: 'Time Picker' },
  { value: 'clock', label: 'Clock' },
  { value: 'logo', label: 'Logo' }
];

const SLIDERS = [
  { name: 'tintOpacity', title: 'Tint Opacity', min: 0, max: 1, step: 0.01 },
  { name: 'frost', title: 'Frost', min: 0, max: 30, step: 0.5, valueUnit: 'px' },
  { name: 'refraction', title: 'Refraction', min: 0, max: 2, step: 0.05 },
  { name: 'depth', title: 'Depth', min: 4, max: 60, step: 1, valueUnit: 'px' },
  { name: 'zoom', title: 'Zoom', min: 0.6, max: 2, step: 0.05 },
  { name: 'dispersion', title: 'Dispersion', min: 0, max: 1, step: 0.05 },
  { name: 'shine', title: 'Shine', min: 0, max: 4, step: 0.05 },
  { name: 'lightAngle', title: 'Light Angle', min: 0, max: 360, step: 1, valueUnit: '°' },
  { name: 'shadow', title: 'Shadow', min: 0, max: 1, step: 0.05 },
  { name: 'saturation', title: 'Saturation', min: 0, max: 2, step: 0.05 },
  { name: 'elasticity', title: 'Elasticity', min: 0, max: 2, step: 0.05 },
  { name: 'brightness', title: 'Brightness', min: 0.4, max: 1.6, step: 0.05, scenes: ['clock'] },
  {
    name: 'borderRadius',
    title: 'Border Radius',
    min: 0,
    max: 80,
    step: 1,
    valueUnit: 'px',
    scenes: ['player', 'picker']
  },
  { name: 'merge', title: 'Merge', min: 0, max: 40, step: 1, valueUnit: 'px', scenes: ['tabs', 'controls'] }
];

const propData = [
  { name: 'children', type: 'ReactNode', default: '-', description: 'Content shown on the glass.' },
  {
    name: 'width',
    type: 'number | string',
    default: '200',
    description: "Width in px, or any CSS value like '100%'."
  },
  {
    name: 'height',
    type: 'number | string',
    default: '80',
    description: "Height in px, or any CSS value like 'auto'."
  },
  { name: 'borderRadius', type: 'number', default: '28', description: 'Corner radius in px. Not used with a shape.' },
  {
    name: 'shape',
    type: 'string',
    default: '-',
    description:
      'URL of an SVG or transparent PNG that gives the glass its outline, fitted inside the width and height. Files from another origin need CORS headers. Not available inside a GlassGroup.'
  },
  {
    name: 'refraction',
    type: 'number',
    default: '1',
    description: 'How strongly the curved edge bends what is behind it. 1 is the natural amount, 0 turns it off.'
  },
  {
    name: 'depth',
    type: 'number',
    default: '20',
    description: 'How wide the curved edge can get, in px. Small pieces get a thinner edge.'
  },
  {
    name: 'zoom',
    type: 'number',
    default: '1',
    description: 'Magnifies what is seen through the glass. Values below 1 show more of it.'
  },
  {
    name: 'dispersion',
    type: 'number',
    default: '0',
    description: 'Splits the bent light into colored fringes, from 0 to 1.'
  },
  {
    name: 'frost',
    type: 'number',
    default: '10',
    description: 'How much a large piece blurs what is behind it, in px. Small pieces stay clearer. 0 is clear.'
  },
  {
    name: 'tint',
    type: 'string',
    default: "'auto'",
    description: "Color mixed into the glass. 'auto' picks light or dark glass to suit what is behind it."
  },
  {
    name: 'tintOpacity',
    type: 'number',
    default: '0.7',
    description:
      'Strength of the tint, from 0 to 1. Around 0.1 looks like clear glass, 0.7 keeps text readable over anything.'
  },
  {
    name: 'saturation',
    type: 'number',
    default: '1',
    description: 'Color strength of what is seen through the glass. 1 is the natural amount.'
  },
  { name: 'brightness', type: 'number', default: '1', description: 'Brightness of what is seen through the glass.' },
  {
    name: 'shine',
    type: 'number',
    default: '1',
    description: 'Brightness of the light along the rim. Above 1 it also lights the curved edge from inside.'
  },
  {
    name: 'lightAngle',
    type: 'number',
    default: '315',
    description: 'Where the light comes from, in degrees clockwise from the top.'
  },
  {
    name: 'shadow',
    type: 'number',
    default: '0.5',
    description: 'Strength of the shadow under the glass, from 0 to 1.'
  },
  {
    name: 'elasticity',
    type: 'number',
    default: '1',
    description:
      'How much the glass stretches when it is pressed, pulled or moved. 1 is the natural amount, 0 turns it off.'
  },
  {
    name: 'interactive',
    type: 'boolean',
    default: 'true',
    description: 'Lets the glass light up and stretch while it is pressed.'
  },
  {
    name: 'followPointer',
    type: 'boolean',
    default: 'true',
    description: 'Turns the light on the rim toward a nearby cursor.'
  },
  {
    name: 'adaptive',
    type: 'boolean',
    default: 'true',
    description: 'Switches the content between dark and light text to suit what is behind the glass.'
  },
  {
    name: 'intro',
    type: 'boolean',
    default: 'true',
    description:
      'Eases the glass and its content in on mount. Turn it off to show the content before the glass is ready.'
  },
  { name: 'introDelay', type: 'number', default: '0', description: 'Seconds to wait before the intro starts.' },
  {
    name: 'backdrop',
    type: 'RefObject<HTMLElement>',
    default: '-',
    description:
      'Limits what the glass bends to one container. Without it, the glass sees the whole page. A WebGL canvas that draws only once needs preserveDrawingBuffer to show through.'
  },
  {
    name: 'cutout',
    type: 'boolean',
    default: 'false',
    description:
      'For glass inside other glass, like the pill in a tab bar. Looks straight through the outer glass to the page behind it.'
  },
  {
    name: 'merge',
    type: 'number',
    default: '16',
    description:
      'For GlassGroup, a wrapper that draws up to 16 glass pieces as one and melts them together as they get close. Sets how far apart they start to join, in px. Inside a group, set refraction, frost, zoom, light and color props on the group, and size, tint and elasticity on each piece.'
  },
  {
    name: 'showFps',
    type: 'boolean',
    default: 'false',
    description:
      "Shows the page's live frame rate next to the glass. Inside a GlassGroup, set it on the group. Useful while you build, best left off on a live site."
  },
  { name: 'className', type: 'string', default: "''", description: 'Extra class names for the glass.' },
  { name: 'style', type: 'CSSProperties', default: '-', description: 'Inline styles for the glass.' }
];

const GlassSurfaceDemo = () => {
  const { props, updateProp, updateProps, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const light = useColorModeValue(true, false);
  const still = useReducedMotion();
  const stageRef = useRef(null);
  const inputRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [upload, setUpload] = useState(null);

  const { preset: picked, showFps, ...glass } = props;
  const preset = SCENES[picked] ? picked : 'tabs';
  const Scene = SCENES[preset];

  useEffect(() => {
    const sizes = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    sizes.observe(stageRef.current);
    return () => sizes.disconnect();
  }, []);

  useEffect(() => {
    if (!upload) return undefined;
    return () => URL.revokeObjectURL(upload.url);
  }, [upload]);

  const onFile = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) setUpload({ url: URL.createObjectURL(file), name: file.name });
  };

  const resetAll = () => {
    resetProps();
    setUpload(null);
  };

  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetAll}
      hasChanges={hasChanges}
      demoOnlyProps={glass.merge > 0 ? ['preset', 'showFps'] : ['preset', 'showFps', 'merge']}
    >
      <TabsLayout>
        <PreviewTab>
          <Box
            ref={stageRef}
            position="relative"
            className="demo-container glass-stage"
            data-light={light || undefined}
            h={500}
            p={0}
            overflow="hidden"
          >
            {width > 0 && (
              <Scene
                key={preset}
                glass={glass}
                width={width}
                light={light}
                stageRef={stageRef}
                still={still}
                showFps={showFps}
                shape={upload?.url || logo}
              />
            )}
          </Box>

          <Customize>
            <PreviewSelect
              title="Preset"
              options={PRESET_OPTIONS}
              value={preset}
              onChange={value => updateProps({ ...PRESETS[value], preset: value })}
            />
            {preset === 'logo' && (
              <div className="scrubber">
                <button
                  type="button"
                  className="scrubber-track scrubber-track--select"
                  onClick={() => inputRef.current?.click()}
                >
                  <span className="scrubber-label">Upload</span>
                  <span className="scrubber-select-right">
                    <span
                      className="scrubber-value"
                      style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {upload ? upload.name : 'SVG or PNG'}
                    </span>
                  </span>
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/svg+xml,image/png,image/webp"
                  hidden
                  onChange={onFile}
                />
              </div>
            )}
            <PreviewColorPickerCustom
              title="Tint"
              color={glass.tint === 'auto' ? (light ? '#ffffff' : '#1a1a1b') : glass.tint}
              onChange={value => updateProp('tint', value)}
            />
            {SLIDERS.filter(({ scenes }) => !scenes || scenes.includes(preset)).map(slider => (
              <PreviewSlider
                key={slider.name}
                {...slider}
                value={glass[slider.name]}
                onChange={value => updateProp(slider.name, value)}
              />
            ))}
            <PreviewSwitch
              title="Follow Pointer"
              isChecked={glass.followPointer}
              onChange={value => updateProp('followPointer', value)}
            />
            <PreviewSwitch title="Show FPS" isChecked={showFps} onChange={value => updateProp('showFps', value)} />
          </Customize>

          <PropTable data={propData} />
        </PreviewTab>

        <CodeTab>
          <CodeExample codeObject={glassSurface} componentName="GlassSurface" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default GlassSurfaceDemo;
