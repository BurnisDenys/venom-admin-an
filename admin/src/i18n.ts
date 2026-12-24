import { createI18n } from 'vue-i18n';
import uk from './locales/uk.json';
import en from './locales/en.json';
import pl from './locales/pl.json';
import de from './locales/de.json';
import es from './locales/es.json';

const i18n = createI18n({
  legacy: false,
  locale: 'uk',
  fallbackLocale: 'en',
  messages: {
    uk,
    en,
    pl,
    de,
    es
  }
});

export default i18n;
