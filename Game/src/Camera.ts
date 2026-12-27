import * as T from "three";
import { state } from "./GameState";
export const camera = new T.PerspectiveCamera(37, 1, 0.1, 110);
export const focus = { ...state.pos };
// Giữ nhân vật tại tâm và góc nghiêng 55 độ trên mọi tỉ lệ màn hình.
export function follow() {
  focus.x = state.pos.x;
  focus.z = state.pos.z;
  const d = 37.36 / T.MathUtils.clamp(camera.aspect, 1.25, 2.2);
  camera.position.set(focus.x, d * 0.81915, focus.z + d * 0.57358);
  camera.lookAt(focus.x, 0, focus.z);
  camera.updateMatrixWorld();
}
