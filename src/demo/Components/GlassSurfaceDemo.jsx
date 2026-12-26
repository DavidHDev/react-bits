import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';

import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import Customize from '../../components/common/Preview/Customize';
import CodeExample from '../../components/code/CodeExample';
import PropTable from '../../components/common/Preview/PropTable';
import PreviewColorPickerCustom from '../../components/common/Preview/PreviewColorPickerCustom';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';

import useComponentProps from '../../hooks/useComponentProps';
import useReducedMotion from '../../hooks/useReducedMotion';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import { useColorModeValue } from '../../components/setup/color-mode';

import { glassSurface } from '../../constants/code/Components/glassSurfaceCode';

import ActionSheet from './glass-surface/ActionSheet';
import Alert from './glass-surface/Alert';
import Buttons from './glass-surface/Buttons';
import Controls from './glass-surface/Controls';
import DatePicker from './glass-surface/DatePicker';
import Display from './glass-surface/Display';
import EditMenu from './glass-surface/EditMenu';
import Menu from './glass-surface/Menu';
import Picker from './glass-surface/Picker';
import Player from './glass-surface/Player';
import Presets from './glass-surface/Presets';
import Range from './glass-surface/Range';
import SegmentBar from './glass-surface/SegmentBar';
import Select from './glass-surface/Select';
import Sheet from './glass-surface/Sheet';
import TabBar from './glass-surface/TabBar';
import Toggle from './glass-surface/Toggle';
import Toolbar from './glass-surface/Toolbar';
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
  lightAngle: 0,
  shadow: 0.5,
  saturation: 1,
  brightness: 1,
  elasticity: 1,
  merge: 0,
  followPointer: false
};

const PRESETS = {
  tabs: { ...LOOK, merge: 3 },
  buttons: { ...LOOK, borderRadius: 25 },
  toolbar: { ...LOOK, merge: 10 },
  segments: LOOK,
  switch: LOOK,
  slider: LOOK,
  menu: { ...LOOK, merge: 20 },
  controls: { ...LOOK, tint: '#ffffff', tintOpacity: 0.04, frost: 16, saturation: 1.45, brightness: 1.1 },
  display: { ...LOOK, borderRadius: 34 },
  player: { ...LOOK, borderRadius: 24, tintOpacity: 0, frost: 14, depth: 11, shine: 0.6 },
  picker: { ...LOOK, borderRadius: 44 },
  select: { ...LOOK, merge: 20 },
  alert: { ...LOOK, borderRadius: 34 },
  action: { ...LOOK, borderRadius: 34 },
  sheet: { ...LOOK, borderRadius: 38 },
  edit: LOOK,
  date: { ...LOOK, borderRadius: 28 }
};

const DEFAULT_PROPS = { preset: 'tabs', ...PRESETS.tabs, showFps: true };

const SCENES = {
  tabs: TabBar,
  buttons: Buttons,
  toolbar: Toolbar,
  segments: SegmentBar,
  switch: Toggle,
  slider: Range,
  menu: Menu,
  controls: Controls,
  display: Display,
  player: Player,
  picker: Picker,
  select: Select,
  alert: Alert,
  action: ActionSheet,
  sheet: Sheet,
  edit: EditMenu,
  date: DatePicker
};

const PRESET_OPTIONS = [
  { value: 'tabs', label: 'Tab Bar' },
  { value: 'toolbar', label: 'Toolbar' },
  { value: 'buttons', label: 'Buttons' },
  { value: 'segments', label: 'Segmented Control' },
  { value: 'switch', label: 'Switch' },
  { value: 'slider', label: 'Slider' },
  { value: 'select', label: 'Select' },
  { value: 'menu', label: 'Menu' },
  { value: 'edit', label: 'Edit Menu' },
  { value: 'alert', label: 'Alert' },
  { value: 'action', label: 'Action Sheet' },
  { value: 'sheet', label: 'Sheet' },
  { value: 'date', label: 'Date Picker' },
  { value: 'picker', label: 'Time Picker' },
  { value: 'controls', label: 'Control Center' },
  { value: 'display', label: 'Display' },
  { value: 'player', label: 'Player' }
];

