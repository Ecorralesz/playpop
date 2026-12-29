import './GalleryNotice.css';
function GalleryNotice() {
  return (
    <aside className="gallery-notice" aria-label="Aviso sobre las imágenes de la galería">
      <p>
        <i className="bi bi-info-circle" aria-hidden="true" />
        Fotografías y videos reales de momentos PlayPop. Explora las colecciones para ver más
        recuerdos.
      </p>
    </aside>
  );
}

export default GalleryNotice;
