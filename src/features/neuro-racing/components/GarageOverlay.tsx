"use client";

import React, { useState } from "react";
import { ArrowLeft, Check, Lock, Play, Wrench, Palette, Sun } from "lucide-react";
import {
  DEFAULT_UPGRADES,
  UPGRADE_LABELS,
  type BodyKitStyle,
  type GarageLightingPreset,
  type LiveryStyle,
  type PlayerSaveData,
  type SpoilerStyle,
  type UpgradeKey,
  type VehicleCustomization,
  type WheelStyle,
} from "../types";
import {
  ACCENT_SWATCHES,
  computeEffectiveSpecs,
  getVehicleById,
  PAINT_SWATCHES,
  VEHICLE_CATALOG,
} from "../data/vehicles";
import { createDefaultCustomization } from "../utils/saveSystem";

interface GarageOverlayProps {
  save: PlayerSaveData;
  lighting: GarageLightingPreset;
  onBack: () => void;
  onDriveNow: () => void;
  onLightingChange: (preset: GarageLightingPreset) => void;
  onSelectVehicle: (id: string) => void;
  onBuyVehicle: (id: string, price: number) => void;
  onUpdateCustom: (vehicleId: string, patch: Partial<VehicleCustomization>) => void;
  onUpgrade: (vehicleId: string, key: UpgradeKey, cost: number) => void;
}

