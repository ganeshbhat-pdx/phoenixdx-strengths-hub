/** Crops a chosen picture to a centred square and shrinks it, in the browser, before anything is sent. */
export async function squarePhoto(file: File, size = 320): Promise<{ blob: Blob; url: string }> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  // Portraits usually have the face above the middle, so tall pictures keep a little more of the top.
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) * 0.35, side, side, 0, 0, size, size);
  img.close();
  const url = canvas.toDataURL('image/jpeg', 0.86);
  const bytes = Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0));
  return { blob: new Blob([bytes], { type: 'image/jpeg' }), url };
}