const SLIDERS = [
  { name: 'tintOpacity', title: 'Tint Opacity', min: 0, max: 1, step: 0.01 },
  { name: 'frost', title: 'Frost', min: 0, max: 30, step: 0.5 },
  { name: 'refraction', title: 'Refraction', min: 0, max: 2, step: 0.05 },
  { name: 'depth', title: 'Depth', min: 4, max: 60, step: 1, valueUnit: 'px' },
  { name: 'zoom', title: 'Zoom', min: 0.8, max: 2, step: 0.05 },
  { name: 'dispersion', title: 'Dispersion', min: 0, max: 1, step: 0.05, hidden: ['controls', 'player'] },
  { name: 'shine', title: 'Shine', min: 0, max: 4, step: 0.05 },
  { name: 'lightAngle', title: 'Light Angle', min: 0, max: 180, step: 1, valueUnit: '°' },
  { name: 'shadow', title: 'Shadow', min: 0, max: 1, step: 0.05 },
  { name: 'saturation', title: 'Saturation', min: 0, max: 2, step: 0.05 },
  { name: 'elasticity', title: 'Elasticity', min: 0, max: 2, step: 0.05, hidden: ['picker', 'sheet'] },
  {
    name: 'brightness',
    title: 'Brightness',
    min: 0.4,
    max: 1.6,
    step: 0.05,
    scenes: ['display', 'select', 'buttons', 'toolbar', 'menu', 'alert', 'action', 'date']
  },
  {
    name: 'borderRadius',
    title: 'Border Radius',
    min: 0,
    max: 50,
    step: 1,
    valueUnit: 'px',
    scenes: ['display', 'player', 'picker', 'buttons', 'alert', 'action', 'sheet', 'date']
  },
  {
    name: 'merge',
    title: 'Merge',
    min: 0,
    max: 40,
    step: 1,
    valueUnit: 'px',
    scenes: ['tabs', 'controls', 'select', 'buttons', 'toolbar', 'menu']
  }
];

const propData = [
  {
    name: 'children',
    type: 'ReactNode',
    default: '-',
    description:
      'Content shown on the glass. In a GlassLens, a copy of the items in their selected look, which only shows inside the lens.'
  },
  {
    name: 'width',
    type: 'number | string',
    default: '200',
    description:
      "Width in px, or any CSS value like '100%'. On a GlassLens it is a number, and tabs and segments take the size of their items."
  },
  {
    name: 'height',
    type: 'number | string',
    default: '80',
    description: "Height in px, or any CSS value like 'auto'. A number on a GlassLens."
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
    description:
      'How wide the curved edge can get, in px. Small pieces get a thinner edge. Inside a GlassGroup, set it on the group.'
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
    description:
      'Splits the bent light into colored fringes, from 0 to 1. Strong frost hides them. Inside a GlassGroup, set it on the group.'
  },
  {
    name: 'frost',
    type: 'number',
    default: '10',
    description:
      'How strongly the glass blurs what is behind it. 0 is clear and 10 is the natural amount, which blurs large tinted pieces and leaves small or clear ones sharp. Above 10 everything blurs more.'
  },
  {
    name: 'tint',
    type: 'string',
    default: "'auto'",
    description:
      "Color mixed into the glass. 'auto' picks light or dark glass to suit what is behind it. With adaptive off it follows the text color around the glass instead. On a GlassLens, the color of the lens at rest."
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
    description: 'Brightness of the light along the rim and just inside it. Above 1 only the glow inside keeps growing.'
  },
  {
    name: 'lightAngle',
    type: 'number',
    default: '0',
    description:
      'Direction of the light in degrees clockwise from the top. The opposite edge lights up too, so 0 and 180 look the same.'
  },
  {
    name: 'shadow',
    type: 'number',
    default: '0.5',
    description:
      'Strength of the shadow under the glass, from 0 to 1. At 0.5 small and clear pieces have almost none, higher values give every piece one.'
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
    description:
      'Lets the glass light up and stretch while it is pressed. The content gets --glass-press, from 0 to 1, to react to it.'
  },
  {
    name: 'followPointer',
    type: 'boolean',
    default: 'false',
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
      'Limits what the glass bends to one container. Without it, the glass sees the whole page. Inside a GlassGroup, set it on the group. A WebGL canvas that draws only once needs preserveDrawingBuffer to show through.'
  },
  {
    name: 'cutout',
    type: 'boolean',
    default: 'false',
    description:
      'For glass inside other glass, like the pill in a tab bar. Looks straight through the outer glass to the page behind it. Has no effect inside a GlassGroup.'
  },
  {
    name: 'bare',
    type: 'boolean',
    default: 'false',
    description: 'Draws no glass of its own. For a control that sits on another surface and only needs a GlassLens.'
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
      "Shows the page's live frame rate in the top left corner of the backdrop, or of the page without one. Inside a GlassGroup, set it on the group. Useful while you build, best left off on a live site."
  },
  {
    name: 'control',
    type: "'tabs' | 'segments' | 'slider' | 'switch'",
    default: "'tabs'",
    description:
      'For GlassLens, the selection that turns into clear glass while you hold or drag it. Place it inside a GlassSurface, after the items it moves over. Sets which iOS control it behaves like.'
  },
  {
    name: 'value',
    type: 'number',
    default: '-',
    description:
      'For GlassLens. The selected item in tabs and segments, 0 or 1 in a switch, and anything from 0 to 1 in a slider. A slider also sets --glass-fill on its content, the length of the filled track.'
  },
  {
    name: 'onChange',
    type: '(value: number) => void',
    default: '-',
    description: 'For GlassLens. Called with the new value when an item is picked and while a slider moves.'
  },
  {
    name: 'inset',
    type: 'number',
    default: '0',
    description: 'For GlassLens. Space between a knob and the ends of its track, in px.'
  },
  {
    name: 'vibrant',
    type: 'boolean',
    default: 'false',
    description: 'For GlassLens. Blends its children with the glass behind them, like the tinted tab on iOS.'
  },
  { name: 'className', type: 'string', default: "''", description: 'Extra class names for the glass.' },
  { name: 'style', type: 'CSSProperties', default: '-', description: 'Inline styles for the glass.' }
];

