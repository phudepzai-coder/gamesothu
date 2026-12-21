import { foxSlots } from "./GameState";
import { use } from "./Weapon";
import { snap, heal } from "./PickupChannel";
import { spawn } from "./WeaponSpawner";
import { hurt } from "./Projectiles";
import { point, clear } from "./Pathfinding";
export const cursor = { x: 0, z: 0 };
export let updateAim = () => {};
import { WIDTH, HEIGHT } from "./MapLoader";
import { dash } from "./Skill";
import * as T from "three";
import { camera, focus, change } from "./Camera";
import { state } from "./GameState";
import { route } from "./Pathfinding";
export function bind(canvas: HTMLCanvasElement) {
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  canvas.oncontextmenu = (e) => e.preventDefault();

  let mouse: PointerEvent | undefined;
  function aim(e: PointerEvent) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    return ray.ray.intersectPlane(ground, new T.Vector3());
  }
  updateAim = () => {
    const p = mouse && aim(mouse);
    if (p) {
      cursor.x = p.x;
      cursor.z = p.z;
    }
  };
  canvas.onpointerdown = (e) => {
    if (
      e.pointerType === "touch" ||
      document.documentElement.classList.contains("touch") ||
      e.button !== 2
    )
      return;
    mouse = e;
    const p = aim(e);
    if (p) {
      const hit = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), -0.72),
        new T.Vector3(),
      );
      if (
        hit &&
        state.pickups.some(
          (q) =>
            q.active &&
            q.cell === Math.round(hit.z) * WIDTH + Math.round(hit.x),
        )
      ) {
        p.copy(hit);
      }
    }
    state.path =
      p && p.x >= 0 && p.x < WIDTH - 0.5 && p.z >= 0 && p.z < HEIGHT - 0.5
        ? route(state.dash?.end ?? state.pos, snap({ x: p.x, z: p.z }))
        : [];
  };
  canvas.onwheel = (e) => change(e.deltaY);
  window.onkeydown = (e) => {
    if (e.repeat) return;
    updateAim();
    const index = ["KeyQ", "KeyW", "KeyE"].indexOf(e.code);
    if (index >= 0) use(index, cursor);
    if (e.code === "KeyT") {
      state.testing = !state.testing;
      state.targets = [];
    }
    if (e.code === "KeyH" && !state.testing) heal();
    if (state.testing) {
      const kind =
        e.code === "Digit4"
          ? "Medkit"
          : foxSlots[["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code)];
      if (kind) {
        const p = spawn(kind);
        if (p) {
          state.path = route(state.dash?.end ?? state.pos, point(p.cell));
          state.locked = true;
        }
      }
      if (e.code === "KeyH") hurt(1);
      if (e.code === "KeyG" && clear(state.pos, cursor))
        state.targets = [{ ...cursor, hp: 100 }];
    }
    if (e.code === "KeyR" && mouse) {
      const p = aim(mouse);
      if (p) dash(p);
    }
    if (e.code == "KeyS") state.path = [];
    if (e.code == "Space") Object.assign(focus, state.pos);
    if (e.code == "KeyY") state.locked = !state.locked;
  };
  canvas.onpointermove = (e) => {
    mouse = e;
    if (e.pointerType !== "touch" && !state.locked && e.buttons === 1) {
      focus.x -= e.movementX * 0.02;
      focus.z -= e.movementY * 0.025;
    }
  };
}
