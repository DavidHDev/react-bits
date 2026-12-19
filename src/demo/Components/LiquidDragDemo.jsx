import { Box } from '@chakra-ui/react';
import { CodeTab, PreviewTab, TabsLayout } from '../../components/common/TabsLayout';
import { ComponentPropsProvider } from '../../components/context/ComponentPropsContext';
import useComponentProps from '../../hooks/useComponentProps';
import CodeExample from '../../components/code/CodeExample';
import Dependencies from '../../components/code/Dependencies';
import PropTable from '../../components/common/Preview/PropTable';
import Customize from '../../components/common/Preview/Customize';
import PreviewSlider from '../../components/common/Preview/PreviewSlider';
import PreviewSwitch from '../../components/common/Preview/PreviewSwitch';
import PreviewSelect from '../../components/common/Preview/PreviewSelect';
import LiquidDrag from '../../content/Components/LiquidDrag/LiquidDrag';
import { liquidDrag, liquidDragItems } from '../../constants/code/Components/liquidDragCode';

const DEFAULT_PROPS = {
  initialIndex: 0,
  duration: 0.85,
  dragSensitivity: 1,
  distortion: 1,
  dispersion: 1,
  shine: 1,
  titleSize: 1,
  imageSize: 1,
  fontFamily: 'Helvetica Neue, Arial, sans-serif',
  fontWeight: 500,
  maxDpr: 2,
  draggable: true,
  rotateImages: false,
  keyboard: true,
  showArrows: true,
  loop: true
};

const SLIDES = liquidDragItems.map(({ title }, value) => ({ label: title, value }));
const FONTS = [
  { label: 'Helvetica Neue', value: 'Helvetica Neue, Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier', value: 'Courier New, monospace' }
];
const WEIGHTS = [
  { label: 'Regular', value: 400 },
  { label: 'Medium', value: 500 },
  { label: 'Bold', value: 700 }
];

const propData = [
  {
    name: 'items',
    type: 'Array<{ title: string; image: string; background?: string; color?: string; imageScale?: number; alt?: string }>',
    default: '[...]',
    description:
      'Slide titles and images, with optional background and text colors, image scale and image descriptions. Use local or CORS-enabled images. Transparent images let the title show through.'
  },
  { name: 'initialIndex', type: 'number', default: '0', description: 'First slide to display, counting from zero.' },
  {
    name: 'draggable',
    type: 'boolean',
    default: 'true',
    description: 'Drag with a mouse or swipe on a touchscreen to change slides.'
  },
  {
    name: 'keyboard',
    type: 'boolean',
    default: 'true',
    description: 'Use the left and right arrow keys while the carousel has focus.'
  },
  { name: 'showArrows', type: 'boolean', default: 'true', description: 'Show the previous and next slide buttons.' },
  { name: 'loop', type: 'boolean', default: 'true', description: 'Wrap between the first and last slides.' },
  {
    name: 'duration',
    type: 'number',
    default: '0.85',
    description: 'Time in seconds for a full transition using the arrows.'
  },
  {
    name: 'dragSensitivity',
    type: 'number',
    default: '1',
    description: 'How far the transition moves with your pointer. Higher values need a shorter drag.'
  },
  {
    name: 'distortion',
    type: 'number',
    default: '1',
    description: 'How strongly the title and image bend where the slides meet.'
  },
  {
    name: 'dispersion',
    type: 'number',
    default: '1',
    description: 'Amount of color separation along the moving edge.'
  },
  {
    name: 'shine',
    type: 'number',
    default: '1',
    description: 'Brightness of the highlights that travel with the liquid edge.'
  },
  { name: 'titleSize', type: 'number', default: '1', description: 'Scale of the title relative to its fitted size.' },
  { name: 'imageSize', type: 'number', default: '1', description: 'Scale of the image relative to its fitted size.' },
  {
    name: 'rotateImages',
    type: 'boolean',
    default: 'false',
    description: 'Rotate images as they enter and leave. Turn off to keep them upright through the liquid transition.'
  },
  {
    name: 'fontFamily',
    type: 'string',
    default: "'Helvetica Neue, Arial, sans-serif'",
    description: 'Font family for the slide titles.'
  },
  { name: 'fontWeight', type: 'number', default: '500', description: 'Weight of the title font.' },
  {
    name: 'maxDpr',
    type: 'number',
    default: '2',
    description: 'Maximum pixel ratio for rendering. Lower it to reduce GPU work on high-density screens.'
  },
  {
    name: 'onIndexChange',
    type: '(index: number) => void',
    default: '—',
    description: 'Called with the new slide index when the selection changes.'
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "'Product carousel'",
    description: 'Accessible name for the carousel.'
  },
  { name: 'className', type: 'string', default: "''", description: 'Extra CSS classes for the container.' },
  { name: 'style', type: 'CSSProperties', default: '—', description: 'Inline styles for the container.' }
];

