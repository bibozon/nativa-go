import type { ImageMetadata } from 'astro';

const photos = import.meta.glob<ImageMetadata>('../../../assets/categories/*.jpg', {
  eager: true,
  import: 'default',
});

/** Foto genérica de una categoría (src/assets/categories/<name>.jpg), si existe. */
export function categoryPhoto(name?: string): ImageMetadata | undefined {
  return name ? photos[`../../../assets/categories/${name}.jpg`] : undefined;
}
