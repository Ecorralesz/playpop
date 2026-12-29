import RouteMetadata from './RouteMetadata';
import { Outlet, useLocation } from 'react-router-dom';

import Footer from '../components/layout/Footer/Footer';
import PlayPopNavbar from '../components/Navbar/PlayPopNavbar';
import ScrollToTop from '../components/common/ScrollToTop/ScrollToTop';
import PromotionModal from '../components/promotions/PromotionModal';
import './MainLayout.css';
import '../styles/inner.css';

function MainLayout() {
  const { pathname } = useLocation();
  return (
    <div className="d-flex min-vh-100 flex-column">
      <RouteMetadata />
      <ScrollToTop />
      <a
        className="visually-hidden-focusable position-fixed z-3 m-3 btn btn-primary"
        href="#main-content"
      >
        Saltar al contenido principal
      </a>

      <header className="main-layout__header">
        <PlayPopNavbar />
      </header>

      <main id="main-content" className="flex-grow-1">
        <div className={pathname === '/' ? 'main-layout__wrapper' : 'inner-page'}>
          <Outlet />
        </div>
      </main>

      <Footer />
      <PromotionModal />
    </div>
  );
}

export default MainLayout;
