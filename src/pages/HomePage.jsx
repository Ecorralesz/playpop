import Hero from '../components/home/Hero/Hero';
import FeaturedInflatables from '../components/home/FeaturedInflatables/FeaturedInflatables';
import FeaturedPackages from '../components/home/FeaturedPackages/FeaturedPackages';
import WhyChoosePlayPop from '../components/home/WhyChoosePlayPop/WhyChoosePlayPop';
import GalleryPreview from '../components/home/GalleryPreview/GalleryPreview';
import FinalCTA from '../components/home/FinalCTA/FinalCTA';
import VideoReels from '../components/home/VideoReels/VideoReels';

import Discovery from '../components/home/Discovery';
import { Games, Snacks } from '../components/home/Showcases';
import '../components/home/Universe.css';
function HomePage() {
  return (
    <div className="universe">
      <Hero />
      <Discovery />
      <FeaturedInflatables />
      <Games />
      <FeaturedPackages />
      <Snacks />

      <GalleryPreview />
      <VideoReels />
      <WhyChoosePlayPop />
      <FinalCTA />
    </div>
  );
}

export default HomePage;
