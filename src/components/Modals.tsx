import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Fish,
  Lock,
  RotateCcw,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import { cozyAudio } from '../game/audio';
import {
  AREAS,
  FISH_SPECIES,
  MAX_TOOL_LEVEL,
  MISSIONS,
  NPC_ORDERS,
  ROD_UPGRADE_COSTS,
} from '../game/data';
import { GAME_TEXTS, formatText } from '../game/textStore';
import {
  ActiveModal,
  CutsceneState,
  DEFAULT_POST_PROCESS_SETTINGS,
  DialogChoice,
  DialogState,
  FishRarity,
  GameSettings,
  GameSnapshot,
  GraphicsQualityPreset,
  PostProcessSettings,
  RewardPopupState,
  RewardVisualType,
} from '../game/types';

function getFishBookCardStyle(rarity: FishRarity, caught: boolean): {
  card: string;
  badge: string;
} {
  if (!caught) {
    return {
      card: 'border-slate-200/80 bg-slate-50/75 opacity-75',
      badge: 'bg-slate-200/70 text-slate-600 border-slate-300',
    };
  }
  switch (rarity) {
    case 'Legendaris':
      return {
        card: 'border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/90 to-orange-50/80 shadow-sm',
        badge: 'bg-amber-400/25 text-amber-900 border-amber-400/70',
      };
    case 'Epik':
      return {
        card: 'border-purple-300 bg-gradient-to-br from-purple-50 to-fuchsia-50/85 shadow-sm',
        badge: 'bg-purple-500/15 text-purple-900 border-purple-400/60',
      };
    case 'Langka':
      return {
        card: 'border-sky-300 bg-gradient-to-br from-sky-50 to-cyan-50/85',
        badge: 'bg-sky-500/15 text-sky-800 border-sky-300',
      };
    default:
      return {
        card: 'border-emerald-200 bg-emerald-50/45',
        badge: 'bg-emerald-100/80 text-emerald-800 border-emerald-200',
      };
  }
}

