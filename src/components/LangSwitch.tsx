import { setLang, useLang } from '../i18n';

/** 日本語 | English, as on the Learning Center. */
export default function LangSwitch({ light = true }: { light?: boolean }) {
  const lang = useLang();
  return (
    <div className={`lang-switch${light ? ' on-green' : ''}`} role="group" aria-label="Language / 言語">
      <button type="button" lang="ja" aria-pressed={lang === 'ja'} onClick={() => setLang('ja')}>
        日本語
      </button>
      <span aria-hidden="true" className="lang-sep" />
      <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
        English
      </button>
    </div>
  );
}
