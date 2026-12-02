import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

export function HomePage() {
  const { t } = useTranslation();

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-2xl font-bold text-neutral-900">{t('common.appName')}</Text>
      <Text className="mt-2 text-base text-neutral-500">{t('home.welcome')}</Text>
    </View>
  );
}
