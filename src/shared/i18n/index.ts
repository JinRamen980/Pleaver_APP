import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ko from './locales/ko.json';

const deviceLanguage = getLocales()[0]?.languageCode ?? 'ko';

void i18n.use(initReactI18next).init({
  resources: {
    ko: { translation: ko },
    en: { translation: en },
  },
  lng: deviceLanguage,
  fallbackLng: 'ko',
  interpolation: { escapeValue: false },
});

export { i18n };
