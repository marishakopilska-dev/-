import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CabinSystemsModal } from './components/CabinSystemsModal';
import { DialogueModal } from './components/DialogueModal';
import { ElevatorPanelModal } from './components/ElevatorPanelModal';
import { EndingChoiceModal } from './components/EndingChoiceModal';
import { EndModal } from './components/EndModal';
import { GameHUD, HudSnapshot, TouchAction } from './components/GameHUD';
import { LoreModal } from './components/LoreModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { HorrorAudioEngine } from './game/audio';
import { FirstPersonElevatorScene } from './game/FirstPersonScene';
import {
  chooseEnding,
  clearSavedGame,
  closeActiveLore,
  closeBranchDialogue,
  closeDoors,
  createNewWorld,
  loadGameProgress,
  loadSettings,
  openDoors,
  PlayerInput,
  repairBrokenButton,
  repairCabinFuse,
  saveGameProgress,
  saveSettings,
  selectDialogueChoice,
  setRadioChannel,
  SimEvent,
  startElevatorToFloor,
  stepWorld,
  toggleCabinLight,
  triggerEmergencyMode,
} from './game/rules';
import { CHAPTER_INFO } from './game/storyData';
import {
  ConsequenceFlags,
  EndingType,
  GameScreenState,
  GameSettings,
  GameWorld,
} from './game/types';

function isAnyModalOpen(w: GameWorld): boolean {
  return (
    w.panelOpen ||
    w.journalOpen ||
    w.endingChoiceOpen ||
    w.subsystems.systemsModalTab !== null ||
    Boolean(w.activeLore) ||
    Boolean(w.activeBranchDialogue)
  );
}

function makeHudSnapshot(w: GameWorld, pointerLocked: boolean): HudSnapshot {
  const floorCfg = w.floors[w.currentFloor]?.config;
  const activeQuest = w.quests.find((q) => q.status === 'active') ?? null;
  return {
    chapter: w.chapter,
    chapterTitle: CHAPTER_INFO[w.chapter].title,
    currentFloor: w.currentFloor,
    targetFloor: w.targetFloor,
    negativeFloorText:
      w.anomaly.negativeFloorTimer > 0 ? w.anomaly.negativeFloorText : null,
    elevatorState: w.elevatorState,
    doorState: w.doorState,
    doorIntegrity: w.doorIntegrity,
    power: w.power,
    playerHp: w.player.hp,
    noiseLevel: w.player.noiseLevel,
    stamina: w.player.stamina,
    crouching: w.player.crouching,
    flashlightOn: w.player.flashlightOn,
    cabinLightOn: w.subsystems.cabinLightOn,
    blownFuse: w.subsystems.blownFuse,
    medkits: w.player.medkits,
    fuses: w.player.fuses,
    keysCount: w.player.keys.length,
    listeningAtDoor: w.subsystems.listeningAtDoor,
    doorListenText: w.subsystems.doorListenText,
    doorListenDanger: w.subsystems.doorListenDanger,
    activeQuestTitle: activeQuest ? activeQuest.title : null,
    activeQuestObjective: activeQuest ? activeQuest.objective : null,
    unlockedMinFloor: w.subsystems.unlockedMinFloor,
    passengerCount: w.passengers.filter((p) => p.hp > 0).length,
    maxPassengers: w.maxPassengers,
    collectedLoreCount: w.collectedLore.length,
    secretCluesCount: w.secretCluesCount,
    logs: w.logs,
    panelOpen: w.panelOpen,
    journalOpen: w.journalOpen,
    systemsOpen: w.subsystems.systemsModalTab !== null,
    modalBlocking: isAnyModalOpen(w),
    emergencyCooldown: w.emergencyTimer,
    blackout: w.blackoutTimer > 0,
    floorName: floorCfg ? floorCfg.name : `Этаж ${w.currentFloor}`,
    activePrompt: w.activePrompt,
    activeDialogue: w.activeDialogue
      ? { speaker: w.activeDialogue.speaker, text: w.activeDialogue.text }
      : null,
    dispatcherLine: w.anomaly.dispatcherTimer > 0 ? w.anomaly.dispatcherLine : null,
    screamerActive: w.screamerTimer > 0,
    pointerLocked,
  };
}

function safeExitPointerLock(): void {
  try {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  } catch {
    // Ignore sandboxed pointer lock errors
  }
}

