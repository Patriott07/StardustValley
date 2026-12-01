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

      if (e.code === 'KeyQ') {
        if (activeModal === 'journal') {
          engineRef.current?.closeModals();
        } else if (activeModal === 'none') {
          engineRef.current?.setModalPaused(true);
          setActiveModal('journal');
        }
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
  }, [snap.started, activeModal]);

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

  const hideCursor = snap.started && activeModal === 'none';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-sky-100 ${
        hideCursor ? 'cursor-none' : 'cursor-default'
      }`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Clean Semantic HUD Overlay */}
      {snap.started && (
        <HudOverlay
          snap={snap}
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
        onSellAllFish={() => engineRef.current?.sellAllFish()}
        onExchangeCoins={(amt) => engineRef.current?.exchangeCoinsForStardust(amt)}
        onUpgradeRod={() => engineRef.current?.upgradeFishingRod()}
        onUpgradeOxygenTank={() => engineRef.current?.upgradeOxygenTank()}
        onCompleteWish={(w) => engineRef.current?.completeWishRitual(w)}
        onResetGame={() => engineRef.current?.resetProgress()}
      />

      {/* Smooth Scene Transition Curtain */}
      <div
        className="pointer-events-none fixed inset-0 z-50 bg-slate-900 transition-opacity duration-300"
        style={{ opacity: transitionOpacity }}
      />
    </div>
  );
}
