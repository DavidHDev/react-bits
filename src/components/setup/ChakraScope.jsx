import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { Toaster } from 'sonner';
import { toastStyles } from '../../utils/toastStyles';

export default function ChakraScope({ children }) {
  return (
    <ChakraProvider value={defaultSystem}>
      {children}
      <Toaster toastOptions={toastStyles} position="bottom-right" visibleToasts={2} />
    </ChakraProvider>
  );
}