const GlassSurfaceDemo = () => {
  const { props, updateProp, updateProps, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);
  const light = useColorModeValue(true, false);
  const still = useReducedMotion();
  const stageRef = useRef(null);
  const [width, setWidth] = useState(0);

  const { preset: picked, showFps, merge, ...glass } = props;
  const preset = SCENES[picked] ? picked : 'tabs';
  const Scene = SCENES[preset];

  useEffect(() => {
    const sizes = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    sizes.observe(stageRef.current);
    return () => sizes.disconnect();
  }, []);

  return (
    <ComponentPropsProvider
      props={props}
      defaultProps={DEFAULT_PROPS}
      resetProps={resetProps}
      hasChanges={hasChanges}
      demoOnlyProps={merge > 0 ? ['preset', 'showFps'] : ['preset', 'showFps', 'merge']}
    >
      <TabsLayout>
        <PreviewTab>
          <Box position="relative" className="demo-container" h={500} p={0} overflow="hidden">
            <div ref={stageRef} className="glass-stage" data-light={light || undefined}>
              {width > 0 && (
                <Scene
                  key={preset}
                  glass={{ ...glass, backdrop: stageRef }}
                  merge={merge}
                  width={width}
                  light={light}
                  still={still}
                  showFps={showFps}
                />
              )}
            </div>
            <Presets
              options={PRESET_OPTIONS}
              value={preset}
              onChange={value => updateProps({ ...PRESETS[value], preset: value })}
            />
          </Box>

          <Customize>
            <PreviewColorPickerCustom
              title="Tint"
              color={glass.tint === 'auto' ? (light ? '#ffffff' : '#1a1a1b') : glass.tint}
              onChange={tint => updateProps({ tint, tintOpacity: Math.max(glass.tintOpacity, 0.4) })}
            />
            {SLIDERS.filter(({ scenes, hidden }) => (scenes ? scenes.includes(preset) : !hidden?.includes(preset))).map(
              ({ name, title, min, max, step, valueUnit }) => (
                <PreviewSlider
                  key={name}
                  title={title}
                  min={min}
                  max={max}
                  step={step}
                  valueUnit={valueUnit}
                  value={props[name]}
                  onChange={value => updateProp(name, value)}
                />
              )
            )}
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