export function GarageOverlay({
  save,
  lighting,
  onBack,
  onDriveNow,
  onLightingChange,
  onSelectVehicle,
  onBuyVehicle,
  onUpdateCustom,
  onUpgrade,
}: GarageOverlayProps) {
  const [tab, setTab] = useState<"visuals" | "upgrades">("visuals");

  const vehicle = getVehicleById(save.selectedVehicleId);
  const unlocked = save.unlockedVehicleIds.includes(vehicle.id);
  const custom =
    save.customizations[vehicle.id] ?? createDefaultCustomization(vehicle.id);
  const upgrades = save.upgrades[vehicle.id] ?? { ...DEFAULT_UPGRADES };
  const eff = computeEffectiveSpecs(vehicle.specs, upgrades);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 select-none">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/12 bg-[#070a12]/90 px-3.5 py-2.5 shadow-xl">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/8 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Menu
          </button>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
              {vehicle.manufacturer} · {vehicle.classType}
            </div>
            <h1 className="text-lg font-bold tracking-wide text-white leading-none">
              {vehicle.name}
            </h1>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="rounded-lg border border-amber-400/35 bg-[#12100a]/90 px-3 py-2 text-xs font-mono font-bold text-amber-300 tabular-nums">
            {save.credits.toLocaleString()} CR
          </div>
          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-white/12 bg-[#070a12]/90 p-1">
            <Sun className="h-3.5 w-3.5 text-slate-400 ml-1.5 mr-0.5" />
            {(["showroom", "neon", "daylight", "sunset"] as GarageLightingPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onLightingChange(p)}
                className={`rounded px-2 py-1 text-[10px] uppercase font-medium transition-colors ${
                  lighting === p
                    ? "bg-cyan-500/25 text-cyan-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Dock (keeps center 3D showroom car unobstructed!) */}
      <div className="pointer-events-auto mx-auto w-full max-w-5xl rounded-2xl border border-white/12 bg-[#070a12]/92 p-3.5 shadow-2xl space-y-3">
        {/* Car Strip + Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {VEHICLE_CATALOG.map((v) => {
              const isSel = v.id === vehicle.id;
              const isOwn = save.unlockedVehicleIds.includes(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVehicle(v.id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    isSel
                      ? "border-cyan-400 bg-cyan-500/18 text-white"
                      : "border-white/10 bg-white/4 text-slate-300 hover:bg-white/8"
                  }`}
                >
                  {!isOwn && <Lock className="h-3 w-3 text-amber-400" />}
                  <span className="font-medium">{v.name}</span>
                  <span className="text-[10px] uppercase text-slate-400">{v.classType}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono text-slate-300 mr-2">
              <span>{eff.maxSpeedKmh} km/h</span>
              <span className="text-cyan-300">{eff.horsepower} hp</span>
              <span className="text-amber-300">{eff.massKg} kg</span>
            </div>
            {unlocked ? (
              <button
                type="button"
                onClick={onDriveNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#060910] hover:bg-cyan-300 transition-colors"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Race This Car
              </button>
            ) : (
              <button
                type="button"
                disabled={save.credits < vehicle.price}
                onClick={() => onBuyVehicle(vehicle.id, vehicle.price)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0f0c05] hover:bg-amber-300 disabled:opacity-40 transition-colors"
              >
                Buy {vehicle.price.toLocaleString()} CR
              </button>
            )}
          </div>
        </div>

        {/* Customization / Upgrade Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("visuals")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              tab === "visuals"
                ? "bg-white/12 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-cyan-400" />
            Styling & Aero
          </button>
          <button
            type="button"
            onClick={() => setTab("upgrades")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              tab === "upgrades"
                ? "bg-white/12 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Wrench className="h-3.5 w-3.5 text-amber-400" />
            Performance Upgrades
          </button>
        </div>

        {tab === "visuals" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {/* Paint & Finish */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Paint & Finish
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PAINT_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => onUpdateCustom(vehicle.id, { paintColor: sw.hex })}
                    className={`h-6 w-6 rounded-full border-2 transition ${
                      custom.paintColor === sw.hex
                        ? "border-white scale-110"
                        : "border-white/20"
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
              <div className="flex gap-1 pt-1">
                {(["metallic", "pearl", "matte"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onUpdateCustom(vehicle.id, { finish: f })}
                    className={`rounded border px-2 py-0.5 text-[10px] uppercase ${
                      custom.finish === f
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                        : "border-white/10 text-slate-400"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Wheels & Spoiler */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Wheels & Spoiler
              </div>
              <div className="flex flex-wrap gap-1">
                {(["split5", "turbine", "mesh", "aero"] as WheelStyle[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onUpdateCustom(vehicle.id, { wheelStyle: w })}
                    className={`rounded border px-2 py-1 text-[10px] uppercase ${
                      custom.wheelStyle === w
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                        : "border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {(["none", "ducktail", "gt", "swan"] as SpoilerStyle[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onUpdateCustom(vehicle.id, { spoilerStyle: s })}
                    className={`rounded border px-2 py-1 text-[10px] uppercase ${
                      custom.spoilerStyle === s
                        ? "border-amber-400 bg-amber-500/20 text-amber-100"
                        : "border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Body Kit, Livery & Accent */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Body Kit & Livery
              </div>
              <div className="flex flex-wrap gap-1">
                {(["stock", "sport", "widebody"] as BodyKitStyle[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => onUpdateCustom(vehicle.id, { bodyKit: b })}
                    className={`rounded border px-2 py-1 text-[10px] uppercase ${
                      custom.bodyKit === b
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                        : "border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 pt-0.5">
                {(["clean", "stripe", "dual", "racing"] as LiveryStyle[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onUpdateCustom(vehicle.id, { livery: l })}
                    className={`rounded border px-1.5 py-0.5 text-[10px] uppercase ${
                      custom.livery === l
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                        : "border-white/10 text-slate-400"
                    }`}
                  >
                    {l}
                  </button>
                ))}
                <div className="ml-1 flex gap-1">
                  {ACCENT_SWATCHES.slice(0, 4).map((ac) => (
                    <button
                      key={ac}
                      type="button"
                      onClick={() => onUpdateCustom(vehicle.id, { accentColor: ac })}
                      className={`h-4 w-4 rounded-full border ${
                        custom.accentColor === ac ? "border-white" : "border-white/25"
                      }`}
                      style={{ backgroundColor: ac }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
            {(Object.keys(UPGRADE_LABELS) as UpgradeKey[]).map((key) => {
              const lvl = upgrades[key] ?? 0;
              const info = UPGRADE_LABELS[key];
              const cost = Math.round(info.baseCost * Math.pow(1.45, lvl));
              const maxed = lvl >= 5;
              const canBuy = unlocked && !maxed && save.credits >= cost;
              return (
                <div
                  key={key}
                  className="rounded-lg border border-white/10 bg-[#0d121d] p-2 flex flex-col justify-between gap-1.5"
                >
                  <div>
                    <div className="font-semibold text-white truncate">{info.label}</div>
                    <div className="mt-1 flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((pip) => (
                        <span
                          key={pip}
                          className={`h-1 flex-1 rounded-full ${
                            pip <= lvl ? "bg-cyan-400" : "bg-white/12"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onUpgrade(vehicle.id, key, cost)}
                    className="w-full rounded border border-white/12 bg-white/5 py-1 text-[10px] font-mono font-semibold text-amber-200 hover:bg-amber-400/20 disabled:opacity-40 transition-colors"
                  >
                    {maxed ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <Check className="h-3 w-3" /> MAX
                      </span>
                    ) : (
                      `${cost.toLocaleString()} CR`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
