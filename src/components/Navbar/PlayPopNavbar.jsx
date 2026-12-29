import { useEffect, useState, useRef } from 'react';
import { Container, Nav, Navbar } from 'react-bootstrap';
import { Link, NavLink } from 'react-router-dom';

import playPopLogo from '../../assets/images/playpop-logo.png';
import { GENERAL_QUOTATION_URL } from '../../config/contact';
import { navigationItems } from '../../config/navigation';
import './PlayPopNavbar.css';

function PlayPopNavbar() {
  const toggle = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let previous = false;
    function update() {
      const next = window.scrollY > 60;
      if (next !== previous) {
        previous = next;
        setCompact(next);
      }
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <Navbar
      data-compact={compact}
      className="playpop-navbar"
      aria-label="Principal"
      expand="lg"
      expanded={expanded}
      onToggle={setExpanded}
      onKeyDown={(event) => {
        if (expanded && event.key === 'Escape') {
          setExpanded(false);
          toggle.current.focus();
        }
      }}
      collapseOnSelect
    >
      <Container className="playpop-navbar__container">
        <Navbar.Brand
          as={Link}
          className="playpop-navbar__brand"
          onClick={() => setExpanded(false)}
          to="/"
          aria-label="PlayPop - Inicio"
        >
          <img
            className="playpop-navbar__logo"
            src={playPopLogo}
            alt="PlayPop"
            width="92"
            height="76"
          />
        </Navbar.Brand>

        <Nav.Link
          className="playpop-navbar__whatsapp btn btn-success"
          href={GENERAL_QUOTATION_URL}
          rel="noreferrer"
          target="_blank"
        >
          <i className="bi bi-whatsapp" aria-hidden="true" />
          Cotizar<span className="visually-hidden"> por WhatsApp (abre en una nueva pestaña)</span>
        </Nav.Link>

        <Navbar.Toggle
          ref={toggle}
          aria-controls="playpop-navigation"
          aria-expanded={expanded}
          label="Mostrar u ocultar menú de navegación"
        />

        <Navbar.Collapse id="playpop-navigation">
          <Nav className="playpop-navbar__links ms-auto align-items-lg-center">
            {navigationItems.map(({ label, to, end }) => (
              <NavLink
                className="nav-link playpop-navbar__link"
                end={end}
                onClick={() => setExpanded(false)}
                key={to}
                to={to}
              >
                {label}
              </NavLink>
            ))}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default PlayPopNavbar;
