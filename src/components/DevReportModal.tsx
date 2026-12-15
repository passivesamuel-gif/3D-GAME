import React from 'react';
import { CheckCircle2, FileText, FolderTree, X } from 'lucide-react';
import { BACKSTAGE_ROOMS } from '../backstage/buildBackstage';
import { getRegisteredVehicles } from '../vehicles/vehicleCatalog';
import { WORLD_LOCATIONS } from '../world/WorldManager';

interface DevReportModalProps {
  open: boolean;
  onClose: () => void;
}

export function DevReportModal({ open, onClose }: DevReportModalProps) {
  if (!open) return null;
  const registeredVehicles = getRegisteredVehicles();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              APEX Wrestling World &amp; Vehicle Architecture Report
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto text-xs leading-relaxed">
          <section className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              1. Core Systems Implemented
            </h3>
            <ul className="space-y-1 text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Connected World Streaming (WorldManager):</strong> Lazily builds &amp; disposes external zones while preserving the intact Arena Stadium, Ring, 9:16 Titantron, Crowd, Weapons, and Backstage state.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Story Engine, Memory &amp; Cinematics:</strong> 12-trait superstar psychology, 8-axis relationships, autonomous NPC schedules, backstage brawl intervention, phone messaging, multi-stage missions, and playable APEX Story Creator episodes.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Local-Model Vehicle Loading &amp; 4 Cameras:</strong> Zero built-in procedural cars. Register real <code className="text-emerald-300">.glb</code>/<code className="text-emerald-300">.gltf</code>/<code className="text-emerald-300">.fbx</code> vehicle assets inside <code className="text-emerald-300">./assets/vehicles/</code> with full wheel/door/steering/seat bindings and 4 driving cameras.
                </span>
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              2. Connected Environments ({WORLD_LOCATIONS.length} Zones · {BACKSTAGE_ROOMS.length} Backstage Rooms)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {WORLD_LOCATIONS.map((loc) => (
                <div key={loc.id} className="rounded border border-slate-800 bg-slate-900 p-2.5">
                  <div className="font-bold text-white">{loc.name}</div>
                  <div className="text-[11px] text-slate-400">{loc.subtitle}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              3. Registered Local Vehicles ({registeredVehicles.length} Installed)
            </h3>
            {registeredVehicles.length === 0 ? (
              <div className="rounded bg-slate-900/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-400">
                0 local vehicle files registered. Open Garage to scan <code className="text-emerald-300">./assets/vehicles/</code> or register custom vehicle models.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                {registeredVehicles.map((v) => (
                  <div key={v.id} className="rounded bg-slate-900/80 border border-slate-800 px-2 py-1 text-slate-200 truncate">
                    {v.name}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <FolderTree className="w-3.5 h-3.5" />
              4. Offline Relative Asset Directories
            </h3>
            <div className="rounded border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300 space-y-1">
              <div>./assets/characters/ &nbsp; (FBX / GLB wrestler &amp; NPC models)</div>
              <div>./assets/animations/ &nbsp; (idle, walk, sit_idle, phone_call, door_open, training_workout, drive_idle)</div>
              <div>./assets/vehicles/&lt;brand&gt;/ &nbsp; (local GLB / GLTF / FBX vehicle models — zero procedural fallback)</div>
              <div>./assets/environments/&lt;area&gt;/ &nbsp; (backstage, locker_rooms, offices, medical, training, parking, streets)</div>
              <div>./assets/props/ · ./assets/audio/ · ./assets/textures/ · ./assets/logos/ · ./assets/cinematics/</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
