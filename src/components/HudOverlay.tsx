import React from 'react';
import {
  AlertTriangle,
  Anchor,
  Compass,
  Fish,
  Flashlight,
  KeyRound,
  Pause,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { cozyAudio } from '../game/audio';
import { MISSIONS } from '../game/data';
import { GAME_TEXTS, formatText } from '../game/textStore';
import { ActiveModal, GameSnapshot } from '../game/types';

interface HudOverlayProps {
  snap: GameSnapshot;
  onSelectSlot: (idx: number) => void;
  onToggleCamera: () => void;
  onFishAction: () => void;
  onInteract: () => void;
  onOpenModal: (m: ActiveModal) => void;
}

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  snap,
  onSelectSlot,
  onToggleCamera,
  onFishAction,
  onInteract,
  onOpenModal,
}) => {
  const mission = MISSIONS[Math.min(snap.missionStep - 1, MISSIONS.length - 1)];
  const fishCount = snap.fishInventory.reduce((acc, f) => acc + f.count, 0);

  const missionProgressLabel = (() => {
    if (snap.missionStep === 1) {
      return `Joran ${snap.hasFishingRod ? '1/1' : '0/1'} · Ikan ${snap.m1FishCaught}/1 · Jual ${snap.m1FishSold}/1`;
    }
    if (snap.missionStep === 2) {
      return `Perahu Hantu ${snap.m2BoatsFound}/3`;
    }
    if (snap.missionStep === 3) {
      return `Emas Goa ${snap.m3CaveCoins}/5 · Bandit ${snap.m3BanditTraded ? '1/1' : '0/1'}`;
    }
    if (snap.missionStep === 4) {
      return `Walikota ${snap.m4MayorTalked ? '1/1' : '0/1'} · Paper Suci ${snap.hasSacredScroll ? '1/1' : '0/1'}`;
    }
    if (snap.missionStep === 5) {
      return `Stardust ${snap.stardust}/100 · Segel Akar ${snap.m5RunesSolved}/3`;
    }
    return 'Doa Terkabul · Eksplorasi Bebas';
  })();

  const tHud = GAME_TEXTS.ui.hud;
  const hotbarSlots = [
    {
      idx: 0,
      label: tHud.hotbar.rod,
      unlocked: snap.hasFishingRod,
      badge: snap.hasFishingRod ? `Lv${snap.toolLevel}` : null,
      icon: <Fish className="h-5 w-5 text-teal-600" />,
      title: tHud.hotbar.rodTitle,
    },
    {
      idx: 1,
      label: tHud.hotbar.boat,
      unlocked: snap.hasBoatKey,
      badge: snap.isOnBoat ? tHud.hotbar.boatActive : null,
      icon: <KeyRound className="h-5 w-5 text-amber-600" />,
      title: tHud.hotbar.boatTitle,
    },
    {
      idx: 2,
      label: tHud.hotbar.flashlight,
      unlocked: snap.hasFlashlight,
      badge: snap.hasFlashlight
        ? snap.flashlightOn || snap.isInsideCave || snap.isUnderwater
          ? tHud.hotbar.flashlightOn
          : tHud.hotbar.flashlightOff
        : null,
      icon: <Flashlight className="h-5 w-5 text-sky-600" />,
      title: tHud.hotbar.flashlightTitle,
    },
    {
      idx: 3,
      label: tHud.hotbar.diving,
      unlocked: snap.hasDivingTool,
      badge: snap.hasMayorBadge && !snap.hasDivingTool ? 'ID' : null,
      icon: <Anchor className="h-5 w-5 text-cyan-600" />,
      title: tHud.hotbar.divingTitle,
    },
    {
      idx: 4,
      label: tHud.hotbar.fish,
      unlocked: fishCount > 0,
      badge: fishCount > 0 ? `${fishCount}` : null,
      icon: <Fish className="h-5 w-5 text-emerald-600" />,
      title: tHud.hotbar.fishTitle,
    },
    {
      idx: 5,
      label: tHud.hotbar.sacred,
      unlocked: snap.hasSacredScroll || snap.stardust > 0,
      badge: snap.hasSacredScroll ? '1/1' : `${snap.stardust}`,
      icon: <ScrollText className="h-5 w-5 text-indigo-600" />,
      title: tHud.hotbar.sacredTitle,
    },
  ];

  const inSweetSpot =
    Math.abs(snap.fishing.tension - snap.fishing.targetSweetSpot) <=
    snap.fishing.sweetWidth / 2;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* Subtle Non-Intrusive Screen Edge Alert for Low Oxygen / Water Trauma */}
      {snap.traumaAlert && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 95px rgba(220, 38, 38, 0.34)',
          }}
        />
      )}

      {/* Top Row: Clean Frosted Pearl Cards (Zero Muddy Brown) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-2.5">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/80 bg-white/86 px-4 py-3 text-slate-800 shadow-lg">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Compass className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span className="font-semibold text-slate-700">{snap.areaName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {snap.isOnBoat
                  ? tHud.locationBoat
                  : snap.isUnderwater
                    ? tHud.locationUnderwater
                    : snap.isInsideCave
                      ? tHud.locationCave
                      : tHud.locationLand}
              </span>
            </div>
            <h2 className="font-display mt-1 text-base font-bold leading-snug text-slate-900">
              {mission.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{mission.objective}</p>
            <div className="mt-1.5 text-xs font-mono-tabular font-semibold text-teal-700">
              {missionProgressLabel}
            </div>
          </div>

          {snap.canFishHere && snap.fishing.phase === 'idle' && (
            <div className="pointer-events-auto flex flex-col items-start gap-1.5">
              {snap.isEpicSpot && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/95 px-3.5 py-1.5 text-xs font-bold text-amber-800 shadow-md">
                  {tHud.epicSpotBanner}
                </div>
              )}
              <button
                onClick={() => {
                  cozyAudio.playUiClick();
                  onFishAction();
                }}
                className="rounded-xl border border-teal-500/40 bg-teal-600/95 px-4 py-2 text-xs font-semibold text-white shadow-lg hover:bg-teal-500 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
              >
                [F] {snap.fishingZoneLabel ?? tHud.defaultFishBtn}
              </button>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/80 bg-white/88 px-4 py-2.5 text-xs text-slate-700 shadow-lg">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-slate-500">{tHud.stardust}</span>
                <span className="font-mono-tabular font-bold text-amber-600">
                  {snap.stardust}/100
                </span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">{tHud.coin}</span>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {snap.goldCoins}
                </span>
              </div>
              {(snap.isUnderwater || snap.oxygen < 100) && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <div className="flex items-center gap-1.5">
                    <span className={snap.oxygen < 30 ? 'font-bold text-red-600' : 'text-sky-600'}>
                      {tHud.oxygen}
                    </span>
                    <span
                      className={`font-mono-tabular font-bold ${
                        snap.oxygen < 30 ? 'text-red-700' : 'text-sky-700'
                      }`}
                    >
                      {snap.oxygen}%
                    </span>
                  </div>
                </>
              )}
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono-tabular font-medium text-slate-600">
                {formatTimer(snap.elapsedSeconds)}
              </span>
            </div>

            <button
              onClick={() => {
                cozyAudio.playUiClick();
                onOpenModal('pause');
              }}
              title={tHud.pauseTitle}
              className="flex items-center gap-1.5 rounded-2xl border border-white/80 bg-white/88 px-3.5 py-2.5 text-xs font-semibold text-slate-800 shadow-lg hover:bg-white transition-colors cursor-pointer active:scale-95"
            >
              <Pause className="h-3.5 w-3.5 text-teal-600" />
              <span>[Esc]</span>
            </button>
          </div>

          {snap.feedbackDelta && (
            <div
              key={snap.feedbackDelta.id}
              className={`rounded-xl border px-3 py-1 text-xs font-bold shadow-md transition-all duration-150 ${
                snap.feedbackDelta.tone === 'stardust'
                  ? 'border-amber-300 bg-amber-50/95 text-amber-800'
                  : snap.feedbackDelta.tone === 'warning'
                    ? 'border-red-300 bg-red-50/95 text-red-700'
                    : 'border-emerald-300 bg-emerald-50/95 text-emerald-800'
              }`}
            >
              {snap.feedbackDelta.text}
            </div>
          )}

          {snap.traumaAlert && (
            <div className="flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50/95 px-3 py-1.5 text-xs font-bold text-red-700 shadow-md">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
              <span>
                {snap.isUnderwater ? tHud.lowOxygenAlert : tHud.traumaAlert}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Area: Notifications, Fishing Mini-Game, Prompts & Crisp Pearl Hotbar */}
      <div className="flex flex-col items-center justify-end gap-2">
        {snap.toast && (
          <div className="rounded-xl border border-teal-200 bg-white/92 px-4 py-2 text-xs font-semibold text-teal-800 shadow-md">
            {snap.toast}
          </div>
        )}

        {snap.monologue && (
          <div className="max-w-xl rounded-2xl border border-slate-200 bg-white/92 px-5 py-3 text-center text-sm italic text-slate-800 shadow-xl">
            “{snap.monologue}”
          </div>
        )}

        {/* Fishing Reeling / Bite Bar */}
        {snap.fishing.phase !== 'idle' &&
          snap.fishing.phase !== 'caught' &&
          snap.fishing.phase !== 'escaped' && (
            <div className="pointer-events-auto w-80 rounded-2xl border border-slate-200 bg-white/94 px-4 py-3 text-slate-800 shadow-xl">
              {snap.fishing.phase === 'casting' && (
                <div className="text-center text-xs font-medium text-slate-600">
                  {tHud.fishing.casting}
                </div>
              )}
              {snap.fishing.phase === 'waiting' && (
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{tHud.fishing.waiting}</span>
                  <button
                    onClick={onFishAction}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    {tHud.fishing.pullBtn}
                  </button>
                </div>
              )}
              {snap.fishing.phase === 'biting' && (
                <button
                  onClick={() => {
                    cozyAudio.playUiClick();
                    onFishAction();
                  }}
                  className="w-full rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-500 cursor-pointer transition-transform active:scale-95"
                >
                  {tHud.fishing.bitingBtn}
                </button>
              )}
              {snap.fishing.phase === 'reeling' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        inSweetSpot ? 'text-teal-700' : 'text-amber-700'
                      }`}
                    >
                      {inSweetSpot ? tHud.fishing.reelingGood : tHud.fishing.reelingAdjust}
                    </span>
                    <span className="font-mono-tabular font-bold text-teal-700">
                      {Math.round(snap.fishing.progress)}%
                    </span>
                  </div>
                  <div className="relative h-4 w-full overflow-hidden rounded-lg bg-slate-200">
                    <div
                      className={`absolute top-0 bottom-0 border-x transition-colors duration-100 ${
                        inSweetSpot
                          ? 'border-teal-700 bg-teal-400/85'
                          : 'border-teal-600 bg-teal-400/50'
                      }`}
                      style={{
                        left: `${Math.max(0, snap.fishing.targetSweetSpot - snap.fishing.sweetWidth / 2)}%`,
                        width: `${snap.fishing.sweetWidth}%`,
                      }}
                    />
                    <div
                      className={`absolute top-0 bottom-0 w-2.5 rounded shadow transition-colors duration-100 ${
                        inSweetSpot ? 'bg-emerald-600' : 'bg-amber-500'
                      }`}
                      style={{ left: `calc(${snap.fishing.tension}% - 5px)` }}
                    />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full transition-all duration-75 ${
                        inSweetSpot ? 'bg-emerald-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, snap.fishing.progress))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

        {/* Contextual Action Prompt */}
        {snap.interactionPrompt && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => {
                cozyAudio.playUiClick();
                onInteract();
              }}
              className="rounded-xl border border-slate-200 bg-white/92 px-4 py-2 text-xs font-semibold text-slate-800 shadow-lg hover:bg-white whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
            >
              {snap.interactionPrompt}
            </button>
          </div>
        )}

        {/* Crisp Minecraft-style 6-Slot Hotbar + Quick Controls */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5 rounded-2xl border border-white/90 bg-white/85 p-1.5 shadow-xl">
            {hotbarSlots.map((slot) => {
              const selected = snap.selectedSlot === slot.idx;
              return (
                <button
                  key={slot.idx}
                  onClick={() => {
                    cozyAudio.playUiClick();
                    onSelectSlot(slot.idx);
                  }}
                  title={
                    slot.unlocked
                      ? slot.title
                      : formatText(tHud.hotbar.emptySlot, { num: slot.idx + 1 })
                  }
                  className={`relative flex h-13 w-13 flex-col items-center justify-center rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                    selected
                      ? 'border-teal-600 bg-teal-50/95 shadow-sm'
                      : slot.unlocked
                        ? 'border-slate-200/90 bg-slate-50/90 hover:border-slate-300'
                        : 'border-slate-200/60 bg-slate-100/60'
                  }`}
                >
                  <span className="absolute left-1.5 top-0.5 font-mono-tabular text-[9px] font-semibold text-slate-400">
                    {slot.idx + 1}
                  </span>
                  {slot.unlocked && (
                    <>
                      {slot.icon}
                      <span className="mt-0.5 text-[9px] font-semibold text-slate-700">
                        {slot.label}
                      </span>
                      {slot.badge && (
                        <span className="absolute right-1.5 top-0.5 font-mono-tabular text-[9px] font-bold text-teal-700">
                          {slot.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}

            <div className="mx-0.5 h-9 w-px bg-slate-200" />
            <button
              onClick={() => {
                cozyAudio.playUiClick();
                onOpenModal('journal');
              }}
              title={tHud.hotbar.mapBagTitle}
              className="flex h-13 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/90 px-2.5 text-[10px] font-medium text-slate-700 hover:bg-white cursor-pointer active:scale-95"
            >
              <span className="font-mono-tabular font-bold text-teal-700">[Q]</span>
              <span>{tHud.hotbar.mapBagBtn}</span>
            </button>
            <button
              onClick={() => {
                cozyAudio.playUiClick();
                onToggleCamera();
              }}
              title={tHud.hotbar.cameraTitle}
              className="flex h-13 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/90 px-2.5 text-[10px] font-medium text-slate-700 hover:bg-white cursor-pointer active:scale-95"
            >
              <span className="font-mono-tabular font-bold text-sky-700">[Tab]</span>
              <span>{snap.cameraMode === 'third-person' ? '3P' : '1P'}</span>
            </button>
          </div>

          <div className="rounded-xl bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm">
            {tHud.controlsBar}
          </div>
        </div>
      </div>
    </div>
  );
};
