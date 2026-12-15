import { useMemo } from 'react';
import { Select, Portal, createListCollection } from '@chakra-ui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { FluidSelectContent } from '../common/FluidMenuContent';

const IconSelect = ({ label, options, value, onChange }) => {
  const collection = useMemo(
    () => createListCollection({ items: options.map(([value, label, icon]) => ({ value, label, icon })) }),
    [options]
  );

  return (
    <Select.Root
      collection={collection}
      value={[value]}
      onValueChange={({ value }) => onChange(value[0])}
      closeOnSelect={false}
      positioning={{ placement: 'bottom-end', gutter: 8 }}
      width="auto"
    >
      <Select.HiddenSelect />
      <Select.Label srOnly>{label}</Select.Label>
      <Select.Control>
        <Select.Trigger className="docs-choice-trigger section-header-select">
          <img className="icon-select-icon" src={collection.find(value).icon} alt="" />
          <Select.ValueText />
          <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
        </Select.Trigger>
      </Select.Control>
      <Portal>
        <Select.Positioner>
          <FluidSelectContent className="docs-choice-menu" minW="158px" zIndex={1600}>
            {collection.items.map(item => (
              <Select.Item key={item.value} item={item} className="docs-menu-item">
                <img className="icon-select-icon" src={item.icon} alt="" />
                <Select.ItemText>{item.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={1.8} aria-hidden="true" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </FluidSelectContent>
        </Select.Positioner>
      </Portal>
    </Select.Root>
  );
};

export default IconSelect;
