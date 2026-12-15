import { THREE } from '../engine';

export type CameraPresetId =
  | 'broadcast'
  | 'hardcam'
  | 'ringClose'
  | 'stageView'
  | 'ringsideDesk'
  | 'overhead';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'broadcast',
    label: 'Broadcast',
    position: new THREE.Vector3(7.4, 5.2, 9.6),
    target: new THREE.Vector3(-0.2, 2.2, -4.8),
    fov: 48,
  },
  {
    id: 'hardcam',
    label: 'Hard-Cam',
    position: new THREE.Vector3(-12.2, 5.6, 0.2),
    target: new THREE.Vector3(0.5, 1.8, -2.8),
    fov: 46,
  },
  {
    id: 'ringClose',
    label: 'Ring & Steps',
    position: new THREE.Vector3(-5.9, 2.65, 5.5),
    target: new THREE.Vector3(-1.4, 1.35, 1.4),
    fov: 44,
  },
  {
    id: 'stageView',
    label: 'Stage & Tron',
    position: new THREE.Vector3(0, 2.4, -4.2),
    target: new THREE.Vector3(0, 4.9, -25.0),
    fov: 50,
  },
  {
    id: 'ringsideDesk',
    label: 'Commentary',
    position: new THREE.Vector3(2.3, 2.35, -1.6),
    target: new THREE.Vector3(5.35, 0.88, -4.4),
    fov: 44,
  },
  {
    id: 'overhead',
    label: 'Stadium',
    position: new THREE.Vector3(16.0, 13.8, 16.5),
    target: new THREE.Vector3(0, 2.0, -5.2),
    fov: 52,
  },
];

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0];
}
