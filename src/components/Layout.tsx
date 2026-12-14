import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import logo from '../assets/nt-logo.png';
import LangSwitch from './LangSwitch';
import { t } from '../i18n';

const learningCenter = () => t('https://nakamura-tome-learning-center.vercel.app/?lang=en', 'https://nakamura-tome-learning-center.vercel.app/?lang=ja');
const SITE = 'https://www.nakamura-tome.com/software/protona/';
const SITE_JA = 'https://www.nakamura-tome.co.jp/';

const nav = () => [
  { to: '/', label: t('Start here', 'はじめに'), end: true },
  { to: '/lessons', label: t('Lessons', 'レッスン') },
  { to: '/drawing', label: t('Sample drawing', 'サンプル図面') },
  { to: '/about', label: t('About Protona', 'Protonaについて') },
];

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = t('Protona Training | Nakamura-Tome', 'Protonaトレーニング | 中村留');
  }, [pathname]);

  return (
    <>
      <header className="site-header">
        <div className="wrap head-row">
          <Link to="/" className="brand" aria-label={t('Protona Training home', 'Protonaトレーニング ホーム')}>
            <img src={logo} alt="Nakamura-Tome" className="brand-logo" width={196} height={31} />
            <span className="brand-sep" />
            <span className="brand-sub">{t('Protona Training', 'Protonaトレーニング')}</span>
          </Link>
          <div className="head-links">
            <LangSwitch light={false} />
            <a href={learningCenter()} className="head-link-plain" target="_blank" rel="noreferrer">
              {t('Learning Center', 'ラーニングセンター')}
            </a>
            <a href={t(SITE, SITE_JA)} className="head-link" target="_blank" rel="noreferrer">
              {t('nakamura-tome.com', 'nakamura-tome.co.jp')}
            </a>
          </div>
        </div>
      </header>
      <div className="nav-stack">
        <nav className="nav" aria-label={t('Protona Training', 'Protonaトレーニング')}>
          <div className="wrap nav-inner">
            {nav().map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <img src={logo} alt="Nakamura-Tome" className="brand-logo" width={196} height={31} />
            <p>{t("Protona Training: learn Nakamura-Tome's conversational NC programming software on real screens.", 'Protonaトレーニング：中村留の対話型NCプログラミングソフトウェアを、実際の画面で学べます。')}</p>
          </div>
          <div>
            <h4>{t('Learn', '学ぶ')}</h4>
            <ul>
              {nav().map((n) => (
                <li key={n.to}>
                  <Link to={n.to}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{t('Nakamura-Tome', '中村留')}</h4>
            <ul>
              <li>
                <a href={SITE} target="_blank" rel="noreferrer">{t('Protona on nakamura-tome.com', 'Protona製品ページ（英語）')}</a>
              </li>
              <li>
                <a href={learningCenter()} target="_blank" rel="noreferrer">{t('Learning Center', 'ラーニングセンター')}</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
