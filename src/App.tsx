import { useCallback, useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { Modals } from './components/Modals';
import { StardustGameEngine } from './game/engine';
import { GAME_TEXTS } from './game/textStore';
import {
  ActiveModal,
  AreaId,
  CutsceneState,
  DEFAULT_GAME_SETTINGS,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_POST_PROCESS_SETTINGS,
  DialogState,
  GameSettings,
  GameSnapshot,
  RewardPopupState,
} from './game/types';

const INITIAL_SNAPSHOT: GameSnapshot = {
  started: false,
  areaId: 1,
  areaName: GAME_TEXTS.areas['1'].name,
  areaSubtitle: GAME_TEXTS.areas['1'].subtitle,
  beatIntensity: 1,
  cameraMode: 'third-person',
  isOnBoat: false,
  isUnderwater: false,
  isInsideCave: false,
  flashlightOn: false,
  selectedSlot: 0,
  oxygen: 100,
  goldCoins: 0,
  stardust: 0,
  toolLevel: 1,
  oxygenTankLevel: 1,
  hasFishingRod: false,
  hasBoatKey: false,
  hasFlashlight: false,
  hasMayorBadge: false,
  hasDivingTool: false,
  hasSacredScroll: false,
  missionStep: 1,
  m1FishCaught: 0,
  m1FishSold: 0,
  m2BoatsFound: 0,
  m3CaveCoins: 0,
  m3BanditTraded: false,
  m4MayorTalked: false,
  m4UnderwaterChests: 0,
  m5RunesSolved: 0,
  wishText: '',
  endingCompleted: false,
  discoveredFinger: false,
  discoveredProspect: false,
  discoveredLighthouse: false,
  discoveredLakes: 0,
  fishInventory: [],
  caughtSpeciesIds: [],
  totalFishCaught: 0,
  elapsedSeconds: 0,
  completedOrderIds: [],
  discoveredOrderIds: [],
  milestoneDustClaimed: 0,
  activeMeteor: null,
  activeFrenzy: null,
  isGoldenFrenzySpot: false,
  interactionPrompt: null,
  canFishHere: false,
  fishingZoneLabel: null,
  isEpicSpot: false,
  fishing: {
    phase: 'idle',
    habitat: 'coast',
    isHotspot: false,
    castPower: 0,
    progress: 0,
    tension: 35,
    targetSweetSpot: 55,
    sweetWidth: 28,
  },
  isPlayerMoving: false,
  playerScreenPos: null,
  monologue: null,
  toast: null,
  feedbackDelta: null,
  catchBanner: null,
  flashVignette: null,
  guardCooldown: 0,
  traumaAlert: false,
  playerPos: { x: 30, y: 1, z: 198 },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StardustGameEngine | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

  const [snap, setSnap] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [rewardPopup, setRewardPopup] = useState<RewardPopupState | null>(null);
  const [cutscene, setCutscene] = useState<CutsceneState | null>(null);
  const [postIntroPhase, setPostIntroPhase] = useState<'none' | 'loading' | 'fading'>('none');
  const [hudInfoOpen, setHudInfoOpen] = useState(false);
  const [transitionOpacity, setTransitionOpacity] = useState(0);
  const [settings, setSettings] = useState<GameSettings>(() => ({
    ...DEFAULT_GAME_SETTINGS,
    graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
    postProcess: { ...DEFAULT_POST_PROCESS_SETTINGS },
  }));

  const triggerTransition = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      clearTimeout(transitionTimerRef.current);
    }
    setTransitionOpacity(1);
    transitionTimerRef.current = window.setTimeout(() => {
      setTransitionOpacity(0);
    }, 300);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new StardustGameEngine(mount, {
      onSnapshot: (next) => setSnap(next),
      onDialog: (d) => setDialog(d),
      onModal: (m) => setActiveModal(m),
      onReward: (r) => setRewardPopup(r),
      onCutscene: (c) => setCutscene(c),
      onTransition: triggerTransition,
      onPostIntroPhase: (phase) => setPostIntroPhase(phase),
    });
    engineRef.current = engine;

    return () => {
      if (transitionTimerRef.current !== null) clearTimeout(transitionTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [triggerTransition]);

  // Global shortcuts: Shift+1..5 (Area Teleport), Q (Map & Bag), Esc (Pause/Close), 1..6 (Hotbar)
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (!snap.started) return;

      if (e.shiftKey && e.code.startsWith('Digit')) {
        const areaNum = Number(e.code.replace('Digit', ''));
        if (areaNum >= 1 && areaNum <= 5) {
          e.preventDefault();
          engineRef.current?.teleportToArea(areaNum as AreaId);
        }
        return;
      }

      if (activeModal === 'cutscene' && (e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        engineRef.current?.skipCutscene();
        return;
      }

      if (activeModal === 'reward' && (e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        engineRef.current?.closeModals();
        return;
      }

      if (postIntroPhase === 'loading') {
        return;
      }

      if (e.code === 'KeyQ') {
        if (activeModal === 'journal') {
          engineRef.current?.closeModals();
        } else if (activeModal === 'none') {
          engineRef.current?.setModalPaused(true);
          setActiveModal('journal');
        }
      } else if (e.code === 'KeyH' && activeModal === 'none') {
        setHudInfoOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (
          activeModal === 'pause' ||
          activeModal === 'journal' ||
          activeModal === 'market' ||
          activeModal === 'dialog' ||
          activeModal === 'reward' ||
          activeModal === 'wish'
        ) {
          engineRef.current?.closeModals();
        } else if (activeModal === 'none') {
          engineRef.current?.setModalPaused(true);
          setActiveModal('pause');
        }
      } else if (activeModal === 'none' && !e.shiftKey && e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= 6) {
          engineRef.current?.selectHotbarSlot(num - 1);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [snap.started, activeModal, postIntroPhase]);

  const handleOpenModal = (m: ActiveModal) => {
    if (m === 'none') {
      engineRef.current?.closeModals();
    } else {
      engineRef.current?.setModalPaused(true);
      setActiveModal(m);
    }
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
  };

  const hideCursor = snap.started && activeModal === 'none' && postIntroPhase === 'none';
  const showHud = snap.started && activeModal !== 'cutscene' && !cutscene;

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-sky-100 ${
        hideCursor ? 'cursor-none' : 'cursor-default'
      }`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Clean Semantic HUD Overlay (Hidden cleanly during cutscenes) */}
      {showHud && (
        <HudOverlay
          snap={snap}
          hudInfoOpen={hudInfoOpen}
          onToggleHudInfo={() => setHudInfoOpen((prev) => !prev)}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onFishAction={() => engineRef.current?.handleFishingAction()}
          onInteract={() => engineRef.current?.handleInteract()}
          onOpenModal={handleOpenModal}
        />
      )}

      {/* Home Menu, Pause Menu, Live Dialog, Market, Journal/Map, Wish & Ending */}
      <Modals
        snap={snap}
        activeModal={activeModal}
        dialog={dialog}
        rewardPopup={rewardPopup}
        cutscene={cutscene}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onStartGame={() => engineRef.current?.startGame()}
        onBackToTitle={() => engineRef.current?.backToTitle()}
        onCloseModal={() => engineRef.current?.closeModals()}
        onSkipCutscene={() => engineRef.current?.skipCutscene()}
        onAdvanceDialog={() => engineRef.current?.advanceDialog()}
        onDialogAction={(a) => engineRef.current?.executeDialogAction(a)}
        onSellFish={(speciesId, count) => engineRef.current?.sellFish(speciesId, count)}
        onSellAllFish={() => engineRef.current?.sellAllFish()}
        onExchangeCoins={(amt) => engineRef.current?.exchangeCoinsForStardust(amt)}
        onUpgradeRod={() => engineRef.current?.upgradeFishingRod()}
        onUpgradeOxygenTank={() => engineRef.current?.upgradeOxygenTank()}
        onCompleteWish={(w) => engineRef.current?.completeWishRitual(w)}
        onResetGame={() => engineRef.current?.resetProgress()}
      />

      {/* Post-Intro Immediate Blackout -> 2s Loading -> Smooth Fade to Gameplay */}
      <div
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white ${
          postIntroPhase === 'loading'
            ? 'pointer-events-auto opacity-100 transition-opacity duration-100'
            : postIntroPhase === 'fading'
              ? 'pointer-events-none opacity-0 transition-opacity duration-1000 ease-out'
              : 'pointer-events-none opacity-0 transition-none'
        }`}
      >
        {postIntroPhase === 'loading' && (
          <div className="flex flex-col items-center gap-3">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/25 border-t-white" />
            <span className="text-xs font-medium tracking-widest text-slate-300">
              {GAME_TEXTS.ui.modals.postIntroLoading}
            </span>
          </div>
        )}
      </div>

      {/* Smooth Scene Transition Curtain */}
      <div
        className="pointer-events-none fixed inset-0 z-40 bg-slate-900 transition-opacity duration-300"
        style={{ opacity: transitionOpacity }}
      />
    </div>
  );
}
