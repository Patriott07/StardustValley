import React from 'react';
import {
  AlertTriangle,
  Anchor,
  ChevronDown,
  ChevronUp,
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
import { ActiveModal, FishRarity, GameSnapshot } from '../game/types';

function getCatchCardClasses(rarity: FishRarity): {
  card: string;
  badge: string;
} {
  switch (rarity) {
    case 'Legendaris':
      return {
        card: 'border-amber-400 bg-gradient-to-r from-amber-50/96 via-yellow-50/96 to-orange-50/96 text-amber-950 shadow-xl shadow-amber-300/60 ring-2 ring-amber-400/70',
        badge: 'bg-amber-400/35 text-amber-900 border-amber-400/80',
      };
    case 'Epik':
      return {
        card: 'border-purple-400 bg-gradient-to-r from-purple-50/96 to-fuchsia-50/96 text-purple-950 shadow-xl shadow-purple-300/55 ring-2 ring-purple-400/60',
        badge: 'bg-purple-500/20 text-purple-900 border-purple-400/70',
      };
    case 'Langka':
      return {
        card: 'border-sky-400 bg-gradient-to-r from-sky-50/96 to-cyan-50/96 text-sky-950 shadow-lg shadow-sky-200/60 ring-1 ring-sky-400/50',
        badge: 'bg-sky-500/15 text-sky-800 border-sky-300',
      };
    default:
      return {
        card: 'border-emerald-200 bg-white/94 text-slate-800 shadow-slate-200/50',
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
  }
}

interface HudOverlayProps {
  snap: GameSnapshot;
  hudInfoOpen: boolean;
  onToggleHudInfo: () => void;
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
  hudInfoOpen,
  onToggleHudInfo,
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
      unlocked: snap.hasSacredScroll,
      badge: snap.hasSacredScroll ? '1/1' : null,
      icon: <ScrollText className="h-5 w-5 text-indigo-600" />,
      title: tHud.hotbar.sacredTitle,
    },
  ];

  const inSweetSpot =
    Math.abs(snap.fishing.tension - snap.fishing.targetSweetSpot) <=
    snap.fishing.sweetWidth / 2;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 pb-2.5">
      {/* Subtle Non-Intrusive Screen Edge Alert for Low Oxygen / Water Trauma */}
      {snap.traumaAlert && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 95px rgba(220, 38, 38, 0.34)',
          }}
        />
      )}

      {/* Brief Flash Vignette on Catch (White / Sky / Purple / Gold) or Chest Open */}
      {snap.flashVignette && (
        <div
          key={snap.flashVignette.id}
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
          style={{
            boxShadow:
              snap.flashVignette.color === 'gold'
                ? 'inset 0 0 155px rgba(251, 191, 36, 0.72)'
                : snap.flashVignette.color === 'purple'
                  ? 'inset 0 0 140px rgba(168, 85, 247, 0.62)'
                  : snap.flashVignette.color === 'sky'
                    ? 'inset 0 0 125px rgba(56, 189, 248, 0.56)'
                    : 'inset 0 0 115px rgba(255, 255, 255, 0.64)',
          }}
        />
      )}

      {/* Floating [F] Fishing Prompt Next to Andy ONLY when standing still */}
      {snap.canFishHere &&
        !snap.isPlayerMoving &&
        snap.fishing.phase === 'idle' &&
        snap.playerScreenPos && (
          <button
            onClick={() => {
              cozyAudio.playUiClick();
              onFishAction();
            }}
            style={{
              left: `${snap.playerScreenPos.x}%`,
              top: `${snap.playerScreenPos.y}%`,
            }}
            className={`pointer-events-auto fixed z-20 -translate-y-1/2 ${
              snap.cameraMode === 'first-person' ? '-translate-x-1/2' : ''
            } rounded-xl border border-teal-400/50 bg-teal-600/95 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg hover:bg-teal-500 whitespace-nowrap cursor-pointer active:scale-95`}
          >
            [F] {snap.fishingZoneLabel ?? tHud.defaultFishBtn}
          </button>
        )}

      {/* Top Row: Clean Frosted Pearl Cards (Zero Muddy Brown) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          <button
            onClick={() => {
              cozyAudio.playUiClick();
              onToggleHudInfo();
            }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/80 bg-white/88 px-3.5 py-2 text-xs text-slate-800 shadow-lg hover:bg-white transition-colors cursor-pointer active:scale-95"
          >
            <Compass className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            <span className="font-semibold text-slate-800">{snap.areaName}</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-slate-500">
              {snap.isOnBoat
                ? tHud.locationBoat
                : snap.isUnderwater
                  ? tHud.locationUnderwater
                  : snap.isInsideCave
                    ? tHud.locationCave
                    : tHud.locationLand}
            </span>
            <span className="mx-0.5 h-3.5 w-px bg-slate-200" />
            <span className="font-mono-tabular font-bold text-teal-700">
              {hudInfoOpen ? tHud.infoCloseGuide : tHud.infoOpenGuide}
            </span>
            {hudInfoOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            )}
          </button>

          {!hudInfoOpen && (snap.activeMeteor || snap.activeFrenzy) && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {snap.activeMeteor && (
                <button
                  onClick={() => {
                    cozyAudio.playUiClick();
                    onToggleHudInfo();
                  }}
                  title={tHud.meteorEvent}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-300/90 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-amber-800 shadow-sm hover:bg-white cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span className="font-mono-tabular">
                    {formatTimer(snap.activeMeteor.secondsLeft)}
                  </span>
                </button>
              )}
              {snap.activeFrenzy && (
                <button
                  onClick={() => {
                    cozyAudio.playUiClick();
                    onToggleHudInfo();
                  }}
                  title={tHud.frenzyEvent}
                  className="flex items-center gap-1.5 rounded-xl border border-yellow-300/90 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-yellow-800 shadow-sm hover:bg-white cursor-pointer"
                >
                  <Fish className="h-3 w-3 text-yellow-600" />
                  <span className="font-mono-tabular">
                    {formatTimer(snap.activeFrenzy.secondsLeft)}
                  </span>
                </button>
              )}
            </div>
          )}

          {hudInfoOpen && (
            <>
              <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/80 bg-white/86 px-4 py-3 text-slate-800 shadow-lg">
                <h2 className="font-display text-base font-bold leading-snug text-slate-900">
                  {mission.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{mission.objective}</p>
                <div className="mt-1.5 text-xs font-mono-tabular font-semibold text-teal-700">
                  {missionProgressLabel}
                </div>
              </div>

              {snap.activeMeteor && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-300/90 bg-white/90 px-3 py-1.5 text-xs text-slate-800 shadow-md">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span className="font-semibold text-amber-800">{tHud.meteorEvent}</span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="text-slate-600">{snap.activeMeteor.areaName}</span>
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {snap.activeMeteor.distanceMeters}m
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-amber-700">
                    {formatTimer(snap.activeMeteor.secondsLeft)}
                  </span>
                </div>
              )}

              {snap.activeFrenzy && (
                <div className="flex items-center gap-2 rounded-xl border border-yellow-300/90 bg-white/90 px-3 py-1.5 text-xs text-slate-800 shadow-md">
                  <Fish className="h-3.5 w-3.5 shrink-0 text-yellow-600" />
                  <span className="font-semibold text-yellow-800">{tHud.frenzyEvent}</span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="text-slate-600">{snap.activeFrenzy.areaName}</span>
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {snap.activeFrenzy.distanceMeters}m
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-yellow-700">
                    {formatTimer(snap.activeFrenzy.secondsLeft)}
                  </span>
                </div>
              )}
            </>
          )}

          {snap.canFishHere && snap.isEpicSpot && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/95 px-3.5 py-1.5 text-xs font-bold text-amber-800 shadow-md">
              {tHud.epicSpotBanner}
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

          {snap.catchBanner && (() => {
            const cls = getCatchCardClasses(snap.catchBanner.rarity);
            return (
              <div
                key={snap.catchBanner.id}
                className={`animate-catch-pop flex items-center gap-3 rounded-2xl border px-3.5 py-2 shadow-lg ${cls.card}`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-slate-900/20 shrink-0"
                  style={{ backgroundColor: snap.catchBanner.color }}
                />
                <div className="text-xs leading-tight">
                  <div className="flex items-center gap-2 font-bold">
                    <span>{snap.catchBanner.name}</span>
                    <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${cls.badge}`}>
                      {snap.catchBanner.rarity}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium opacity-85 font-mono-tabular">
                    {snap.catchBanner.weightKg} kg · +{snap.catchBanner.coinValue} Coin
                    {snap.catchBanner.bonusStardust
                      ? ` · +${snap.catchBanner.bonusStardust} Stardust`
                      : ''}
                    {snap.catchBanner.isNew ? ' · Baru!' : ''}
                  </div>
                </div>
              </div>
            );
          })()}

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

        {/* Fishing Charging / Reeling / Bite Bar (60FPS Smooth Zero-Lag Updates) */}
        {snap.fishing.phase !== 'idle' &&
          snap.fishing.phase !== 'caught' &&
          snap.fishing.phase !== 'escaped' && (
            <div className="pointer-events-auto w-80 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 text-slate-800 shadow-xl">
              {snap.fishing.phase === 'charging' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-teal-800">
                    <span>{tHud.fishing.charging}</span>
                    <span className="font-mono-tabular">
                      {Math.round(snap.fishing.castPower * 100)}%
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 via-teal-500 to-amber-400"
                      style={{ width: `${Math.round(snap.fishing.castPower * 100)}%` }}
                    />
                  </div>
                </div>
              )}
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
                  className="w-full rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-500 cursor-pointer active:scale-95"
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
                      className={`absolute top-0 bottom-0 border-x ${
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
                      className={`absolute top-0 bottom-0 w-2.5 rounded shadow ${
                        inSweetSpot ? 'bg-emerald-600' : 'bg-amber-500'
                      }`}
                      style={{ left: `calc(${snap.fishing.tension}% - 5px)` }}
                    />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full ${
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
        </div>
      </div>
    </div>
  );
};
