import { Link } from 'react-router-dom';
import PackageCard from '../../common/PackageCard/PackageCard';
import packages from '../../../data/packages';
import './FeaturedPackages.css';
export default function FeaturedPackages() {
  return (
    <section className="scene featured-packages">
      <h2>Encuentra tu combinación.</h2>
      {packages.map((item) => (
        <PackageCard key={item.id} packageData={item} />
      ))}
      <Link className="ticket mt-4" to="/paquetes">
        Ver todos los paquetes
      </Link>
    </section>
  );
}