const LiquidDragDemo = () => {
  const { props, updateProp, resetProps, hasChanges } = useComponentProps(DEFAULT_PROPS);

  return (
    <ComponentPropsProvider props={props} defaultProps={DEFAULT_PROPS} resetProps={resetProps} hasChanges={hasChanges}>
      <TabsLayout>
        <PreviewTab>
          <Box
            position="relative"
            className="demo-container"
            h="clamp(300px, calc(0.7 * var(--preview-width, 100vw)), 500px)"
            p={0}
            overflow="hidden"
          >
            <LiquidDrag key={props.initialIndex} items={liquidDragItems} {...props} />
          </Box>

          <Customize>
            <PreviewSlider
              title="Distortion"
              min={0}
              max={2}
              step={0.05}
              value={props.distortion}
              onChange={v => updateProp('distortion', v)}
            />
            <PreviewSlider
              title="Dispersion"
              min={0}
              max={2}
              step={0.05}
              value={props.dispersion}
              onChange={v => updateProp('dispersion', v)}
            />
            <PreviewSlider
              title="Shine"
              min={0}
              max={2}
              step={0.05}
              value={props.shine}
              onChange={v => updateProp('shine', v)}
            />
            <PreviewSlider
              title="Duration"
              min={0.25}
              max={2.5}
              step={0.05}
              value={props.duration}
              valueUnit="s"
              onChange={v => updateProp('duration', v)}
            />
            <PreviewSlider
              title="Drag Sensitivity"
              min={0.5}
              max={2}
              step={0.05}
              value={props.dragSensitivity}
              isDisabled={!props.draggable}
              onChange={v => updateProp('dragSensitivity', v)}
            />
            <PreviewSelect
              title="First Slide"
              options={SLIDES}
              value={props.initialIndex}
              onChange={v => updateProp('initialIndex', v)}
            />
            <PreviewSlider
              title="Title Size"
              min={0.5}
              max={1.3}
              step={0.05}
              value={props.titleSize}
              valueUnit="×"
              onChange={v => updateProp('titleSize', v)}
            />
            <PreviewSlider
              title="Image Size"
              min={0.5}
              max={1.15}
              step={0.05}
              value={props.imageSize}
              valueUnit="×"
              onChange={v => updateProp('imageSize', v)}
            />
            <PreviewSelect
              title="Font"
              options={FONTS}
              value={props.fontFamily}
              onChange={v => updateProp('fontFamily', v)}
            />
            <PreviewSelect
              title="Font Weight"
              options={WEIGHTS}
              value={props.fontWeight}
              onChange={v => updateProp('fontWeight', v)}
            />
            <PreviewSlider
              title="Max Pixel Ratio"
              min={1}
              max={3}
              step={0.5}
              value={props.maxDpr}
              onChange={v => updateProp('maxDpr', v)}
            />
            <PreviewSwitch
              title="Rotate Images"
              isChecked={props.rotateImages}
              onChange={v => updateProp('rotateImages', v)}
            />
            <PreviewSwitch title="Loop" isChecked={props.loop} onChange={v => updateProp('loop', v)} />
            <PreviewSwitch title="Draggable" isChecked={props.draggable} onChange={v => updateProp('draggable', v)} />
            <PreviewSwitch title="Arrow Keys" isChecked={props.keyboard} onChange={v => updateProp('keyboard', v)} />
            <PreviewSwitch
              title="Arrow Buttons"
              isChecked={props.showArrows}
              onChange={v => updateProp('showArrows', v)}
            />
          </Customize>

          <PropTable data={propData} />
          <Dependencies dependencyList={[]} />
        </PreviewTab>
        <CodeTab>
          <CodeExample codeObject={liquidDrag} componentName="LiquidDrag" />
        </CodeTab>
      </TabsLayout>
    </ComponentPropsProvider>
  );
};

export default LiquidDragDemo;
