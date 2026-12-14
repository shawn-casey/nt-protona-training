import { HashRouter, Route, Routes } from 'react-router-dom';
import { useLang } from './i18n';
import Layout from './components/Layout';
import Home from './pages/Home';
import Lessons from './pages/Lessons';
import Drawing from './pages/Drawing';
import About from './pages/About';
import LessonPage from './pages/LessonPage';

// Hash routing so the built site works from any folder or sub-path.
export default function App() {
  const lang = useLang();
  return (
    <HashRouter>
      <Routes key={lang}>
        <Route path="/lesson/:id" element={<LessonPage />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/drawing" element={<Drawing />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
