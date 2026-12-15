import React, { useMemo, useState } from 'react';
import { CarFront, FolderSearch, Gauge, KeyRound, Plus, Trash2, X } from 'lucide-react';
import { ArenaController } from '../arena/WrestlingArenaScene';
import {
  DEFAULT_RIG_REFS,
  DEFAULT_SEATS,
  ForwardAxis,
  LOCAL_VEHICLE_SLOT_TEMPLATES,
  VEHICLE_BRAND_FOLDERS,
  VehicleBrand,
  VehicleSpec,
  getRegisteredVehicles,
  registerLocalVehicle,
  unregisterLocalVehicle,
} from '../vehicles/vehicleCatalog';

interface VehicleGarageModalProps {
  open: boolean;
  controller: ArenaController | null;
  onClose: () => void;
  onVehiclesChanged?: (count: number) => void;
}

const VEHICLE_BRANDS: VehicleBrand[] = [
  'Ferrari',
  'Porsche',
  'Bentley',
  'Lamborghini',
  'Rolls-Royce',
  'Mercedes-Benz',
  'BMW',
  'Other',
];

export function VehicleGarageModal({
  open,
  controller,
  onClose,
  onVehiclesChanged,
}: VehicleGarageModalProps) {
  const [vehicles, setVehicles] = useState<VehicleSpec[]>(() => getRegisteredVehicles());
  const [selectedBrand, setSelectedBrand] = useState<'All' | VehicleBrand>('All');
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [spawnNotice, setSpawnNotice] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  // Registration form fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState<VehicleBrand>('Ferrari');
  const [modelPath, setModelPath] = useState('./assets/vehicles/ferrari/custom_car.glb');
  const [scale, setScale] = useState('1');
  const [forwardAxis, setForwardAxis] = useState<ForwardAxis>('+Z');
  const [groundOffset, setGroundOffset] = useState('0');
  const [previewImage, setPreviewImage] = useState('./assets/vehicles/ferrari/preview.png');
  const [audioKey, setAudioKey] = useState('car_engine_idle');
  const [horsepower, setHorsepower] = useState('720');
  const [topSpeedMph, setTopSpeedMph] = useState('205');
  const [wheelFL, setWheelFL] = useState(DEFAULT_RIG_REFS.frontLeftWheel);
  const [wheelFR, setWheelFR] = useState(DEFAULT_RIG_REFS.frontRightWheel);
  const [wheelRL, setWheelRL] = useState(DEFAULT_RIG_REFS.rearLeftWheel);
  const [wheelRR, setWheelRR] = useState(DEFAULT_RIG_REFS.rearRightWheel);
  const [steeringRef, setSteeringRef] = useState(DEFAULT_RIG_REFS.steeringWheel);
  const [doorLRef, setDoorLRef] = useState(DEFAULT_RIG_REFS.leftDoor);
  const [doorRRef, setDoorRRef] = useState(DEFAULT_RIG_REFS.rightDoor);
  const [driverSeatStr, setDriverSeatStr] = useState('-0.36, 0.42, -0.08');
  const [passengerSeatStr, setPassengerSeatStr] = useState('0.36, 0.42, -0.08');
  const [cameraOffsetStr, setCameraOffsetStr] = useState('0, 1.55, -5.2');

  const filtered = useMemo(() => {
    if (selectedBrand === 'All') return vehicles;
    return vehicles.filter((v) => v.brand === selectedBrand);
  }, [vehicles, selectedBrand]);

  if (!open) return null;

  const parseTuple3 = (raw: string, fallback: [number, number, number]): [number, number, number] => {
    const parts = raw.split(',').map((s) => Number(s.trim()));
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      return [parts[0], parts[1], parts[2]];
    }
    return fallback;
  };

  const handleScanLocalSlots = async () => {
    if (!controller || scanning) return;
    setScanning(true);
    setScanStatus('Scanning ./assets/vehicles/ template paths...');
    let foundCount = 0;

    for (const tpl of LOCAL_VEHICLE_SLOT_TEMPLATES) {
      const loaded = await controller.assetManager.models.loadVehicleModelByPath(
        tpl.id,
        tpl.name,
        tpl.modelPath,
        tpl.scale,
        0,
      );
      if (loaded) {
        const next = registerLocalVehicle(tpl);
        setVehicles(next);
        onVehiclesChanged?.(next.length);
        foundCount += 1;
      }
    }

    setScanning(false);
    setScanStatus(
      foundCount > 0
        ? `Registered ${foundCount} local vehicle model(s) found on disk.`
        : '0 local vehicle files found in ./assets/vehicles/ yet. Place .glb/.fbx files and scan again or register a custom path.',
    );
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPath = modelPath.trim();
    if (!cleanName || !cleanPath) return;

    const id = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `vehicle_${Date.now()}`;

    const hp = Math.max(80, Number(horsepower) || 600);
    const mph = Math.max(60, Number(topSpeedMph) || 180);

    const spec: VehicleSpec = {
      id,
      brand,
      name: cleanName,
      categoryLabel: 'Local Custom Vehicle',
      modelPath: cleanPath,
      scale: Math.max(0.01, Number(scale) || 1),
      forwardAxis,
      groundOffset: Number(groundOffset) || 0,
      previewImage: previewImage.trim() || `${VEHICLE_BRAND_FOLDERS[brand]}preview.png`,
      audioKey: audioKey.trim() || 'car_engine_idle',
      cameraOffset: parseTuple3(cameraOffsetStr, [0, 1.55, -5.2]),
      dimensions: {
        length: 4.7,
        width: 1.95,
        height: 1.35,
        wheelbase: 2.75,
        trackWidth: 1.65,
        wheelRadius: 0.35,
        groundClearance: 0.14,
      },
      rigRefs: {
        frontLeftWheel: wheelFL.trim(),
        frontRightWheel: wheelFR.trim(),
        rearLeftWheel: wheelRL.trim(),
        rearRightWheel: wheelRR.trim(),
        steeringWheel: steeringRef.trim(),
        leftDoor: doorLRef.trim(),
        rightDoor: doorRRef.trim(),
      },
      seats: {
        driver: parseTuple3(driverSeatStr, DEFAULT_SEATS.driver),
        passenger: parseTuple3(passengerSeatStr, DEFAULT_SEATS.passenger),
        exitOffset: DEFAULT_SEATS.exitOffset,
      },
      stats: {
        horsepower: hp,
        topSpeedMph: mph,
        maxSpeedUnits: Math.max(16, Math.round((mph / 7.2) * 10) / 10),
        acceleration: Math.max(9, Math.round((hp / 52) * 10) / 10),
        handling: 2.9,
      },
      isCustomRegistered: true,
    };

    const next = registerLocalVehicle(spec);
    setVehicles(next);
    onVehiclesChanged?.(next.length);
    setShowRegisterForm(false);
    setName('');
    setSpawnNotice(`Registered "${spec.name}" at ${spec.modelPath}.`);
  };

  const handleRemove = (id: string) => {
    const next = unregisterLocalVehicle(id);
    setVehicles(next);
    onVehiclesChanged?.(next.length);
    if (controller?.worldManager.selectedVehicleId === id) {
      controller.worldManager.selectedVehicleId = next[0]?.id ?? null;
    }
  };

  const handleSpawn = async (spec: VehicleSpec, autoDrive: boolean) => {
    if (!controller) return;
    setSpawnNotice(null);

    if (!controller.story.active || controller.combat.phase === 'inspector') {
      controller.story.active = true;
      await controller.story.travelToWorldZone('parking_streets', false);
    }

    const pos =
      controller.combat.player?.position.clone() ??
      controller.worldManager.activeExternal?.defaultSpawn.clone();
    if (!pos) return;

    const ok = await controller.worldManager.spawnSelectedVehicleAtPlayer(spec.id, 0, pos, autoDrive);
    if (!ok) {
      setSpawnNotice(
        `Model file not found at "${spec.modelPath}". No substitute car was generated.`,
      );
      return;
    }

    if (autoDrive && controller.combat.player) {
      controller.combat.player.setAction('drive', 999);
    }
    controller.story.emitSnapshot();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <CarFront className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Local Vehicle Garage ({vehicles.length} Registered)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleScanLocalSlots()}
              disabled={scanning}
              className="flex items-center gap-1.5 px-3 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderSearch className="w-3.5 h-3.5" />
              {scanning ? 'Scanning...' : 'Scan Local Folder'}
            </button>
            <button
              type="button"
              onClick={() => setShowRegisterForm((v) => !v)}
              className="flex items-center gap-1 px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {showRegisterForm ? 'Back to Garage' : 'Register Local Vehicle'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(scanStatus || spawnNotice) && (
          <div className="border-b border-slate-800 bg-slate-950 px-5 py-2 text-xs text-amber-300">
            {spawnNotice ?? scanStatus}
          </div>
        )}

        {showRegisterForm ? (
          <form onSubmit={handleRegisterSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
            <div className="text-[11px] text-slate-400">
              Register a local <code className="text-emerald-300">.glb</code> /{' '}
              <code className="text-emerald-300">.gltf</code> /{' '}
              <code className="text-emerald-300">.fbx</code> vehicle inside{' '}
              <code className="text-emerald-300">./assets/vehicles/</code>. Vehicles render only when the local model file is present.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Vehicle Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ferrari 296 GTB"
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Brand Directory</label>
                <select
                  value={brand}
                  onChange={(e) => {
                    const nextBrand = e.target.value as VehicleBrand;
                    setBrand(nextBrand);
                    setModelPath(`${VEHICLE_BRAND_FOLDERS[nextBrand]}vehicle.glb`);
                    setPreviewImage(`${VEHICLE_BRAND_FOLDERS[nextBrand]}preview.png`);
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-white"
                >
                  {VEHICLE_BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Local Model Path *</label>
                <input
                  required
                  value={modelPath}
                  onChange={(e) => setModelPath(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-emerald-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Scale</label>
                <input
                  value={scale}
                  onChange={(e) => setScale(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Forward Axis</label>
                <select
                  value={forwardAxis}
                  onChange={(e) => setForwardAxis(e.target.value as ForwardAxis)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                >
                  <option value="+Z">+Z</option>
                  <option value="-Z">-Z</option>
                  <option value="+X">+X</option>
                  <option value="-X">-X</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Ground Offset</label>
                <input
                  value={groundOffset}
                  onChange={(e) => setGroundOffset(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Horsepower</label>
                <input
                  value={horsepower}
                  onChange={(e) => setHorsepower(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Top Speed MPH</label>
                <input
                  value={topSpeedMph}
                  onChange={(e) => setTopSpeedMph(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">FL Wheel Node</label>
                <input
                  value={wheelFL}
                  onChange={(e) => setWheelFL(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">FR Wheel Node</label>
                <input
                  value={wheelFR}
                  onChange={(e) => setWheelFR(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">RL Wheel Node</label>
                <input
                  value={wheelRL}
                  onChange={(e) => setWheelRL(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">RR Wheel Node</label>
                <input
                  value={wheelRR}
                  onChange={(e) => setWheelRR(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Steering Wheel Node</label>
                <input
                  value={steeringRef}
                  onChange={(e) => setSteeringRef(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Left Door Node</label>
                <input
                  value={doorLRef}
                  onChange={(e) => setDoorLRef(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Right Door Node</label>
                <input
                  value={doorRRef}
                  onChange={(e) => setDoorRRef(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Driver Seat (x, y, z)</label>
                <input
                  value={driverSeatStr}
                  onChange={(e) => setDriverSeatStr(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Passenger Seat (x, y, z)</label>
                <input
                  value={passengerSeatStr}
                  onChange={(e) => setPassengerSeatStr(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Camera Offset (x, y, z)</label>
                <input
                  value={cameraOffsetStr}
                  onChange={(e) => setCameraOffsetStr(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Preview Image Path</label>
                <input
                  value={previewImage}
                  onChange={(e) => setPreviewImage(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Engine Audio Key</label>
                <input
                  value={audioKey}
                  onChange={(e) => setAudioKey(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowRegisterForm(false)}
                className="px-4 py-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 font-bold text-slate-950 cursor-pointer"
              >
                Save Vehicle to Registry
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 border-b border-slate-800 px-5 py-2.5 bg-slate-950/60">
              <button
                type="button"
                onClick={() => setSelectedBrand('All')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedBrand === 'All'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                All ({vehicles.length})
              </button>
              {VEHICLE_BRANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(b)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedBrand === b
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {filtered.length === 0 ? (
                <div className="rounded border border-slate-800 bg-slate-900/70 p-6 text-center space-y-3">
                  <CarFront className="w-8 h-8 text-slate-500 mx-auto" />
                  <div className="text-sm font-bold text-white">
                    No Local Vehicle Models Installed
                  </div>
                  <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
                    Built-in procedural cars have been removed. Place your real{' '}
                    <code className="text-emerald-300">.glb</code> /{' '}
                    <code className="text-emerald-300">.gltf</code> /{' '}
                    <code className="text-emerald-300">.fbx</code> vehicle assets inside{' '}
                    <code className="text-emerald-300">./assets/vehicles/&lt;brand&gt;/</code> and click{' '}
                    <strong className="text-slate-200">Scan Local Folder</strong> or{' '}
                    <strong className="text-slate-200">Register Local Vehicle</strong>.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] font-mono text-slate-400 text-left max-w-2xl mx-auto pt-2">
                    {Object.entries(VEHICLE_BRAND_FOLDERS).map(([b, dir]) => (
                      <div key={b} className="rounded bg-slate-950 border border-slate-800 px-2 py-1 truncate">
                        {dir}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filtered.map((spec) => (
                    <div
                      key={spec.id}
                      className="rounded border border-slate-800 bg-slate-900/90 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            {spec.brand} · {spec.forwardAxis}
                          </span>
                          <button
                            type="button"
                            title="Remove from registry"
                            onClick={() => handleRemove(spec.id)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">{spec.name}</div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-300 mt-1.5 tabular-nums">
                          <span className="flex items-center gap-1">
                            <Gauge className="w-3 h-3 text-sky-400" />
                            {spec.stats.topSpeedMph} MPH
                          </span>
                          <span>{spec.stats.horsepower} HP</span>
                          <span>×{spec.scale}</span>
                        </div>
                        <div className="text-[10px] font-mono text-emerald-300/80 truncate mt-1">
                          {spec.modelPath}
                        </div>
                      </div>

                      <div className="flex gap-1.5 pt-2 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => void handleSpawn(spec, false)}
                          className="flex-1 py-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
                        >
                          Park Outside
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSpawn(spec, true)}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-[11px] font-bold text-slate-950 cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          Drive Now
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
