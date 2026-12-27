/* One photograph that comes closer with depth. photoCamera(img, wide, tall, cover) returns camera(d).
   Each of the four stops is [x, y, span]: the point to look at (shares of the photo) and how much of the photo's width fills the frame.
   The frame is the right side of a wide screen and the whole picture on a phone. With cover, the photo always fills the frame. */
window.photoCamera = (img, wide, tall, cover = true) => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t; let depth = 0;
  const iw = +img.getAttribute('width'), ih = +img.getAttribute('height'); img.style.width = iw + 'px'; img.style.height = ih + 'px';
  const camera = d => {
    depth = d; d = clamp(d, 0, 3); const box = img.parentElement, W = box.clientWidth, H = box.clientHeight, phone = innerWidth <= 820, S = phone ? tall : wide;
    const fx = phone ? 0 : W * .43, fw = W - fx, fit = p => { const s = fw / (p[2] * iw); return cover ? Math.max(s, fw / iw, H / ih) : s; };
    const i = Math.min(2, Math.floor(d)); let t = d - i; t = t * t * (3 - 2 * t);
    const at = p => { const s = fit(p); let x = p[0] * iw, y = p[1] * ih; if (cover) { x = clamp(x, fw / 2 / s, iw - fw / 2 / s); y = clamp(y, H / 2 / s, ih - H / 2 / s); } return [x, y, s]; };
    const a = at(S[i]), b = at(S[i + 1]), s = a[2] * Math.pow(b[2] / a[2], t), k = Math.abs(b[2] - a[2]) < 1e-6 ? t : (1 / s - 1 / a[2]) / (1 / b[2] - 1 / a[2]);
    img.style.transform = `translate(${fx + fw / 2 - lerp(a[0], b[0], k) * s}px,${H / 2 - lerp(a[1], b[1], k) * s}px) scale(${s})`;
  };
  addEventListener('resize', () => camera(depth)); return camera;
};