export default function App() {
  const initialSave = typeof window !== 'undefined' ? loadGameProgress() : null;
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screen, setScreen] = useState<GameScreenState>(autostart ? 'playing' : 'title');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedFloor, setSavedFloor] = useState<number | null>(
    initialSave ? initialSave.currentFloor : null
  );

  const worldRef = useRef<GameWorld>(null as unknown as GameWorld);
  if (!worldRef.current) {
    const initial = autostart ? createNewWorld() : initialSave ?? createNewWorld();
    initial.screen = autostart ? 'playing' : 'title';
    worldRef.current = initial;
  }

  const pointerLockedRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    makeHudSnapshot(worldRef.current, false)
  );
  const [endSnapshot, setEndSnapshot] = useState<{
    outcome: GameWorld['outcome'];
    endingType: EndingType | null;
    defeatReason: string;
    currentFloor: number;
    rescuedCount: number;
    doorIntegrity: number;
    elapsedSeconds: number;
    loreCount: number;
    secretCluesCount: number;
    consequences: ConsequenceFlags;
  } | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FirstPersonElevatorScene | null>(null);
  const audioRef = useRef<HorrorAudioEngine | null>(null);
  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const keysHeldRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef<Record<TouchAction, boolean>>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    lookLeft: false,
    lookRight: false,
  });
  const interactEdgeRef = useRef(false);
  const closeDoorEdgeRef = useRef(false);
  const crouchEdgeRef = useRef(false);
  const flashlightEdgeRef = useRef(false);
  const listenDoorEdgeRef = useRef(false);
  const medkitEdgeRef = useRef(false);
  const mouseDeltaRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const dragLookRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const syncHudNow = useCallback(() => {
    setHud(makeHudSnapshot(worldRef.current, pointerLockedRef.current));
  }, []);

  // Mirror screen state onto document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
    worldRef.current.screen = screen;
    if (screen !== 'playing') {
      safeExitPointerLock();
      audioRef.current?.silenceLoops();
    }
  }, [screen]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    settingsRef.current = next;
    saveSettings(next);
    audioRef.current?.setSettings(next);
  }, []);

  const blurActiveElement = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const resetHeldInputs = () => {
    keysHeldRef.current.clear();
    touchHeldRef.current = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      lookLeft: false,
      lookRight: false,
    };
    interactEdgeRef.current = false;
    closeDoorEdgeRef.current = false;
    crouchEdgeRef.current = false;
    flashlightEdgeRef.current = false;
    listenDoorEdgeRef.current = false;
    medkitEdgeRef.current = false;
    mouseDeltaRef.current = { yaw: 0, pitch: 0 };
    dragLookRef.current.active = false;
  };

  const handleNewGame = useCallback(() => {
    audioRef.current?.unlock();
    blurActiveElement();
    resetHeldInputs();

    const fresh = createNewWorld(Math.floor(Math.random() * 1000));
    fresh.screen = 'playing';
    worldRef.current = fresh;
    saveGameProgress(fresh);
    setSavedFloor(fresh.currentFloor);
    setEndSnapshot(null);
    setScreen('playing');
    setHud(makeHudSnapshot(fresh, false));
  }, []);

  const handleContinue = useCallback(() => {
    audioRef.current?.unlock();
    blurActiveElement();
    resetHeldInputs();
    const loaded = loadGameProgress();
    if (!loaded) {
      handleNewGame();
      return;
    }
    loaded.screen = 'playing';
    worldRef.current = loaded;
    setEndSnapshot(null);
    setScreen('playing');
    setHud(makeHudSnapshot(loaded, false));
  }, [handleNewGame]);

  const handlePause = useCallback(() => {
    if (worldRef.current.screen !== 'playing') return;
    resetHeldInputs();
    safeExitPointerLock();
    saveGameProgress(worldRef.current);
    setSavedFloor(worldRef.current.currentFloor);
    setScreen('paused');
  }, []);

  const handleResume = useCallback(() => {
    audioRef.current?.unlock();
    blurActiveElement();
    resetHeldInputs();
    setScreen('playing');
  }, []);

  const handleMainMenu = useCallback(() => {
    resetHeldInputs();
    safeExitPointerLock();
    if (worldRef.current.outcome === null && worldRef.current.player.hp > 0) {
      saveGameProgress(worldRef.current);
      setSavedFloor(worldRef.current.currentFloor);
    }
    setScreen('title');
  }, []);

  const dispatchSimEvents = useCallback(
    (events: SimEvent[]) => {
      if (events.length === 0) return;
      audioRef.current?.processEvents(events);
      sceneRef.current?.emitEvents(events);

      for (const ev of events) {
        if (ev.type === 'elevator_arrive') {
          saveGameProgress(worldRef.current);
          setSavedFloor(worldRef.current.currentFloor);
        } else if (ev.type === 'victory' || ev.type === 'defeat') {
          const w = worldRef.current;
          safeExitPointerLock();
          clearSavedGame();
          setSavedFloor(null);
          setEndSnapshot({
            outcome: w.outcome,
            endingType: w.endingType,
            defeatReason: w.defeatReason,
            currentFloor: w.currentFloor,
            rescuedCount: w.passengers.filter((p) => p.hp > 0).length,
            doorIntegrity: w.doorIntegrity,
            elapsedSeconds: w.elapsedSeconds,
            loreCount: w.collectedLore.length,
            secretCluesCount: w.secretCluesCount,
            consequences: { ...w.consequences },
          });
          setScreen('gameover');
        }
      }
      syncHudNow();
    },
    [syncHudNow]
  );

  // Panel / Journal / Systems / Story callbacks
  const handleTogglePanel = useCallback(() => {
    audioRef.current?.unlock();
    const w = worldRef.current;
    if (w.screen !== 'playing') return;
    w.journalOpen = false;
    w.subsystems.systemsModalTab = null;
    w.panelOpen = !w.panelOpen;
    if (w.panelOpen) safeExitPointerLock();
    syncHudNow();
  }, [syncHudNow]);

  const handleToggleJournal = useCallback(() => {
    audioRef.current?.unlock();
    const w = worldRef.current;
    if (w.screen !== 'playing') return;
    w.panelOpen = false;
    w.subsystems.systemsModalTab = null;
    w.journalOpen = !w.journalOpen;
    if (w.journalOpen) safeExitPointerLock();
    syncHudNow();
  }, [syncHudNow]);

  const handleOpenSystems = useCallback(
    (tab: 'radio' | 'fusebox' = 'fusebox') => {
      audioRef.current?.unlock();
      const w = worldRef.current;
      if (w.screen !== 'playing') return;
      w.panelOpen = false;
      w.journalOpen = false;
      w.subsystems.systemsModalTab = w.subsystems.systemsModalTab === null ? tab : null;
      if (w.subsystems.systemsModalTab !== null) safeExitPointerLock();
      syncHudNow();
    },
    [syncHudNow]
  );

  const handleSelectDialogueChoice = useCallback(
    (choiceId: string) => {
      audioRef.current?.unlock();
      const events: SimEvent[] = [];
      selectDialogueChoice(worldRef.current, choiceId, events);
      dispatchSimEvents(events);
      syncHudNow();
    },
    [dispatchSimEvents, syncHudNow]
  );

  const handleChooseEnding = useCallback(
    (choice: 'shutdown' | 'escape' | 'secret') => {
      audioRef.current?.unlock();
      const events: SimEvent[] = [];
      chooseEnding(worldRef.current, choice, events);
      dispatchSimEvents(events);
    },
    [dispatchSimEvents]
  );

  const handleOpenDoors = useCallback(() => {
    audioRef.current?.unlock();
    const events: SimEvent[] = [];
    openDoors(worldRef.current, events);
    dispatchSimEvents(events);
  }, [dispatchSimEvents]);

  const handleCloseDoors = useCallback(() => {
    audioRef.current?.unlock();
    const events: SimEvent[] = [];
    closeDoors(worldRef.current, events);
    dispatchSimEvents(events);
  }, [dispatchSimEvents]);

  const handleToggleDoors = useCallback(() => {
    audioRef.current?.unlock();
    const events: SimEvent[] = [];
    const ds = worldRef.current.doorState;
    if (ds === 'open' || ds === 'opening') {
      closeDoors(worldRef.current, events);
    } else {
      openDoors(worldRef.current, events);
    }
    dispatchSimEvents(events);
  }, [dispatchSimEvents]);

  const handleTogglePointerLock = useCallback(() => {
    audioRef.current?.unlock();
    const canvas = sceneRef.current?.renderer.domElement;
    if (!canvas || worldRef.current.screen !== 'playing') return;
    if (document.pointerLockElement === canvas) {
      safeExitPointerLock();
      return;
    }
    try {
      const res = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch {
      // Ignore if sandboxed
    }
  }, []);

  const handleSelectFloor = useCallback(
    (floor: number) => {
      audioRef.current?.unlock();
      const events: SimEvent[] = [];
      startElevatorToFloor(worldRef.current, floor, events);
      dispatchSimEvents(events);
    },
    [dispatchSimEvents]
  );

  const handleEmergencyMode = useCallback(() => {
    audioRef.current?.unlock();
    const events: SimEvent[] = [];
    triggerEmergencyMode(worldRef.current, events);
    dispatchSimEvents(events);
  }, [dispatchSimEvents]);

  const handleToggleSound = useCallback(() => {
    handleUpdateSettings({
      ...settingsRef.current,
      soundEnabled: !settingsRef.current.soundEnabled,
    });
  }, [handleUpdateSettings]);

  // Global Keyboard, Mouse Look, PointerLock & Focus Hygiene Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const curScreen = worldRef.current.screen;

      if (curScreen === 'title') {
        if ((code === 'Enter' || code === 'Space') && !document.querySelector('[role="dialog"]')) {
          e.preventDefault();
          handleNewGame();
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        const w = worldRef.current;
        if (curScreen === 'playing') {
          if (w.activeLore) {
            closeActiveLore(w);
            syncHudNow();
          } else if (w.activeBranchDialogue) {
            closeBranchDialogue(w);
            syncHudNow();
          } else if (w.endingChoiceOpen) {
            w.endingChoiceOpen = false;
            syncHudNow();
          } else if (w.subsystems.systemsModalTab !== null) {
            w.subsystems.systemsModalTab = null;
            syncHudNow();
          } else if (w.journalOpen) {
            w.journalOpen = false;
            syncHudNow();
          } else if (w.panelOpen) {
            w.panelOpen = false;
            syncHudNow();
          } else {
            handlePause();
          }
        } else if (curScreen === 'paused') {
          handleResume();
        }
        return;
      }

      if (curScreen !== 'playing') return;

      // Story modal keyboard shortcuts
      const w = worldRef.current;
      if (w.activeBranchDialogue && !e.repeat) {
        if (code === 'Digit1' && w.activeBranchDialogue.choices[0] && !w.activeBranchDialogue.completed) {
          e.preventDefault();
          handleSelectDialogueChoice(w.activeBranchDialogue.choices[0].id);
          return;
        }
        if (code === 'Digit2' && w.activeBranchDialogue.choices[1] && !w.activeBranchDialogue.completed) {
          e.preventDefault();
          handleSelectDialogueChoice(w.activeBranchDialogue.choices[1].id);
          return;
        }
        if (code === 'Digit3' && w.activeBranchDialogue.choices[2] && !w.activeBranchDialogue.completed) {
          e.preventDefault();
          handleSelectDialogueChoice(w.activeBranchDialogue.choices[2].id);
          return;
        }
        if (code === 'KeyE' && w.activeBranchDialogue.completed) {
          e.preventDefault();
          closeBranchDialogue(w);
          syncHudNow();
          return;
        }
      }

      if (code === 'Tab') {
        e.preventDefault();
        handleTogglePanel();
        return;
      }

      if (code === 'KeyJ') {
        e.preventDefault();
        handleToggleJournal();
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handleToggleSound();
        return;
      }

      if (code === 'KeyF') {
        e.preventDefault();
        handleTogglePointerLock();
        return;
      }

      if (!e.repeat && !isAnyModalOpen(w)) {
        if (code === 'KeyC') {
          e.preventDefault();
          crouchEdgeRef.current = true;
        } else if (code === 'KeyL') {
          e.preventDefault();
          audioRef.current?.unlock();
          flashlightEdgeRef.current = true;
        } else if (code === 'KeyQ') {
          e.preventDefault();
          audioRef.current?.unlock();
          listenDoorEdgeRef.current = true;
        } else if (code === 'KeyH') {
          e.preventDefault();
          audioRef.current?.unlock();
          medkitEdgeRef.current = true;
        }
      }

      if (!e.repeat) {
        if (code === 'KeyE') {
          e.preventDefault();
          audioRef.current?.unlock();
          if (w.activeLore) {
            closeActiveLore(w);
            syncHudNow();
          } else if (w.subsystems.systemsModalTab !== null) {
            w.subsystems.systemsModalTab = null;
            syncHudNow();
          } else if (w.journalOpen) {
            w.journalOpen = false;
            syncHudNow();
          } else if (w.panelOpen) {
            w.panelOpen = false;
            syncHudNow();
          } else {
            interactEdgeRef.current = true;
          }
        }
        if (code === 'Space') {
          e.preventDefault();
          audioRef.current?.unlock();
          closeDoorEdgeRef.current = true;
        }
      }

      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown'
      ) {
        e.preventDefault();
      }

      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      const world = worldRef.current;
      if (world.screen !== 'playing' || isAnyModalOpen(world)) return;
      const sens = settingsRef.current.mouseSensitivity || 1.0;
      const canvas = sceneRef.current?.renderer.domElement;

      if (canvas && document.pointerLockElement === canvas) {
        sceneRef.current?.setPointerNDC(0, 0, false);
        mouseDeltaRef.current.yaw -= e.movementX * 0.0022 * sens;
        mouseDeltaRef.current.pitch -= e.movementY * 0.0022 * sens;
        return;
      }

      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          sceneRef.current?.setPointerNDC(ndcX, ndcY, true);
        }
      }

      if (dragLookRef.current.active) {
        const dx = e.clientX - dragLookRef.current.lastX;
        const dy = e.clientY - dragLookRef.current.lastY;
        dragLookRef.current.lastX = e.clientX;
        dragLookRef.current.lastY = e.clientY;
        if (
          Math.hypot(
            e.clientX - dragLookRef.current.startX,
            e.clientY - dragLookRef.current.startY
          ) > 5
        ) {
          dragLookRef.current.moved = true;
        }
        mouseDeltaRef.current.yaw -= dx * 0.0038 * sens;
        mouseDeltaRef.current.pitch -= dy * 0.0038 * sens;
      }
    };

    const onMouseUp = () => {
      if (
        dragLookRef.current.active &&
        !dragLookRef.current.moved &&
        worldRef.current.screen === 'playing' &&
        !isAnyModalOpen(worldRef.current)
      ) {
        sceneRef.current?.refreshLookTarget(worldRef.current);
        if (worldRef.current.lookTarget) {
          interactEdgeRef.current = true;
        }
      }
      dragLookRef.current.active = false;
    };

    const onPointerLockChange = () => {
      const canvas = sceneRef.current?.renderer.domElement;
      const locked = Boolean(canvas && document.pointerLockElement === canvas);
      pointerLockedRef.current = locked;
      if (locked) {
        sceneRef.current?.setPointerNDC(0, 0, false);
      }
      syncHudNow();
    };

    const clearHeld = () => {
      resetHeldInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [
    handleNewGame,
    handlePause,
    handleResume,
    handleSelectDialogueChoice,
    handleToggleJournal,
    handleTogglePanel,
    handleTogglePointerLock,
    handleToggleSound,
    syncHudNow,
  ]);

  // Initialize audio once
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new HorrorAudioEngine();
      audioRef.current.setSettings(settingsRef.current);
    }
  }, []);

  // Mount FirstPersonElevatorScene once when entering gameplay, run loop with software WebGL pacing
  const isInGame = screen !== 'title';
  useEffect(() => {
    if (!isInGame || !mountRef.current) return;

    const scene = new FirstPersonElevatorScene(mountRef.current);
    sceneRef.current = scene;

    let cancelled = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let lastPrompt = worldRef.current.activePrompt;
    let lastDialogueText = worldRef.current.activeDialogue?.text ?? null;
    let lastScreamer = worldRef.current.screamerTimer > 0;

    const afterDraw = (next: () => void) => {
      if (!scene.isSoftwareGl) {
        rafId = requestAnimationFrame(next);
        return;
      }
      const gl = scene.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timerId = window.setTimeout(() => {
          if (!cancelled) rafId = requestAnimationFrame(next);
        }, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (cancelled) {
          gl.deleteSync(sync);
          return;
        }
        if (gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
          gl.deleteSync(sync);
          timerId = window.setTimeout(() => {
            if (!cancelled) rafId = requestAnimationFrame(next);
          }, 80);
        } else {
          timerId = window.setTimeout(poll, 5);
        }
      };
      timerId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      const rawDt = Math.max(0.001, (now - lastTime) * 0.001);
      lastTime = now;
      const dtClamped = Math.min(rawDt, 0.05);

      const world = worldRef.current;

      if (world.screen === 'playing') {
        const held = keysHeldRef.current;
        const touch = touchHeldRef.current;

        let keyYaw = 0;
        let keyPitch = 0;
        const yawSpeed = 2.15;
        const pitchSpeed = 1.45;
        if (held.has('ArrowLeft') || touch.lookLeft) keyYaw += yawSpeed * dtClamped;
        if (held.has('ArrowRight') || touch.lookRight) keyYaw -= yawSpeed * dtClamped;
        if (held.has('ArrowUp')) keyPitch += pitchSpeed * dtClamped;
        if (held.has('ArrowDown')) keyPitch -= pitchSpeed * dtClamped;

        const input: PlayerInput = {
          forward: held.has('KeyW') || touch.forward,
          backward: held.has('KeyS') || touch.backward,
          left: held.has('KeyA') || touch.left,
          right: held.has('KeyD') || touch.right,
          sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
          crouchToggleJustPressed: crouchEdgeRef.current,
          flashlightToggleJustPressed: flashlightEdgeRef.current,
          listenDoorJustPressed: listenDoorEdgeRef.current,
          useMedkitJustPressed: medkitEdgeRef.current,
          yawDelta: mouseDeltaRef.current.yaw + keyYaw,
          pitchDelta: mouseDeltaRef.current.pitch + keyPitch,
          interactJustPressed: interactEdgeRef.current,
          closeDoorJustPressed: closeDoorEdgeRef.current,
        };
        mouseDeltaRef.current.yaw = 0;
        mouseDeltaRef.current.pitch = 0;
        interactEdgeRef.current = false;
        closeDoorEdgeRef.current = false;
        crouchEdgeRef.current = false;
        flashlightEdgeRef.current = false;
        listenDoorEdgeRef.current = false;
        medkitEdgeRef.current = false;

        const events = stepWorld(world, input, rawDt);
        audioRef.current?.updateContinuous(world, dtClamped);
        dispatchSimEvents(events);

        // Render 3D scene & update crosshair raycast target
        scene.updateAndRender(world, dtClamped, now * 0.001);

        const curPrompt = world.activePrompt;
        const curDialogue = world.activeDialogue?.text ?? null;
        const curScreamer = world.screamerTimer > 0;
        const curModalOpen = isAnyModalOpen(world);
        hudSyncAccum += rawDt;

        if (
          hudSyncAccum >= 0.1 ||
          curPrompt !== lastPrompt ||
          curDialogue !== lastDialogueText ||
          curScreamer !== lastScreamer ||
          curModalOpen
        ) {
          hudSyncAccum = 0;
          lastPrompt = curPrompt;
          lastDialogueText = curDialogue;
          lastScreamer = curScreamer;
          syncHudNow();
        }
      } else {
        scene.updateAndRender(world, 0, now * 0.001);
      }

      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      safeExitPointerLock();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [isInGame, dispatchSimEvents, syncHudNow]);

  // Keep audio settings synced
  useEffect(() => {
    audioRef.current?.setSettings(settings);
  }, [settings]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    audioRef.current?.unlock();
    blurActiveElement();
    const world = worldRef.current;
    if (world.screen !== 'playing' || isAnyModalOpen(world)) return;

    const canvas = sceneRef.current?.renderer.domElement;
    if (canvas && document.pointerLockElement === canvas) {
      if (e.button === 0) {
        interactEdgeRef.current = true;
      }
      return;
    }

    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        sceneRef.current?.setPointerNDC(ndcX, ndcY, true);
      }
    }

    dragLookRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    audioRef.current?.unlock();
    if (e.touches.length === 1 && !isAnyModalOpen(worldRef.current)) {
      const t = e.touches[0];
      const canvas = sceneRef.current?.renderer.domElement;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ndcX = ((t.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = -(((t.clientY - rect.top) / rect.height) * 2 - 1);
          sceneRef.current?.setPointerNDC(ndcX, ndcY, true);
        }
      }
      dragLookRef.current = {
        active: true,
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        moved: false,
      };
    }
  };

  const handleCanvasTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      !dragLookRef.current.active ||
      e.touches.length !== 1 ||
      isAnyModalOpen(worldRef.current)
    )
      return;
    const sens = settingsRef.current.mouseSensitivity || 1.0;
    const t = e.touches[0];
    const dx = t.clientX - dragLookRef.current.lastX;
    const dy = t.clientY - dragLookRef.current.lastY;
    dragLookRef.current.lastX = t.clientX;
    dragLookRef.current.lastY = t.clientY;
    if (
      Math.hypot(
        t.clientX - dragLookRef.current.startX,
        t.clientY - dragLookRef.current.startY
      ) > 6
    ) {
      dragLookRef.current.moved = true;
    }
    mouseDeltaRef.current.yaw -= dx * 0.0045 * sens;
    mouseDeltaRef.current.pitch -= dy * 0.0045 * sens;
  };

  const handleCanvasTouchEnd = () => {
    if (
      dragLookRef.current.active &&
      !dragLookRef.current.moved &&
      worldRef.current.screen === 'playing' &&
      !isAnyModalOpen(worldRef.current)
    ) {
      sceneRef.current?.refreshLookTarget(worldRef.current);
      if (worldRef.current.lookTarget) {
        interactEdgeRef.current = true;
      }
    }
    dragLookRef.current.active = false;
  };

  // Build visited floors map for elevator panel
  const visitedMap: Record<number, boolean> = {};
  for (let f = 0; f <= 20; f++) {
    visitedMap[f] = Boolean(worldRef.current.floors[f]?.visited);
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060508]">
      {screen === 'title' ? (
        <TitleScreen
          hasSave={savedFloor !== null}
          savedFloor={savedFloor}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
        />
      ) : (
        <>
          {/* Isolated WebGL mount container */}
          <div
            ref={mountRef}
            onMouseDown={handleCanvasMouseDown}
            onTouchStart={handleCanvasTouchStart}
            onTouchMove={handleCanvasTouchMove}
            onTouchEnd={handleCanvasTouchEnd}
            className="w-full h-full bg-[#060508]"
          />

          {settings.scanlines && <div className="scanlines-overlay fixed inset-0 z-10" />}

          <GameHUD
            hud={hud}
            settings={settings}
            onTogglePanel={handleTogglePanel}
            onToggleJournal={handleToggleJournal}
            onOpenSystems={() => handleOpenSystems('fusebox')}
            onToggleFlashlight={() => {
              audioRef.current?.unlock();
              flashlightEdgeRef.current = true;
            }}
            onToggleCrouch={() => {
              crouchEdgeRef.current = true;
            }}
            onListenDoor={() => {
              audioRef.current?.unlock();
              listenDoorEdgeRef.current = true;
            }}
            onUseMedkit={() => {
              audioRef.current?.unlock();
              medkitEdgeRef.current = true;
            }}
            onTogglePointerLock={handleTogglePointerLock}
            onToggleSound={handleToggleSound}
            onPause={handlePause}
            onToggleDoors={handleToggleDoors}
            onInteract={() => {
              audioRef.current?.unlock();
              if (worldRef.current.panelOpen) {
                worldRef.current.panelOpen = false;
                syncHudNow();
              } else {
                interactEdgeRef.current = true;
              }
            }}
            onTouchAction={(action, active) => {
              audioRef.current?.unlock();
              touchHeldRef.current[action] = active;
            }}
          />

          {hud.panelOpen && screen === 'playing' && (
            <ElevatorPanelModal
              currentFloor={hud.currentFloor}
              elevatorState={hud.elevatorState}
              doorState={hud.doorState}
              doorIntegrity={hud.doorIntegrity}
              power={hud.power}
              emergencyCooldown={hud.emergencyCooldown}
              unlockedMinFloor={hud.unlockedMinFloor}
              brokenButtons={worldRef.current.subsystems.brokenButtons}
              blownFuse={hud.blownFuse}
              passengers={worldRef.current.passengers}
              visitedFloors={visitedMap}
              onSelectFloor={handleSelectFloor}
              onOpenDoors={handleOpenDoors}
              onCloseDoors={handleCloseDoors}
              onEmergencyMode={handleEmergencyMode}
              onOpenFusebox={() => {
                worldRef.current.panelOpen = false;
                worldRef.current.subsystems.systemsModalTab = 'fusebox';
                syncHudNow();
              }}
              onClosePanel={() => {
                worldRef.current.panelOpen = false;
                syncHudNow();
              }}
            />
          )}

          {screen === 'playing' && worldRef.current.subsystems.systemsModalTab !== null && (
            <CabinSystemsModal
              tab={worldRef.current.subsystems.systemsModalTab}
              world={worldRef.current}
              onChangeTab={(nextTab) => {
                worldRef.current.subsystems.systemsModalTab = nextTab;
                syncHudNow();
              }}
              onToggleRadio={() => {
                audioRef.current?.unlock();
                const w = worldRef.current;
                if (w.subsystems.radioOn) {
                  w.subsystems.radioOn = false;
                  syncHudNow();
                } else {
                  const evs: SimEvent[] = [];
                  setRadioChannel(w, w.subsystems.radioChannel, evs);
                  dispatchSimEvents(evs);
                }
              }}
              onSelectRadioChannel={(ch) => {
                audioRef.current?.unlock();
                const evs: SimEvent[] = [];
                setRadioChannel(worldRef.current, ch, evs);
                dispatchSimEvents(evs);
              }}
              onToggleCabinLight={() => {
                audioRef.current?.unlock();
                const evs: SimEvent[] = [];
                toggleCabinLight(worldRef.current, evs);
                dispatchSimEvents(evs);
              }}
              onRepairFuse={() => {
                audioRef.current?.unlock();
                const evs: SimEvent[] = [];
                repairCabinFuse(worldRef.current, evs);
                dispatchSimEvents(evs);
              }}
              onRepairButton={(fl) => {
                audioRef.current?.unlock();
                const evs: SimEvent[] = [];
                repairBrokenButton(worldRef.current, fl, evs);
                dispatchSimEvents(evs);
              }}
              onEmergencyMode={handleEmergencyMode}
              onClose={() => {
                worldRef.current.subsystems.systemsModalTab = null;
                syncHudNow();
              }}
            />
          )}

          {screen === 'playing' &&
            (worldRef.current.activeLore || worldRef.current.journalOpen) && (
              <LoreModal
                activeLore={worldRef.current.activeLore}
                journalOpen={worldRef.current.journalOpen}
                collectedLore={worldRef.current.collectedLore}
                quests={worldRef.current.quests}
                keys={worldRef.current.player.keys}
                consequences={worldRef.current.consequences}
                chapter={worldRef.current.chapter}
                secretCluesCount={worldRef.current.secretCluesCount}
                passengers={worldRef.current.passengers}
                onCloseLore={() => {
                  closeActiveLore(worldRef.current);
                  syncHudNow();
                }}
                onCloseJournal={() => {
                  worldRef.current.journalOpen = false;
                  syncHudNow();
                }}
              />
            )}

          {screen === 'playing' && worldRef.current.activeBranchDialogue && (
            <DialogueModal
              dialogue={worldRef.current.activeBranchDialogue}
              onSelectChoice={handleSelectDialogueChoice}
              onClose={() => {
                closeBranchDialogue(worldRef.current);
                syncHudNow();
              }}
            />
          )}

          {screen === 'playing' && worldRef.current.endingChoiceOpen && (
            <EndingChoiceModal
              secretCluesCount={worldRef.current.secretCluesCount}
              memoryRestored={worldRef.current.consequences.memoryRestored}
              rescuedCount={worldRef.current.passengers.filter((p) => p.hp > 0).length}
              refusedCount={worldRef.current.consequences.refusedSurvivorNames.length}
              onChooseEnding={handleChooseEnding}
              onClose={() => {
                worldRef.current.endingChoiceOpen = false;
                syncHudNow();
              }}
            />
          )}

          {screen === 'paused' && (
            <PauseModal
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onResume={handleResume}
              onRestart={handleNewGame}
              onMainMenu={handleMainMenu}
            />
          )}

          {screen === 'gameover' && endSnapshot && (
            <EndModal
              outcome={endSnapshot.outcome}
              endingType={endSnapshot.endingType}
              defeatReason={endSnapshot.defeatReason}
              currentFloor={endSnapshot.currentFloor}
              rescuedCount={endSnapshot.rescuedCount}
              doorIntegrity={endSnapshot.doorIntegrity}
              elapsedSeconds={endSnapshot.elapsedSeconds}
              loreCount={endSnapshot.loreCount}
              secretCluesCount={endSnapshot.secretCluesCount}
              consequences={endSnapshot.consequences}
              onRestart={handleNewGame}
              onMainMenu={handleMainMenu}
            />
          )}
        </>
      )}
    </div>
  );
}
