import { useEffect, useRef } from 'react';

export interface ViewedImage {
  src: string;
  alt: string;
}

/**
 * A post's image, large, over a dimmed page: opened by clicking the image
 * in the text (markdown.ts wraps each in a button). Any click, or Escape,
 * closes it, and the focus returns to the image.
 */
export function ImageViewer({ image, onClose }: { image: ViewedImage | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !image) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      opener?.focus({ preventScroll: true });
    };
  }, [image]);

  return (
    <dialog
      ref={dialogRef}
      className="viewer"
      aria-label={image?.alt ? `Image: ${image.alt}` : 'Image'}
      onClose={onClose}
      onClick={onClose}
    >
      {image && (
        <figure className="viewer__figure">
          <img className="viewer__image" src={image.src} alt={image.alt} />
          {image.alt && <figcaption className="viewer__caption">{image.alt}</figcaption>}
        </figure>
      )}
      <button type="button" className="viewer__close" aria-label="Close" autoFocus>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
    </dialog>
  );
}
