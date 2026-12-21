import { WIDTH, HEIGHT } from "./MapLoader";
import * as T from "three";
import { state } from "./GameState";
export const camera = new T.PerspectiveCamera(37, 1, 0.1, 110);
export let zoom = 1;
export const focus = { ...state.pos };
export function change(delta: number) {
  zoom = T.MathUtils.clamp(zoom * Math.exp(delta * 0.001), 0.58, 1.42);
}
export function follow(dt: number) {
  if (state.locked) {
    const k = 1 - Math.exp(-12 * dt);
    focus.x += (state.pos.x - focus.x) * k;
    focus.z += (state.pos.z - focus.z) * k;
  }
  const d = (zoom * 37.36) / T.MathUtils.clamp(camera.aspect, 1.25, 2.2);
  const margin = Math.min(11, d * 0.24);
  focus.x = T.MathUtils.clamp(focus.x, margin, WIDTH - 1 - margin);
  focus.z = T.MathUtils.clamp(focus.z, margin, HEIGHT - 1 - margin);
  camera.position.set(focus.x, d * 0.81915, focus.z + d * 0.57358);
  camera.lookAt(focus.x, 0, focus.z);
  camera.updateMatrixWorld();
}
