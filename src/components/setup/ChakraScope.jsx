import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { LuCheck, LuCircleAlert, LuInfo } from 'react-icons/lu';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6';
import './Toasts.css';

const icons = {
  success: <LuCheck size={16} strokeWidth={2.2} />,
  error: <LuCircleAlert size={16} />,
  info: <LuInfo size={16} />
};

export default function ChakraScope({ children }) {
  return (
    <ChakraProvider value={defaultSystem}>
      <NuqsAdapter>{children}</NuqsAdapter>
      <Toaster className="rb-toasts" position="bottom-right" icons={icons} expand gap={8} visibleToasts={2} />
    </ChakraProvider>
  );
}
