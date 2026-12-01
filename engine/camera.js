export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function progressoCena(t, cena) {
  const dur = Math.max(0.001, (cena.fim || 4) - (cena.inicio || 0));
  return Math.max(0, Math.min(1, (t - (cena.inicio || 0)) / dur));
}

export function aplicarCameraCinematografica({
  camera,
  t,
  cena,
  camX,
  camY,
  camZ,
  alvoX,
  alvoY,
  alvoZ,
  nivelTremor = 0.025,
  fov = 48
}) {
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  const shakeX = (Math.sin(t * 11.3) * 0.65 + Math.sin(t * 23.7) * 0.35) * nivelTremor;
  const shakeY = (Math.cos(t * 9.1) * 0.65 + Math.sin(t * 19.4) * 0.35) * nivelTremor;

  camera.position.set(camX + shakeX, camY + shakeY, camZ);
  camera.lookAt(alvoX + shakeX * 0.5, alvoY + shakeY * 0.5, alvoZ);
}