import GalleryGrid from '../components/gallery/GalleryGrid/GalleryGrid';
import GalleryPageHero from '../components/gallery/GalleryPageHero/GalleryPageHero';
import GalleryQuotationCTA from '../components/gallery/GalleryQuotationCTA/GalleryQuotationCTA';

function GalleryPage() {
  return (
    <>
      <GalleryPageHero />
      <GalleryGrid />
      <GalleryQuotationCTA />
    </>
  );
}

export default GalleryPage;
