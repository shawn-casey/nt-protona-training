import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import logo from '../assets/nt-logo.png';

export const LEARNING_CENTER = 'https://nakamura-tome-learning-center.vercel.app/?lang=en';
const SITE = 'https://www.nakamura-tome.com/software/protona/';

const NAV = [
  { to: '/', label: 'Start here', end: true },
  { to: '/lessons', label: 'Lessons' },
  { to: '/drawing', label: 'Sample drawing' },
  { to: '/about', label: 'About Protona' },
];

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <>
      <header className="site-header">
        <div className="wrap head-row">
          <Link to="/" className="brand" aria-label="Protona Training home">
            <img src={logo} alt="Nakamura-Tome" className="brand-logo" width={196} height={31} />
            <span className="brand-sep" />
            <span className="brand-sub">Protona Training</span>
          </Link>
          <div className="head-links">
            <a href={LEARNING_CENTER} className="head-link-plain" target="_blank" rel="noreferrer">
              Learning Center
            </a>
            <a href={SITE} className="head-link" target="_blank" rel="noreferrer">
              nakamura-tome.com
            </a>
          </div>
        </div>
      </header>
      <div className="nav-stack">
        <nav className="nav" aria-label="Protona Training">
          <div className="wrap nav-inner">
            {NAV.map((n) => (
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
            <p>Protona Training: learn Nakamura-Tome's conversational NC programming software on real screens.</p>
          </div>
          <div>
            <h4>Learn</h4>
            <ul>
              {NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Nakamura-Tome</h4>
            <ul>
              <li>
                <a href={SITE} target="_blank" rel="noreferrer">Protona on nakamura-tome.com</a>
              </li>
              <li>
                <a href={LEARNING_CENTER} target="_blank" rel="noreferrer">Learning Center</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
