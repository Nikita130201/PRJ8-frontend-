import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Header, Hero, Process, Models, Information, Footer } from './components/Landing/Landing';
import Application from './components/Application/Application';
import Calculator from './components/Calculator/Calculator';

const GeoMap = lazy(() => import('./components/GeoMap/GeoMap'));

// Keep old links to the country map working outside the main layout.
function LinkedMap() {
  const [visible, setVisible] = useState(window.location.hash === '#map');
  const container = useRef(null);
  useEffect(() => {
    const update = () => setVisible(window.location.hash === '#map');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    if (visible) container.current?.scrollIntoView();
  }, [visible]);
  return (
    visible && (
      <div ref={container} className="landing__map">
        <Suspense fallback="Загрузка карты…">
          <GeoMap />
        </Suspense>
      </div>
    )
  );
}

export default function App() {
  const [model, setModel] = useState(0);
  return (
    <div className="landing" id="top">
      <Header />
      <main className="landing__wrap">
        <Hero />
        <Process />
        <Models select={setModel} />
        <Calculator model={model} select={setModel} />
        <Information />
        <Application model={model} select={setModel} />
      </main>
      <LinkedMap />
      <Footer />
    </div>
  );
}
