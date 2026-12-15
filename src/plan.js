// Where everything stands in the yard, in metres. You start at the origin facing -z, with the bench in front of you.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
export const BENCH = { c: V(0, .78, -.58), w: 1.2, d: .52 };                 // the top of the work bench
export const TURN = V(0, .78, -.48);                                          // the turntable, where the figure is made
export const TRAY = V(-.34, .78, -.52);                                       // the tray of wax pieces
export const CORES = V(.29, .78, -.71);                                       // the two clay cores to choose from
export const SLIP = V(.46, .78, -.42);                                        // a pot of clay slip
export const HEAP = V(.5, .78, -.76);                                        // a heap of coarse clay
export const HEARTH = V(2.1, 0, -2.0);                                        // the middle of the hearth, on the ground
export const GRATE = V(2.1, .62, -2.0);                                       // the iron grate over the fire
export const SAND = V(2.72, .62, -1.45);                                      // the top of the sand bed beside it
export const BELLOWS = V(1.42, .74, -1.62);
export const CRUCIBLE = V(1.88, .30, -1.80);                                  // sitting in the coals
// where you stand for each part of the work (feet, and the way you face), and how the camera frames it on a screen
export const STATION = {
  bench: { p: V(0, 0, 0), yaw: 0, eye: V(0, 1.2, -.04), look: V(.02, .86, -.52), fov: 46 },
  fire: { p: V(2.12, 0, -.82), yaw: 0, eye: V(1.95, 1.3, -1.0), look: V(2.06, .62, -1.95), fov: 50 },
  pour: { p: V(2.32, 0, -.62), yaw: .45, eye: V(2.42, 1.22, -.78), look: V(2.58, .68, -1.5), fov: 50 },
};
// on a screen some steps need the camera to lean a little to show what you need
export const VIEW = { dip: { eye: V(.16, 1.22, .03), look: V(.22, .9, -.48), fov: 46 } };