function renderHighlightedDialogText(text: string): React.ReactNode {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[[') && part.endsWith(']]')) {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-block rounded-md bg-amber-200/85 px-1.5 py-0.5 font-bold text-teal-900 ring-1 ring-amber-400/70"
        >
          {part.slice(2, -2)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface ModalsProps {
  snap: GameSnapshot;
  activeModal: ActiveModal;
  dialog: DialogState | null;
  rewardPopup: RewardPopupState | null;
  cutscene: CutsceneState | null;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onStartGame: () => void;
  onBackToTitle: () => void;
  onCloseModal: () => void;
  onSkipCutscene: () => void;
  onAdvanceDialog: () => void;
  onDialogAction: (action: DialogChoice['action']) => void;
  onSellFish: (speciesId: string, count?: number) => void;
  onSellAllFish: () => void;
  onExchangeCoins: (amount: number) => void;
  onUpgradeRod: () => void;
  onUpgradeOxygenTank: () => void;
  onCompleteWish: (wishText: string) => void;
  onResetGame: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  snap,
  activeModal,
  dialog,
  rewardPopup,
  cutscene,
  settings,
  onUpdateSettings,
  onStartGame,
  onBackToTitle,
  onCloseModal,
  onSkipCutscene,
  onAdvanceDialog,
  onDialogAction,
  onSellFish,
  onSellAllFish,
  onExchangeCoins,
  onUpgradeRod,
  onUpgradeOxygenTank,
  onCompleteWish,
  onResetGame,
}) => {
  const [homeView, setHomeView] = useState<'main' | 'setting' | 'credit' | 'quit'>('main');
  const [pauseView, setPauseView] = useState<'menu' | 'option' | 'mission' | 'control'>('menu');
  const [journalTab, setJournalTab] = useState<'map' | 'fish' | 'orders' | 'lore'>('map');
  const [wishInput, setWishInput] = useState(GAME_TEXTS.meta.defaultWish);
  const tM = GAME_TEXTS.ui.modals;

  // 1. HOME MENU (Play, Setting, Credit, Quit) — Clean Frosted Pearl Design
  if (!snap.started) {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-gradient-to-t from-slate-900/45 via-sky-950/15 to-transparent p-6">
        <div
          className={`w-full rounded-3xl border border-white/85 bg-white/92 p-7 text-slate-800 shadow-2xl transition-all ${
            homeView === 'setting' ? 'max-w-2xl' : 'max-w-lg'
          }`}
        >
          {homeView === 'main' && (
            <div className="text-center">
              <p className="text-xs font-semibold tracking-wide text-teal-700">
                {GAME_TEXTS.meta.subtitle}
              </p>
              <h1 className="font-display mt-2 text-4xl font-bold text-slate-900">
                {GAME_TEXTS.meta.title}
              </h1>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                {GAME_TEXTS.meta.homeIntro}
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  onClick={onStartGame}
                  className="w-full rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-500 transition-colors cursor-pointer shadow-sm"
                >
                  {tM.home.playBtn}
                </button>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    onClick={() => setHomeView('setting')}
                    className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {tM.home.settingBtn}
                  </button>
                  <button
                    onClick={() => setHomeView('credit')}
                    className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {tM.home.creditBtn}
                  </button>
                  <button
                    onClick={() => setHomeView('quit')}
                    className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    {tM.home.quitBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {homeView === 'setting' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {tM.home.settingBtn}
                </h2>
                <button
                  onClick={() => setHomeView('main')}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.home.backBtn}
                </button>
              </div>
              <SettingsForm settings={settings} onChange={onUpdateSettings} />
            </div>
          )}

          {homeView === 'credit' && (
            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {tM.home.creditTitle}
                </h2>
                <button
                  onClick={() => setHomeView('main')}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.home.backBtn}
                </button>
              </div>
              <p>{tM.home.creditLine1}</p>
              <p>
                <strong className="text-teal-700">{tM.home.creditLine2Label}</strong>{' '}
                {tM.home.creditLine2Body}
              </p>
              <p>
                <strong className="text-sky-700">{tM.home.creditLine3Label}</strong>{' '}
                {tM.home.creditLine3Body}
              </p>
            </div>
          )}

          {homeView === 'quit' && (
            <div className="text-center space-y-4 py-2">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {tM.home.quitTitle}
              </h2>
              <p className="text-xs text-slate-600">{tM.home.quitBody}</p>
              <button
                onClick={() => setHomeView('main')}
                className="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-teal-500 cursor-pointer"
              >
                {tM.home.quitBackBtn}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 1B. CINEMATIC LORE CUTSCENE & PROSPECT OVERLOOK CAMERA OVERLAY
  if (
    cutscene &&
    (activeModal === 'cutscene' || (cutscene.kind === 'prospect' && activeModal === 'none'))
  ) {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
        <div className="flex h-20 sm:h-24 items-center justify-between bg-black px-8 text-white">
          <div className="text-xs font-semibold tracking-widest text-amber-300/90">
            {cutscene.stepLabel}
          </div>
          {cutscene.skippable && (
            <button
              onClick={onSkipCutscene}
              className="pointer-events-auto rounded-lg border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              {tM.cutsceneSkip}
            </button>
          )}
        </div>

        <div className="flex min-h-28 sm:min-h-32 flex-col items-center justify-center bg-black px-8 py-5 text-center text-white">
          <h3 className="font-display text-lg sm:text-xl font-bold text-amber-300">
            {cutscene.title}
          </h3>
          <p className="mx-auto mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-100">
            {cutscene.caption}
          </p>
        </div>
      </div>
    );
  }

  if (activeModal === 'none') return null;

  // 2. LIVE-CAMERA DIALOG BOX (Docked cleanly with bottom hotbar level!)
  if (activeModal === 'dialog' && dialog) {
    const isLast = dialog.lineIndex >= dialog.lines.length - 1;
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-center p-4 pb-3">
        <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-white/85 bg-white/95 p-5 text-slate-800 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-teal-700">{dialog.role}</div>
              <h3 className="font-display text-lg font-bold text-slate-900">{dialog.speaker}</h3>
            </div>
            <button
              onClick={onCloseModal}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Tutup dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 min-h-[3.25rem] text-sm leading-relaxed text-slate-700">
            {renderHighlightedDialogText(dialog.lines[dialog.lineIndex])}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            {!isLast ? (
              <button
                onClick={onAdvanceDialog}
                className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-500 cursor-pointer"
              >
                {tM.dialogNext}
              </button>
            ) : (
              dialog.choices.map((c, idx) => (
                <button
                  key={idx}
                  disabled={c.disabled}
                  onClick={() => onDialogAction(c.action)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    c.disabled
                      ? 'border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      : idx === 0 && c.action !== 'close'
                        ? 'bg-teal-600 text-white hover:bg-teal-500 cursor-pointer'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer'
                  }`}
                >
                  {c.label}
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2B. REWARD ACQUIRED POPUP (Press [Space] to close!)
  if (activeModal === 'reward' && rewardPopup) {
    const rarityStyles =
      rewardPopup.rarity === 'legendary'
        ? {
            border: 'border-amber-300',
            badge: 'bg-amber-100 text-amber-800 border-amber-300',
            badgeText: tM.reward.legendary,
            btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
          }
        : rewardPopup.rarity === 'rare'
          ? {
              border: 'border-purple-300',
              badge: 'bg-purple-100 text-purple-800 border-purple-300',
              badgeText: tM.reward.rare,
              btn: 'bg-purple-600 hover:bg-purple-500 text-white',
            }
          : rewardPopup.rarity === 'story'
            ? {
                border: 'border-teal-300',
                badge: 'bg-teal-100 text-teal-800 border-teal-300',
                badgeText: tM.reward.story,
                btn: 'bg-teal-600 hover:bg-teal-500 text-white',
              }
            : {
                border: 'border-slate-200',
                badge: 'bg-slate-100 text-slate-700 border-slate-200',
                badgeText: tM.reward.normal,
                btn: 'bg-teal-600 hover:bg-teal-500 text-white',
              };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
        <div
          className={`w-full max-w-md rounded-3xl border-2 ${rarityStyles.border} bg-white/96 p-6 text-center text-slate-800 shadow-2xl`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold tracking-wide ${rarityStyles.badge}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {rarityStyles.badgeText}
          </span>

          <div className="mt-4 flex justify-center">
            <RewardItemIllustration
              visual={rewardPopup.visual}
              rarity={rewardPopup.rarity}
              accentColor={rewardPopup.accentColor}
            />
          </div>

          <h3 className="font-display mt-3 text-2xl font-bold text-slate-900">
            {rewardPopup.title}
          </h3>
          <div className="mt-1 text-xs font-semibold text-teal-700">{rewardPopup.subtitle}</div>
          <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600 border border-slate-200/80">
            {rewardPopup.description}
          </p>
          <button
            onClick={onCloseModal}
            className={`mt-5 w-full rounded-xl py-2.5 text-xs font-bold transition-colors cursor-pointer ${rarityStyles.btn}`}
          >
            {tM.reward.closeBtn}
          </button>
        </div>
      </div>
    );
  }

  // 3. PAUSE MENU [Esc] (Resume, Option, Mission, Control, Back to Title Screen)
  if (activeModal === 'pause') {
    const closeAndResetPauseView = () => {
      setPauseView('menu');
      onCloseModal();
    };
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4">
        <div
          className={`w-full rounded-3xl border border-white/85 bg-white/96 p-6 text-slate-800 shadow-2xl transition-all ${
            pauseView === 'option' ? 'max-w-2xl' : 'max-w-lg'
          }`}
        >
          {pauseView === 'menu' && (
            <div className="space-y-3 text-center">
              <h2 className="font-display text-2xl font-bold text-slate-900">{tM.pause.title}</h2>
              <p className="text-xs font-medium text-teal-700">{snap.areaName}</p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  onClick={closeAndResetPauseView}
                  className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 cursor-pointer"
                >
                  {tM.pause.resume}
                </button>
                <button
                  onClick={() => setPauseView('option')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.pause.option}
                </button>
                <button
                  onClick={() => setPauseView('mission')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.pause.mission}
                </button>
                <button
                  onClick={() => setPauseView('control')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.pause.control}
                </button>
                <button
                  onClick={() => {
                    setPauseView('menu');
                    onBackToTitle();
                  }}
                  className="mt-1 w-full rounded-xl border border-rose-200 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  {tM.pause.backToTitle}
                </button>
              </div>
            </div>
          )}

          {pauseView === 'option' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="font-display text-xl font-bold text-slate-900">{tM.pause.option}</h3>
                <button
                  onClick={() => setPauseView('menu')}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.home.backBtn}
                </button>
              </div>
              <SettingsForm settings={settings} onChange={onUpdateSettings} />
              <div className="pt-2 border-t border-slate-200 flex justify-end">
                <button
                  onClick={onResetGame}
                  className="flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{tM.pause.resetProgress}</span>
                </button>
              </div>
            </div>
          )}

          {pauseView === 'mission' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {tM.pause.missionListTitle}
                </h3>
                <button
                  onClick={() => setPauseView('menu')}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.home.backBtn}
                </button>
              </div>
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {MISSIONS.slice(0, 5).map((m) => {
                  const done = snap.missionStep > m.step || snap.endingCompleted;
                  const active = snap.missionStep === m.step && !snap.endingCompleted;
                  return (
                    <div
                      key={m.step}
                      className={`rounded-xl border p-3 text-xs ${
                        active
                          ? 'border-teal-500 bg-teal-50'
                          : done
                            ? 'border-emerald-300 bg-emerald-50/70'
                            : 'border-slate-200 bg-slate-50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{m.title}</span>
                        <span className="flex items-center gap-1 text-[11px]">
                          {done ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700">{tM.pause.missionDone}</span>
                            </>
                          ) : active ? (
                            <span className="text-teal-700">{tM.pause.missionActive}</span>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5 text-slate-400" />
                              <span className="text-slate-500">{tM.pause.missionLocked}</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{m.objective}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {pauseView === 'control' && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {tM.pause.controlTitle}
                </h3>
                <button
                  onClick={() => setPauseView('menu')}
                  className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tM.home.backBtn}
                </button>
              </div>
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 px-4">
                {tM.pause.controls.map(([key, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="font-mono-tabular font-bold text-teal-700 shrink-0">
                      {key}
                    </span>
                    <span className="text-right text-slate-600">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. MARKET MODAL (Fish -> Gold Coin ONLY, 20 Coin = 1 Stardust, Lv.1..6 Rod Upgrades, Conditional Diving Tank)
  if (activeModal === 'market') {
    const totalFishCoins = snap.fishInventory.reduce((sum, item) => {
      const sp = FISH_SPECIES.find((f) => f.id === item.speciesId);
      return sum + (sp ? sp.coinValue * item.count : 0);
    }, 0);
    const isRodMax = snap.toolLevel >= MAX_TOOL_LEVEL;
    const nextRodLevel = snap.toolLevel + 1;
    const nextRodCost = isRodMax ? 0 : ROD_UPGRADE_COSTS[snap.toolLevel];

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4">
        <div className="w-full max-w-xl rounded-3xl border border-white/85 bg-white/96 p-6 text-slate-800 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">{tM.market.title}</h3>
              <p className="text-xs text-slate-500">{tM.market.subtitle}</p>
            </div>
            <button
              onClick={onCloseModal}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-100 px-4 py-2.5 text-xs">
            <span className="font-mono-tabular font-semibold text-amber-600">
              Stardust: {snap.stardust}/100
            </span>
            <span className="font-mono-tabular font-semibold text-slate-800">
              Gold Coin: {snap.goldCoins}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">{tM.market.basketTitle}</span>
              <button
                disabled={snap.fishInventory.length === 0}
                onClick={onSellAllFish}
                className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-teal-500 cursor-pointer"
              >
                {formatText(tM.market.sellAll, { coins: totalFishCoins })}
              </button>
            </div>
            {snap.fishInventory.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">{tM.market.emptyBasket}</p>
            ) : (
              <div className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1 text-xs">
                {snap.fishInventory.map((item) => {
                  const sp = FISH_SPECIES.find((f) => f.id === item.speciesId);
                  if (!sp) return null;
                  const neededOrder = NPC_ORDERS.find(
                    (o) =>
                      o.targetSpeciesId === item.speciesId &&
                      snap.discoveredOrderIds.includes(o.id) &&
                      !snap.completedOrderIds.includes(o.id)
                  );
                  return (
                    <div
                      key={item.speciesId}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-2.5 py-1.5 text-slate-700"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-medium text-slate-800 truncate">
                          {sp.name} × {item.count}
                        </span>
                        <span className="text-slate-400">({sp.rarity})</span>
                        {neededOrder && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-300/70">
                            {tM.market.questFishTag}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular font-semibold text-amber-600">
                          +{sp.coinValue * item.count} Coin
                        </span>
                        <button
                          onClick={() => {
                            cozyAudio.playUiClick();
                            onSellFish(item.speciesId, 1);
                          }}
                          className="rounded-md border border-teal-300 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer active:scale-95"
                        >
                          {formatText(tM.market.sellOne, { coins: sp.coinValue })}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold text-slate-500">
              {tM.market.exchangeTitle}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { coins: 20, dust: 1 },
                { coins: 100, dust: 5 },
                { coins: 200, dust: 10 },
              ].map((tier) => (
                <button
                  key={tier.coins}
                  onClick={() => onExchangeCoins(tier.coins)}
                  disabled={snap.goldCoins < tier.coins}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-left text-xs hover:bg-amber-100/70 disabled:opacity-40 cursor-pointer"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{tier.coins} Coin</div>
                    <div className="text-amber-700">+{tier.dust} Stardust</div>
                  </div>
                  <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div
            className={`mt-3 grid grid-cols-1 gap-2 ${
              snap.hasDivingTool ? 'sm:grid-cols-2' : ''
            }`}
          >
            <button
              onClick={onUpgradeRod}
              disabled={isRodMax || snap.goldCoins < nextRodCost}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <div>
                <div className="font-semibold text-slate-900">
                  {isRodMax
                    ? tM.market.rodMax
                    : formatText(tM.market.rodUpgrade, { level: nextRodLevel })}
                </div>
                <div className="text-slate-500">
                  {isRodMax
                    ? tM.market.rodMaxDesc
                    : formatText(tM.market.rodCost, { cost: nextRodCost })}
                </div>
              </div>
              <Fish className="h-4 w-4 text-teal-600" />
            </button>

            {snap.hasDivingTool && (
              <button
                onClick={onUpgradeOxygenTank}
                disabled={snap.oxygenTankLevel >= 2 || snap.goldCoins < 35}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {snap.oxygenTankLevel >= 2 ? tM.market.tankMax : tM.market.tankUpgrade}
                  </div>
                  <div className="text-slate-500">
                    {snap.oxygenTankLevel >= 2 ? tM.market.tankMaxDesc : tM.market.tankCost}
                  </div>
                </div>
                <Sparkles className="h-4 w-4 text-sky-600" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. UNIFIED TAS, PETA 5 AREA & BUKU IKAN [Q]
  if (activeModal === 'journal') {
    const pxPct = Math.max(5, Math.min(95, ((snap.playerPos.x + 280) / 560) * 100));
    const pyPct = Math.max(5, Math.min(95, ((snap.playerPos.z + 240) / 480) * 100));

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4">
        <div className="w-full max-w-3xl rounded-3xl border border-white/85 bg-white/96 p-6 text-slate-800 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-display text-xl font-bold text-slate-900">{tM.journal.title}</h3>
            <button
              onClick={onCloseModal}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit">
            {[
              { id: 'map', label: tM.journal.tabMap },
              {
                id: 'fish',
                label: formatText(tM.journal.tabFish, {
                  caught: snap.caughtSpeciesIds.length,
                  total: FISH_SPECIES.length,
                }),
              },
              {
                id: 'orders',
                label: formatText(tM.journal.tabOrders, {
                  done: snap.completedOrderIds.length,
                }),
              },
              { id: 'lore', label: tM.journal.tabLore },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setJournalTab(t.id as typeof journalTab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  journalTab === t.id
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4 max-h-96 overflow-y-auto pr-1">
            {journalTab === 'map' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="relative col-span-2 h-72 overflow-hidden rounded-2xl border border-sky-200 bg-sky-700/85">
                  <div className="absolute left-[6%] top-[24%] h-36 w-36 rounded-[45%] bg-emerald-700/85 border border-emerald-300/50" />
                  <div className="absolute left-[40%] top-[60%] h-28 w-40 rounded-[42%] bg-emerald-500/85 border border-amber-200/60" />
                  <div className="absolute left-[46%] top-[8%] h-20 w-24 rounded-full bg-rose-950/80 border border-rose-400/70" />
                  <div className="absolute left-[66%] top-[22%] h-24 w-28 rounded-[40%] bg-rose-900/65 border border-rose-400/70" />

                  {([1, 2, 3, 4, 5] as const).map((id) => {
                    const a = AREAS[id];
                    const isActive = snap.areaId === id;
                    return (
                      <div
                        key={id}
                        style={{ left: `${a.mapCoord.x}%`, top: `${a.mapCoord.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
                      >
                        <div
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold border ${
                            isActive
                              ? 'bg-amber-400 text-slate-900 border-white shadow'
                              : 'bg-white/95 text-slate-800 border-teal-500'
                          }`}
                        >
                          {id}
                        </div>
                        <div className="mt-0.5 whitespace-nowrap rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 shadow-sm">
                          {a.name.replace(`Area ${id} · `, '')}
                        </div>
                      </div>
                    );
                  })}

                  <div
                    style={{ left: `${pxPct}%`, top: `${pyPct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    title="Posisi Andy"
                  >
                    <div className="h-3.5 w-3.5 rotate-45 border-2 border-white bg-sky-400 shadow" />
                  </div>

                  <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700">
                    <Compass className="h-3 w-3 text-teal-600" />
                    <span>{tM.journal.compassNorth}</span>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div>
                    <div className="text-teal-700 font-semibold">{tM.journal.activeArea}</div>
                    <h4 className="font-display mt-1 text-base font-bold text-slate-900">
                      {AREAS[snap.areaId].name}
                    </h4>
                    <p className="mt-2 leading-relaxed text-slate-600">
                      {AREAS[snap.areaId].description}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-slate-200 pt-3 text-[11px] font-medium text-slate-500">
                    {formatText(tM.journal.beatInfo, {
                      beat: AREAS[snap.areaId].beatIntensity,
                    })}
                  </div>
                </div>
              </div>
            )}

            {journalTab === 'fish' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-900">
                  {formatText(tM.journal.milestoneProgress, {
                    caught: snap.caughtSpeciesIds.length,
                    next: Math.min(
                      FISH_SPECIES.length,
                      (Math.floor(snap.caughtSpeciesIds.length / 5) + 1) * 5
                    ),
                  })}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FISH_SPECIES.map((sp) => {
                    const caught = snap.caughtSpeciesIds.includes(sp.id);
                    const style = getFishBookCardStyle(sp.rarity, caught);
                    return (
                      <div
                        key={sp.id}
                        className={`rounded-xl border p-3 text-xs ${style.card}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-slate-900/20 shrink-0"
                              style={{ backgroundColor: caught ? sp.color : '#cbd5e1' }}
                            />
                            <span className="font-semibold text-slate-900">
                              {caught ? sp.name : tM.journal.uncaught}
                            </span>
                          </div>
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                          >
                            {sp.rarity}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-600">
                          {formatText(tM.journal.fishMeta, {
                            habitat: sp.habitat,
                            coins: sp.coinValue,
                          })}
                        </div>
                        {caught && <p className="mt-1.5 text-[11px] text-slate-700">{sp.lore}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {journalTab === 'orders' && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-slate-600">{tM.journal.ordersIntro}</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {NPC_ORDERS.map((order) => {
                    const completed = snap.completedOrderIds.includes(order.id);
                    const discovered = snap.discoveredOrderIds.includes(order.id);
                    const sp = FISH_SPECIES.find((f) => f.id === order.targetSpeciesId);
                    const invItem = snap.fishInventory.find(
                      (i) => i.speciesId === order.targetSpeciesId
                    );
                    const haveCount = invItem?.count ?? 0;
                    const ready = !completed && discovered && haveCount >= order.targetCount;
                    return (
                      <div
                        key={order.id}
                        className={`rounded-xl border p-3 text-xs ${
                          completed
                            ? 'border-emerald-300 bg-emerald-50/75'
                            : ready
                              ? 'border-amber-300 bg-amber-50/80'
                              : discovered
                                ? 'border-teal-200 bg-white'
                                : 'border-slate-200 bg-slate-50/80 opacity-85'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-slate-900">{order.npcName}</div>
                            <div className="text-[11px] text-slate-500">{order.npcRole}</div>
                          </div>
                          {completed ? (
                            <span className="flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              {tM.journal.orderDoneBadge}
                            </span>
                          ) : ready ? (
                            <span className="rounded-md border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              {tM.journal.orderReadyBadge}
                            </span>
                          ) : (
                            <span className="font-mono-tabular text-[11px] font-semibold text-amber-700">
                              +{order.rewardStardust} Dust · +{order.rewardCoins}c
                            </span>
                          )}
                        </div>

                        {discovered || completed ? (
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-medium text-slate-700">
                              <span>
                                {sp?.name ?? order.targetSpeciesId} × {order.targetCount}
                              </span>
                              {!completed && (
                                <span className="font-mono-tabular text-teal-700">
                                  {haveCount}/{order.targetCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600">
                              <strong className="text-slate-700">
                                {tM.journal.orderHintLabel}
                              </strong>{' '}
                              {order.hintLocation}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] text-slate-500">
                            {formatText(tM.journal.orderUndiscovered, {
                              area: AREAS[order.areaId].name,
                            })}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {journalTab === 'lore' && (
              <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                <p>
                  <strong className="text-slate-900">{tM.journal.loreStoryTitle}</strong>{' '}
                  {tM.journal.loreStoryBody}
                </p>
                <p>
                  <strong className="text-slate-900">{tM.journal.loreExploreTitle}</strong>
                </p>
                <ul className="space-y-1 text-slate-600">
                  <li>
                    · {tM.journal.loreFinger}{' '}
                    {snap.discoveredFinger ? tM.journal.foundDust : tM.journal.notFound}
                  </li>
                  <li>
                    · {tM.journal.loreProspect}{' '}
                    {snap.discoveredProspect ? tM.journal.foundDust : tM.journal.notFound}
                  </li>
                  <li>
                    · {tM.journal.loreLighthouse}{' '}
                    {snap.discoveredLighthouse ? tM.journal.foundDust : tM.journal.notFound}
                  </li>
                  <li>
                    · {formatText(tM.journal.loreLakes, { count: snap.discoveredLakes })}
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 6. WISH ALTAR MODAL
  if (activeModal === 'wish') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
        <div className="w-full max-w-lg rounded-3xl border border-sky-200 bg-white/96 p-6 text-slate-800 shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
            <ScrollText className="h-4 w-4" />
            <span>{tM.wish.badge}</span>
          </div>
          <h3 className="font-display mt-2 text-2xl font-bold text-slate-900">{tM.wish.title}</h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">{tM.wish.body}</p>

          <textarea
            value={wishInput}
            onChange={(e) => setWishInput(e.target.value)}
            rows={3}
            className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
          />

          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={onCloseModal}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {tM.wish.cancel}
            </button>
            <button
              onClick={() => onCompleteWish(wishInput)}
              className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
            >
              {tM.wish.submit}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 7. ENDING CELEBRATION MODAL
  if (activeModal === 'ending') {
    const mins = Math.floor(snap.elapsedSeconds / 60);
    const secs = snap.elapsedSeconds % 60;
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4">
        <div className="w-full max-w-xl rounded-3xl border border-emerald-200 bg-white/96 p-7 text-center text-slate-800 shadow-2xl">
          <p className="text-xs font-semibold text-sky-700">{tM.ending.badge}</p>
          <h2 className="font-display mt-2 text-3xl font-bold text-slate-900">{tM.ending.title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{tM.ending.body}</p>

          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs italic text-sky-900">
            “{snap.wishText}”
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-3 text-xs">
            <div>
              <div className="text-slate-500">{tM.ending.statTime}</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-900">
                {mins}m {secs}s
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tM.ending.statSpecies}</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-bold text-emerald-700">
                {snap.caughtSpeciesIds.length}/{FISH_SPECIES.length}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tM.ending.statTotalFish}</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-bold text-amber-600">
                {snap.totalFishCaught} {tM.ending.fishUnit}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={onCloseModal}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              {tM.ending.exploreBtn}
            </button>
            <button
              onClick={onResetGame}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {tM.ending.restartBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

const COZY_POST_PRESETS: Record<
  'calm' | 'sunset' | 'pastel' | 'mystic',
  PostProcessSettings
> = {
  calm: { ...DEFAULT_POST_PROCESS_SETTINGS },
  sunset: {
    ...DEFAULT_POST_PROCESS_SETTINGS,
    bloomStrength: 0.24,
    bloomThreshold: 1.28,
    exposure: 1.01,
    contrast: 1.04,
    saturation: 1.1,
    temperature: 0.14,
    tint: 0.02,
    splitStrength: 0.14,
    shadowTint: '#3f2e56',
    highlightTint: '#ffd8a8',
    vignetteIntensity: 0.12,
    vignetteColor: '#2a1810',
  },
  pastel: {
    ...DEFAULT_POST_PROCESS_SETTINGS,
    bloomStrength: 0.2,
    bloomRadius: 0.45,
    bloomThreshold: 1.32,
    exposure: 1.04,
    contrast: 0.94,
    saturation: 0.92,
    temperature: 0.05,
    tint: 0.04,
    splitStrength: 0.1,
    shadowTint: '#475569',
    highlightTint: '#fef3c7',
    vignetteIntensity: 0.06,
    vignetteSmoothness: 0.72,
    vignetteColor: '#1e293b',
  },
  mystic: {
    ...DEFAULT_POST_PROCESS_SETTINGS,
    bloomStrength: 0.28,
    bloomRadius: 0.4,
    bloomThreshold: 1.15,
    exposure: 0.94,
    contrast: 1.08,
    saturation: 1.08,
    temperature: -0.1,
    tint: 0.03,
    splitStrength: 0.16,
    shadowTint: '#172554',
    highlightTint: '#c4b5fd',
    vignetteIntensity: 0.22,
    vignetteSmoothness: 0.48,
    vignetteColor: '#090d1a',
  },
};

const SettingsSlider: React.FC<{
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}> = ({ label, valueText, value, min, max, step, disabled, onChange }) => (
  <label className={`block ${disabled ? 'opacity-50' : ''}`}>
    <div className="mb-1 flex justify-between font-medium text-slate-700">
      <span>{label}</span>
      <span className="font-mono-tabular font-bold text-teal-700">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-teal-600"
    />
  </label>
);

const SettingsForm: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
}> = ({ settings, onChange }) => {
  const [tab, setTab] = useState<'general' | 'graphics' | 'post'>('general');
  const tSet = GAME_TEXTS.ui.modals.settings;
  const g = settings.graphics;
  const pp = settings.postProcess;

  const updateGraphics = (patch: Partial<GameSettings['graphics']>, markCustom = true) => {
    onChange({
      ...settings,
      graphics: {
        ...g,
        ...patch,
        preset: markCustom ? 'custom' : (patch.preset ?? g.preset),
      },
    });
  };

  const applyGraphicsPreset = (preset: GraphicsQualityPreset) => {
    cozyAudio.playUiClick();
    if (preset === 'low') {
      onChange({
        ...settings,
        graphics: {
          preset: 'low',
          renderScale: 1.0,
          shadowsEnabled: false,
          shadowMapSize: 1024,
          envLighting: false,
          fogEnabled: true,
          fogDensityScale: 1.0,
        },
      });
    } else if (preset === 'medium') {
      onChange({
        ...settings,
        graphics: {
          preset: 'medium',
          renderScale: 1.0,
          shadowsEnabled: true,
          shadowMapSize: 1024,
          envLighting: false,
          fogEnabled: true,
          fogDensityScale: 1.0,
        },
      });
    } else {
      onChange({
        ...settings,
        graphics: {
          preset: 'high',
          renderScale: 1.35,
          shadowsEnabled: true,
          shadowMapSize: 2048,
          envLighting: true,
          fogEnabled: true,
          fogDensityScale: 1.0,
        },
      });
    }
  };

  const updatePost = (patch: Partial<PostProcessSettings>) => {
    onChange({
      ...settings,
      postProcess: { ...pp, ...patch },
    });
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {(
          [
            { id: 'general', label: tSet.tabGeneral },
            { id: 'graphics', label: tSet.tabGraphics },
            { id: 'post', label: tSet.tabPostProcess },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              cozyAudio.playUiClick();
              setTab(item.id);
            }}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-white text-teal-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="max-h-[58vh] space-y-3.5 overflow-y-auto pr-1">
        {tab === 'general' && (
          <>
            <SettingsSlider
              label={tSet.musicLabel}
              valueText={`${Math.round(settings.musicVolume * 100)}%`}
              value={settings.musicVolume}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => onChange({ ...settings, musicVolume: v })}
            />
            <SettingsSlider
              label={tSet.sfxLabel}
              valueText={`${Math.round(settings.sfxVolume * 100)}%`}
              value={settings.sfxVolume}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => onChange({ ...settings, sfxVolume: v })}
            />
            <SettingsSlider
              label={tSet.mouseLabel}
              valueText={`${settings.mouseSensitivity.toFixed(1)}×`}
              value={settings.mouseSensitivity}
              min={0.5}
              max={2.0}
              step={0.1}
              onChange={(v) => onChange({ ...settings, mouseSensitivity: v })}
            />
          </>
        )}

        {tab === 'graphics' && (
          <>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 font-semibold text-slate-800">{tSet.graphicsPresetLabel}</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'low', label: tSet.presetLow },
                    { id: 'medium', label: tSet.presetMedium },
                    { id: 'high', label: tSet.presetHigh },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyGraphicsPreset(p.id)}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                      g.preset === p.id
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <SettingsSlider
              label={tSet.renderScaleLabel}
              valueText={`${Math.round(g.renderScale * 100)}%`}
              value={g.renderScale}
              min={0.6}
              max={2.0}
              step={0.05}
              onChange={(v) => updateGraphics({ renderScale: v })}
            />

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-slate-800">{tSet.shadowsLabel}</div>
                <div className="text-[11px] text-slate-500">{tSet.shadowsDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  cozyAudio.playUiClick();
                  updateGraphics({ shadowsEnabled: !g.shadowsEnabled });
                }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  g.shadowsEnabled
                    ? 'bg-teal-600 text-white hover:bg-teal-500'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {g.shadowsEnabled ? tSet.active : tSet.off}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <span className="font-semibold text-slate-800">{tSet.shadowQualityLabel}</span>
              <div className="flex gap-1.5">
                {([512, 1024, 2048] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    disabled={!g.shadowsEnabled}
                    onClick={() => {
                      cozyAudio.playUiClick();
                      updateGraphics({ shadowMapSize: sz });
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                      g.shadowMapSize === sz
                        ? 'bg-teal-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-slate-800">{tSet.envLightingLabel}</div>
                <div className="text-[11px] text-slate-500">{tSet.envLightingDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  cozyAudio.playUiClick();
                  updateGraphics({ envLighting: !g.envLighting });
                }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  g.envLighting
                    ? 'bg-teal-600 text-white hover:bg-teal-500'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {g.envLighting ? tSet.active : tSet.off}
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">{tSet.fogLabel}</span>
                <button
                  type="button"
                  onClick={() => {
                    cozyAudio.playUiClick();
                    updateGraphics({ fogEnabled: !g.fogEnabled });
                  }}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    g.fogEnabled
                      ? 'bg-teal-600 text-white hover:bg-teal-500'
                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  {g.fogEnabled ? tSet.active : tSet.off}
                </button>
              </div>
              <SettingsSlider
                label={tSet.fogDensityLabel}
                valueText={`${g.fogDensityScale.toFixed(2)}×`}
                value={g.fogDensityScale}
                min={0.2}
                max={2.0}
                step={0.05}
                disabled={!g.fogEnabled}
                onChange={(v) => updateGraphics({ fogDensityScale: v })}
              />
            </div>
          </>
        )}

        {tab === 'post' && (
          <>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-slate-800">{tSet.atmosphereLabel}</div>
                <div className="text-[11px] text-slate-500">{tSet.atmosphereDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  cozyAudio.playUiClick();
                  onChange({ ...settings, atmosphereFx: !settings.atmosphereFx });
                }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  settings.atmosphereFx
                    ? 'bg-teal-600 text-white hover:bg-teal-500'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {settings.atmosphereFx ? tSet.active : tSet.off}
              </button>
            </div>

            {!settings.atmosphereFx && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                {tSet.postOffHint}
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-slate-800">{tSet.cozyPresetsLabel}</span>
                <button
                  type="button"
                  onClick={() => {
                    cozyAudio.playUiClick();
                    onChange({
                      ...settings,
                      postProcess: { ...DEFAULT_POST_PROCESS_SETTINGS },
                    });
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {tSet.resetPostProcess}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(
                  [
                    { id: 'calm', label: tSet.cozyCalm },
                    { id: 'sunset', label: tSet.cozySunset },
                    { id: 'pastel', label: tSet.cozyPastel },
                    { id: 'mystic', label: tSet.cozyMystic },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      cozyAudio.playUiClick();
                      onChange({
                        ...settings,
                        atmosphereFx: true,
                        postProcess: { ...COZY_POST_PRESETS[preset.id] },
                      });
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-teal-400 hover:bg-teal-50 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-slate-800">{tSet.biomeAutoLabel}</div>
                <div className="text-[11px] text-slate-500">{tSet.biomeAutoDesc}</div>
              </div>
              <button
                type="button"
                disabled={!settings.atmosphereFx}
                onClick={() => {
                  cozyAudio.playUiClick();
                  updatePost({ biomeAutoTint: !pp.biomeAutoTint });
                }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-45 ${
                  pp.biomeAutoTint
                    ? 'bg-teal-600 text-white hover:bg-teal-500'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {pp.biomeAutoTint ? tSet.active : tSet.off}
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">{tSet.bloomSection}</span>
                <button
                  type="button"
                  disabled={!settings.atmosphereFx}
                  onClick={() => {
                    cozyAudio.playUiClick();
                    updatePost({ bloomEnabled: !pp.bloomEnabled });
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-45 ${
                    pp.bloomEnabled
                      ? 'bg-teal-600 text-white hover:bg-teal-500'
                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  {pp.bloomEnabled ? tSet.active : tSet.off}
                </button>
              </div>
              <SettingsSlider
                label={tSet.bloomStrengthLabel}
                valueText={pp.bloomStrength.toFixed(2)}
                value={pp.bloomStrength}
                min={0}
                max={1}
                step={0.02}
                disabled={!settings.atmosphereFx || !pp.bloomEnabled}
                onChange={(v) => updatePost({ bloomStrength: v })}
              />
              <SettingsSlider
                label={tSet.bloomRadiusLabel}
                valueText={pp.bloomRadius.toFixed(2)}
                value={pp.bloomRadius}
                min={0}
                max={1}
                step={0.02}
                disabled={!settings.atmosphereFx || !pp.bloomEnabled}
                onChange={(v) => updatePost({ bloomRadius: v })}
              />
              <SettingsSlider
                label={tSet.bloomThresholdLabel}
                valueText={pp.bloomThreshold.toFixed(2)}
                value={pp.bloomThreshold}
                min={0.5}
                max={2.0}
                step={0.05}
                disabled={!settings.atmosphereFx || !pp.bloomEnabled}
                onChange={(v) => updatePost({ bloomThreshold: v })}
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="font-semibold text-slate-800">{tSet.colorSection}</div>
              <SettingsSlider
                label={tSet.exposureLabel}
                valueText={pp.exposure.toFixed(2)}
                value={pp.exposure}
                min={0.6}
                max={1.5}
                step={0.02}
                onChange={(v) => updatePost({ exposure: v })}
              />
              <SettingsSlider
                label={tSet.contrastLabel}
                valueText={pp.contrast.toFixed(2)}
                value={pp.contrast}
                min={0.8}
                max={1.4}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ contrast: v })}
              />
              <SettingsSlider
                label={tSet.saturationLabel}
                valueText={pp.saturation.toFixed(2)}
                value={pp.saturation}
                min={0.5}
                max={1.6}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ saturation: v })}
              />
              <SettingsSlider
                label={tSet.temperatureLabel}
                valueText={pp.temperature.toFixed(2)}
                value={pp.temperature}
                min={-0.4}
                max={0.4}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ temperature: v })}
              />
              <SettingsSlider
                label={tSet.tintLabel}
                valueText={pp.tint.toFixed(2)}
                value={pp.tint}
                min={-0.3}
                max={0.3}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ tint: v })}
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="font-semibold text-slate-800">{tSet.toneVignetteSection}</div>
              <SettingsSlider
                label={tSet.splitStrengthLabel}
                valueText={pp.splitStrength.toFixed(2)}
                value={pp.splitStrength}
                min={0}
                max={0.5}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ splitStrength: v })}
              />
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700">
                  <span>{tSet.shadowTintLabel}</span>
                  <input
                    type="color"
                    disabled={!settings.atmosphereFx}
                    value={pp.shadowTint}
                    onChange={(e) => updatePost({ shadowTint: e.target.value })}
                    className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5 disabled:opacity-45"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700">
                  <span>{tSet.highlightTintLabel}</span>
                  <input
                    type="color"
                    disabled={!settings.atmosphereFx}
                    value={pp.highlightTint}
                    onChange={(e) => updatePost({ highlightTint: e.target.value })}
                    className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5 disabled:opacity-45"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700">
                  <span>{tSet.vignetteColorLabel}</span>
                  <input
                    type="color"
                    disabled={!settings.atmosphereFx}
                    value={pp.vignetteColor}
                    onChange={(e) => updatePost({ vignetteColor: e.target.value })}
                    className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5 disabled:opacity-45"
                  />
                </label>
              </div>
              <SettingsSlider
                label={tSet.vignetteIntensityLabel}
                valueText={pp.vignetteIntensity.toFixed(2)}
                value={pp.vignetteIntensity}
                min={0}
                max={0.6}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ vignetteIntensity: v })}
              />
              <SettingsSlider
                label={tSet.vignetteSmoothnessLabel}
                valueText={pp.vignetteSmoothness.toFixed(2)}
                value={pp.vignetteSmoothness}
                min={0.1}
                max={1.0}
                step={0.02}
                disabled={!settings.atmosphereFx}
                onChange={(v) => updatePost({ vignetteSmoothness: v })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const RewardItemIllustration: React.FC<{
  visual?: RewardVisualType;
  rarity: RewardPopupState['rarity'];
  accentColor?: string;
}> = ({ visual = 'chest_normal', rarity, accentColor }) => {
  const frameBg =
    rarity === 'legendary'
      ? 'from-amber-100 via-yellow-50 to-amber-200 border-amber-300'
      : rarity === 'rare'
        ? 'from-purple-100 via-fuchsia-50 to-indigo-100 border-purple-300'
        : rarity === 'story'
          ? 'from-teal-100 via-sky-50 to-emerald-100 border-teal-300'
          : 'from-sky-50 via-slate-50 to-teal-50 border-slate-200';

  const renderSvg = () => {
    switch (visual) {
      case 'rod':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <path
              d="M20 78 L72 18"
              stroke="#0f766e"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M16 82 L28 68"
              stroke="#475569"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="32" cy="64" r="6" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
            <path
              d="M72 18 Q82 36 74 58"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.2"
              strokeDasharray="3 2"
            />
            <circle cx="74" cy="62" r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
          </svg>
        );
      case 'boat_key':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <circle cx="32" cy="48" r="16" fill="#fbbf24" stroke="#b45309" strokeWidth="3" />
            <circle cx="32" cy="48" r="6" fill="#fef3c7" />
            <rect x="46" y="44" width="34" height="8" rx="3" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
            <rect x="64" y="52" width="6" height="10" rx="1.5" fill="#f59e0b" />
            <rect x="74" y="52" width="6" height="13" rx="1.5" fill="#f59e0b" />
          </svg>
        );
      case 'flashlight_badge':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <polygon points="56,28 88,16 88,52 56,42" fill="#fde047" opacity="0.6" />
            <rect x="14" y="30" width="38" height="14" rx="4" fill="#334155" />
            <polygon points="52,27 60,24 60,48 52,45" fill="#f59e0b" />
            <circle cx="48" cy="68" r="14" fill="#0d9488" stroke="#fef08a" strokeWidth="3" />
            <polygon points="48,59 51,65 57,66 52,70 54,76 48,73 42,76 44,70 39,66 45,65" fill="#fde047" />
          </svg>
        );
      case 'diving_gear':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <rect x="20" y="28" width="44" height="24" rx="10" fill="#0284c7" stroke="#0f172a" strokeWidth="3" />
            <rect x="26" y="34" width="14" height="12" rx="4" fill="#bae6fd" />
            <rect x="44" y="34" width="14" height="12" rx="4" fill="#bae6fd" />
            <path d="M64 40 Q78 40 78 20" fill="none" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
            <rect x="30" y="58" width="26" height="22" rx="8" fill="#f97316" stroke="#7c2d12" strokeWidth="2.5" />
            <circle cx="76" cy="66" r="4" fill="#7dd3fc" />
            <circle cx="84" cy="56" r="3" fill="#bae6fd" />
          </svg>
        );
      case 'sacred_scroll':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <rect x="24" y="22" width="48" height="52" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
            <rect x="18" y="18" width="60" height="10" rx="5" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <rect x="18" y="68" width="60" height="10" rx="5" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <path d="M34 38 H62 M34 48 H62 M34 58 H54" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <circle cx="62" cy="58" r="5" fill="#38bdf8" />
          </svg>
        );
      case 'gold_pile':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <ellipse cx="36" cy="64" rx="16" ry="9" fill="#d97706" />
            <ellipse cx="36" cy="60" rx="16" ry="9" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
            <ellipse cx="60" cy="62" rx="16" ry="9" fill="#d97706" />
            <ellipse cx="60" cy="58" rx="16" ry="9" fill="#fcd34d" stroke="#b45309" strokeWidth="2" />
            <ellipse cx="48" cy="46" rx="16" ry="9" fill="#d97706" />
            <ellipse cx="48" cy="42" rx="16" ry="9" fill="#fde047" stroke="#b45309" strokeWidth="2" />
          </svg>
        );
      case 'rune':
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <polygon points="48,14 78,48 48,82 18,48" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="3" />
            <polygon points="48,26 66,48 48,70 30,48" fill="#38bdf8" />
            <circle cx="48" cy="48" r="8" fill="#ffffff" />
          </svg>
        );
      case 'fish': {
        const body = accentColor || '#38bdf8';
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <polygon points="68,48 86,32 82,48 86,64" fill={body} stroke="#0f172a" strokeWidth="2" />
            <ellipse cx="44" cy="48" rx="28" ry="17" fill={body} stroke="#0f172a" strokeWidth="2.5" />
            <path d="M40 31 L48 18 L54 32" fill={body} stroke="#0f172a" strokeWidth="2" />
            <circle cx="26" cy="44" r="4" fill="#ffffff" />
            <circle cx="25" cy="44" r="2" fill="#0f172a" />
            <path d="M36 42 Q42 48 36 54" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          </svg>
        );
      }
      case 'chest_legendary':
      case 'chest_rare':
      case 'chest_normal':
      default: {
        const trim =
          visual === 'chest_legendary'
            ? '#f59e0b'
            : visual === 'chest_rare'
              ? '#a855f7'
              : '#38bdf8';
        const body =
          visual === 'chest_legendary'
            ? '#7c2d12'
            : visual === 'chest_rare'
              ? '#4c1d95'
              : '#334155';
        return (
          <svg viewBox="0 0 96 96" className="h-24 w-24">
            <rect x="20" y="42" width="56" height="32" rx="6" fill={body} stroke={trim} strokeWidth="3" />
            <path d="M18 42 Q48 20 78 42 Z" fill={body} stroke={trim} strokeWidth="3" />
            <rect x="43" y="38" width="10" height="14" rx="2" fill={trim} />
            <circle cx="48" cy="45" r="2.5" fill="#ffffff" />
            <circle cx="24" cy="24" r="3" fill={trim} />
            <circle cx="74" cy="24" r="3" fill={trim} />
          </svg>
        );
      }
    }
  };

  return (
    <div
      className={`flex h-28 w-28 items-center justify-center rounded-2xl border-2 bg-gradient-to-br ${frameBg} shadow-inner`}
    >
      {renderSvg()}
    </div>
  );
};

