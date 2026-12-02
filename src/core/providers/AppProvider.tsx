import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { i18n } from '@/shared/i18n';
import { QueryProvider } from './QueryProvider';

type AppProviderProps = {
  children: ReactNode;
};

export function AppProvider({ children }: AppProviderProps) {
  return (
    <GestureHandlerRootView className="flex-1">
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <QueryProvider>{children}</QueryProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
