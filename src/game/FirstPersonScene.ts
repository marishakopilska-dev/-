import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createApartmentDoorTexture,
  createButtonTexture,
  createCabinFloorTexture,
  createCabinWallTexture,
  createCorridorFloorTexture,
  createCorridorWallTexture,
  createCrtMonitorTexture,
  createDoorLeafTexture,
  createExitGateTexture,
  createFloorInteractableTexture,
  createFuseBoxTexture,
  createInnerGrilleTexture,
  createItemSpriteTexture,
  createLedDisplayTexture,
  createLightSwitchTexture,
  createLoreSpriteTexture,
  createMetroCarTexture,
  createMirrorTexture,
  createMonsterSpriteTexture,
  createObstacleTexture,
  createPlaqueTexture,
  createRadioTexture,
  createServerRackTexture,
  createShaftTexture,
  createSurvivorSpriteTexture,
} from './pixelTextures';
import { SimEvent } from './rules';
import { LORE_ENTRIES } from './storyData';
import {
  CABIN_HALF_D,
  CABIN_HALF_W,
  CABIN_HEIGHT,
  ChapterId,
  CORRIDOR_END_Z,
  CORRIDOR_HALF_W,
  CORRIDOR_HEIGHT,
  DOOR_Z,
  GameWorld,
  ItemType,
  LookTarget,
  LoreKind,
  MonsterType,
  PLAYER_CROUCH_EYE_Y,
  PLAYER_EYE_Y,
  SurvivorRole,
} from './types';

interface PanelButtonRecord {
  key: string;
  label: string;
  target: NonNullable<LookTarget>;
  mesh: THREE.Mesh;
  baseX: number;
  defaultLabel: string;
  defaultKind: 'normal' | 'danger' | 'exit';
  lastState: string;
}

interface EntitySpriteSlot {
  group: THREE.Group;
  plane: THREE.Mesh;
  shadow: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  lastKey: string;
}

interface ParticleSlot {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface DustMote {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

const _raycaster = new THREE.Raycaster();
const _centerNDC = new THREE.Vector2(0, 0);
const _lookDir = new THREE.Vector3();

const LORE_ACTION_LABELS: Record<LoreKind, string> = {
  note: 'Прочитать записку',
  diary: 'Открыть дневник',
  cassette: 'Прослушать кассету',
  photo: 'Осмотреть фотографию',
  document: 'Изучить документ',
  phone: 'Ответить на звонок',
};

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FirstPersonElevatorScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private mountEl: HTMLElement;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private currentEyeY = PLAYER_EYE_Y;

  // Lights
  private hemiLight!: THREE.HemisphereLight;
  private cabinLight!: THREE.PointLight;
  private emergencyBeaconLight!: THREE.PointLight;
  private flashlight!: THREE.SpotLight;
  private corridorLights: THREE.PointLight[] = [];
  private corridorLampMeshes: THREE.Mesh[] = [];
  private cabinBulbMesh!: THREE.Mesh;
  private ventFanGroup!: THREE.Group;

  // Soviet cabin interactive gadgets
  private fuseBoxMat!: THREE.MeshBasicMaterial;
  private lastFuseBlown = false;
  private lightSwitchMat!: THREE.MeshBasicMaterial;
  private lastLightOn = true;
  private radioMat!: THREE.MeshBasicMaterial;
  private lastRadioKey = '';
  private crtMat!: THREE.MeshBasicMaterial;
  private lastCrtGlitch = false;

  // Cabin mirror, inner grille, doors & indicator
  private mirrorMat!: THREE.MeshBasicMaterial;
  private lastMirrorShadow = false;
  private leftGrille!: THREE.Mesh;
  private rightGrille!: THREE.Mesh;
  private leftDoor!: THREE.Mesh;
  private rightDoor!: THREE.Mesh;
  private doorMat!: THREE.MeshStandardMaterial;
  private lastDoorScratches = -1;
  private ledDisplayMat!: THREE.MeshBasicMaterial;
  private lastLedKey = '';

  // Shaft & Corridor groups
  private shaftGroup!: THREE.Group;
  private shaftWallsMat!: THREE.MeshStandardMaterial;
  private corridorGroup!: THREE.Group;
  private corridorWallMat!: THREE.MeshStandardMaterial;
  private corridorFloorMat!: THREE.MeshStandardMaterial;
  private chapterGroups: Record<ChapterId, THREE.Group> = {} as Record<ChapterId, THREE.Group>;
  private exitGateGroup!: THREE.Group;
  private exitGateCollider!: THREE.Mesh;
  private lastCorridorKey = '';

  // Physical 3D Panel buttons & raycast list
  private panelButtons: PanelButtonRecord[] = [];
  private interactableMeshes: THREE.Object3D[] = [];
  private textureCache = new Map<string, THREE.Texture>();

  // Pooled 3D Obstacles, Floor Interactables, & Shifting Prop
  private obstacleMeshes: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; lastKind: string }[] = [];
  private floorInteractMeshes: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    lastKey: string;
  }[] = [];
  private movingPropGroup!: THREE.Group;

  // Entity sprite pools & anomaly slots
  private monsterSlots: EntitySpriteSlot[] = [];
  private survivorSlots: EntitySpriteSlot[] = [];
  private passengerSlots: EntitySpriteSlot[] = [];
  private itemSlots: EntitySpriteSlot[] = [];
  private loreSlots: EntitySpriteSlot[] = [];
  private phantomSlot!: EntitySpriteSlot;
  private doorGhostSlot!: EntitySpriteSlot;

  private itemColliders: { mesh: THREE.Mesh; id: string; itemType: ItemType }[] = [];
  private loreColliders: {
    mesh: THREE.Mesh;
    id: string;
    loreId: string;
    loreKind: LoreKind;
    title: string;
  }[] = [];
  private survivorColliders: { mesh: THREE.Mesh; id: string; name: string }[] = [];
  private anomalyCollider!: THREE.Mesh;

  // Particle pool & dust
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private dustMotes: DustMote[] = [];

  private pointerNDC = new THREE.Vector2(0, 0);
  private usePointerNDC = false;

  constructor(mountEl: HTMLElement) {
    this.mountEl = mountEl;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;
    this.renderer.domElement.className = 'pixel-canvas w-full h-full block cursor-crosshair';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050407);
    this.scene.fog = new THREE.FogExp2(0x050407, 0.086);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 45);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.buildLights();
    this.buildElevatorCabin();
    this.buildShaft();
    this.buildCorridor();
    this.buildPools();

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(mountEl);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public handleResize(): void {
    const rect = this.mountEl.getBoundingClientRect();
    const w = Math.max(160, rect.width || window.innerWidth);
    const h = Math.max(160, rect.height || window.innerHeight);
    const aspect = w / h;

    const internalH = 270;
    const internalW = Math.max(160, Math.round(internalH * aspect));

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(internalW, internalH, false);
  }

  private buildLights(): void {
    this.hemiLight = new THREE.HemisphereLight(0x282634, 0x0f0d11, 0.56);
    this.scene.add(this.hemiLight);

    this.cabinLight = new THREE.PointLight(0xffcf7a, 2.2, 6.8, 1.8);
    this.cabinLight.position.set(0, CABIN_HEIGHT - 0.18, 0.05);
    this.scene.add(this.cabinLight);

    this.emergencyBeaconLight = new THREE.PointLight(0xdc2626, 0.65, 5.5, 1.8);
    this.emergencyBeaconLight.position.set(0, CABIN_HEIGHT - 0.25, DOOR_Z + 0.22);
    this.scene.add(this.emergencyBeaconLight);

    this.flashlight = new THREE.SpotLight(0xfff0c2, 3.8, 19, Math.PI / 5.0, 0.55, 1.5);
    this.flashlight.position.set(0.12, -0.08, 0);
    this.flashlight.target.position.set(0, -0.08, -6);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);
  }

  private buildElevatorCabin(): void {
    const cabin = new THREE.Group();

    const wallTex = createCabinWallTexture();
    const floorTex = createCabinFloorTexture();
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      color: 0xffffff,
      roughness: 0.74,
      metalness: 0.42,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.5,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c1d,
      roughness: 0.55,
      metalness: 0.65,
    });

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(CABIN_HALF_W * 2, CABIN_HALF_D * 2),
      floorMat
    );
    floorMesh.rotation.x = -Math.PI / 2;
    cabin.add(floorMesh);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.18), trimMat);
    sill.position.set(0, 0.02, DOOR_Z);
    cabin.add(sill);

    const ceilMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(CABIN_HALF_W * 2, CABIN_HALF_D * 2),
      trimMat
    );
    ceilMesh.rotation.x = Math.PI / 2;
    ceilMesh.position.y = CABIN_HEIGHT;
    cabin.add(ceilMesh);

    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.28), trimMat);
    cage.position.set(0, CABIN_HEIGHT - 0.03, 0.05);
    cabin.add(cage);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    this.cabinBulbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.035, 0.16), bulbMat);
    this.cabinBulbMesh.position.set(0, CABIN_HEIGHT - 0.065, 0.05);
    cabin.add(this.cabinBulbMesh);

    this.ventFanGroup = new THREE.Group();
    this.ventFanGroup.position.set(-0.55, CABIN_HEIGHT - 0.02, -0.55);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.05), trimMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.32), trimMat);
    this.ventFanGroup.add(blade1, blade2);
    cabin.add(this.ventFanGroup);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(CABIN_HALF_D * 2, CABIN_HEIGHT), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-CABIN_HALF_W, CABIN_HEIGHT / 2, 0);
    cabin.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(CABIN_HALF_D * 2, CABIN_HEIGHT), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(CABIN_HALF_W, CABIN_HEIGHT / 2, 0);
    cabin.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(CABIN_HALF_W * 2, CABIN_HEIGHT), wallMat);
    backWall.rotation.y = Math.PI;
    backWall.position.set(0, CABIN_HEIGHT / 2, CABIN_HALF_D);
    cabin.add(backWall);

    const plaqueWeight = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.28),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture('weight') })
    );
    plaqueWeight.rotation.y = Math.PI / 2;
    plaqueWeight.position.set(-CABIN_HALF_W + 0.015, 1.88, -0.65);
    cabin.add(plaqueWeight);

    const plaqueRules = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.28),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture('rules') })
    );
    plaqueRules.rotation.y = Math.PI;
    plaqueRules.position.set(0.55, 1.75, CABIN_HALF_D - 0.015);
    cabin.add(plaqueRules);

    this.mirrorMat = new THREE.MeshBasicMaterial({
      map: this.getEntityTex('mirror_0', () => createMirrorTexture(false)),
    });
    const mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.72), this.mirrorMat);
    mirrorMesh.rotation.y = Math.PI / 2;
    mirrorMesh.position.set(-CABIN_HALF_W + 0.018, 1.56, 0.18);
    cabin.add(mirrorMesh);

    // Interactive Cabin Gadgets:
    // 1. Fuse Box on Left Wall
    this.fuseBoxMat = new THREE.MeshBasicMaterial({
      map: this.getEntityTex('fusebox_0', () => createFuseBoxTexture(false)),
    });
    const fuseBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.34), this.fuseBoxMat);
    fuseBoxMesh.position.set(-CABIN_HALF_W + 0.03, 1.32, -0.78);
    fuseBoxMesh.userData.cabinGadget = 'fusebox';
    cabin.add(fuseBoxMesh);
    this.interactableMeshes.push(fuseBoxMesh);

    // 2. Cabin Light Switch next to Door
    this.lightSwitchMat = new THREE.MeshBasicMaterial({
      map: this.getEntityTex('lswitch_1', () => createLightSwitchTexture(true)),
    });
    const lightSwitchMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.04), this.lightSwitchMat);
    lightSwitchMesh.position.set(-0.82, 1.38, DOOR_Z + 0.14);
    lightSwitchMesh.userData.cabinGadget = 'lightswitch';
    cabin.add(lightSwitchMesh);
    this.interactableMeshes.push(lightSwitchMesh);

    // 3. Soviet Radio Receiver on Left-Rear Ledge
    this.radioMat = new THREE.MeshBasicMaterial({
      map: this.getEntityTex('radio_0_1', () => createRadioTexture(false, 1)),
    });
    const radioMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.12), this.radioMat);
    radioMesh.position.set(-0.85, 1.24, CABIN_HALF_D - 0.09);
    radioMesh.userData.cabinGadget = 'radio';
    cabin.add(radioMesh);
    this.interactableMeshes.push(radioMesh);

    // 4. Uncanny CRT Monitor above front-right corner
    this.crtMat = new THREE.MeshBasicMaterial({
      map: this.getEntityTex('crt_0', () => createCrtMonitorTexture(false)),
    });
    const crtMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.14), this.crtMat);
    crtMesh.position.set(0.84, 1.98, DOOR_Z + 0.16);
    crtMesh.userData.cabinGadget = 'crt';
    cabin.add(crtMesh);
    this.interactableMeshes.push(crtMesh);

    // Handrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.85 });
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.04), railMat);
    backRail.position.set(0, 0.92, CABIN_HALF_D - 0.08);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.3), railMat);
    leftRail.position.set(-CABIN_HALF_W + 0.08, 0.92, 0.1);
    cabin.add(backRail, leftRail);

    // Front doorway framing
    const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.45, CABIN_HEIGHT, 0.24), wallMat);
    leftJamb.position.set(-1.125, CABIN_HEIGHT / 2, DOOR_Z);
    const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.45, CABIN_HEIGHT, 0.24), wallMat);
    rightJamb.position.set(1.125, CABIN_HEIGHT / 2, DOOR_Z);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 0.24), wallMat);
    lintel.position.set(0, CABIN_HEIGHT - 0.225, DOOR_Z);
    cabin.add(leftJamb, rightJamb, lintel);

    this.ledDisplayMat = new THREE.MeshBasicMaterial({
      map: createLedDisplayTexture('20', false, false),
    });
    const ledBox = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.21), this.ledDisplayMat);
    ledBox.position.set(0, CABIN_HEIGHT - 0.22, DOOR_Z + 0.13);
    cabin.add(ledBox);

    const beaconMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    beaconMesh.position.set(-0.62, CABIN_HEIGHT - 0.2, DOOR_Z + 0.13);
    cabin.add(beaconMesh);

    const grilleMat = new THREE.MeshStandardMaterial({
      map: createInnerGrilleTexture(),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.5,
      metalness: 0.75,
      side: THREE.DoubleSide,
    });
    this.leftGrille = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.08), grilleMat);
    this.leftGrille.position.set(-0.45, 1.04, DOOR_Z + 0.08);
    this.rightGrille = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.08), grilleMat);
    this.rightGrille.position.set(0.45, 1.04, DOOR_Z + 0.08);
    cabin.add(this.leftGrille, this.rightGrille);

    this.doorMat = new THREE.MeshStandardMaterial({
      map: createDoorLeafTexture(0),
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.65,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.leftDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.1), this.doorMat);
    this.leftDoor.position.set(-0.46, 1.05, DOOR_Z);
    this.leftDoor.userData.elevatorDoor = true;
    this.rightDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.1), this.doorMat);
    this.rightDoor.position.set(0.46, 1.05, DOOR_Z);
    this.rightDoor.userData.elevatorDoor = true;
    cabin.add(this.leftDoor, this.rightDoor);
    this.interactableMeshes.push(this.leftDoor, this.rightDoor);

    this.buildWallControlPanel(cabin);

    const dustGeo = new THREE.BoxGeometry(0.015, 0.015, 0.015);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.42 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(dustGeo, dustMat);
      const bx = ((i * 37) % 20 - 10) * 0.11;
      const by = 0.4 + ((i * 23) % 18) * 0.11;
      const bz = ((i * 19) % 20 - 10) * 0.11;
      m.position.set(bx, by, bz);
      cabin.add(m);
      this.dustMotes.push({ mesh: m, baseX: bx, baseY: by, baseZ: bz, phase: i * 0.7, speed: 0.6 + (i % 5) * 0.15 });
    }

    this.scene.add(cabin);
  }

  private buildWallControlPanel(cabin: THREE.Group): void {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(CABIN_HALF_W - 0.13, 1.38, -0.6);
    panelGroup.rotation.y = -Math.PI / 2 - 0.22;

    const casing = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.15, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x1a1d1f, roughness: 0.48, metalness: 0.7 })
    );
    panelGroup.add(casing);

    const cols = 3;
    const btnSize = 0.115;
    const gapX = 0.21;
    const gapY = 0.118;

    for (let idx = 0; idx <= 20; idx++) {
      const floor = 20 - idx;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = (col - 1) * gapX;
      const by = 0.44 - row * gapY;
      const kind = floor === 0 ? 'exit' : 'normal';
      const tex = this.getButtonTex(String(floor), kind);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(btnSize, btnSize, 0.028), mat);
      mesh.position.set(bx, by, 0.032);
      panelGroup.add(mesh);

      const rec: PanelButtonRecord = {
        key: `floor_${floor}`,
        label: floor === 0 ? 'Этаж 0 (ЯДРО-0)' : `Этаж ${floor}`,
        target: { kind: 'button_floor', floor, label: floor === 0 ? 'Этаж 0 (Ядро-0)' : `Этаж ${floor}` },
        mesh,
        baseX: 0.032,
        defaultLabel: String(floor),
        defaultKind: kind,
        lastState: '',
      };
      mesh.userData.panelButton = rec;
      this.panelButtons.push(rec);
      this.interactableMeshes.push(mesh);
    }

    const actionDefs: { key: string; text: string; x: number; kind: 'normal' | 'danger'; target: NonNullable<LookTarget> }[] = [
      { key: 'open', text: 'ОТКР', x: -0.22, kind: 'normal', target: { kind: 'button_open', label: 'Открыть двери' } },
      { key: 'close', text: 'ЗАКР', x: 0, kind: 'normal', target: { kind: 'button_close', label: 'Закрыть двери' } },
      { key: 'emergency', text: 'АВАР', x: 0.22, kind: 'danger', target: { kind: 'button_emergency', label: 'Аварийный режим' } },
    ];

    for (const def of actionDefs) {
      const tex = this.getButtonTex(def.text, def.kind);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.115, 0.028), mat);
      mesh.position.set(def.x, -0.45, 0.032);
      panelGroup.add(mesh);

      const rec: PanelButtonRecord = {
        key: def.key,
        label: def.target.label,
        target: def.target,
        mesh,
        baseX: 0.032,
        defaultLabel: def.text,
        defaultKind: def.kind,
        lastState: '',
      };
      mesh.userData.panelButton = rec;
      this.panelButtons.push(rec);
      this.interactableMeshes.push(mesh);
    }

    cabin.add(panelGroup);
  }

  private getButtonTex(
    label: string,
    state: 'normal' | 'current' | 'target' | 'hovered' | 'pressed' | 'danger' | 'exit' | 'locked' | 'broken'
  ): THREE.Texture {
    const k = `btn_${label}_${state}`;
    let tex = this.textureCache.get(k);
    if (!tex) {
      tex = createButtonTexture(label, state);
      this.textureCache.set(k, tex);
    }
    return tex;
  }

  private buildShaft(): void {
    this.shaftGroup = new THREE.Group();
    const shaftTex = createShaftTexture();
    this.shaftWallsMat = new THREE.MeshStandardMaterial({
      map: shaftTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.2,
      side: THREE.BackSide,
    });
    const shaftBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 14, 3.2), this.shaftWallsMat);
    shaftBox.position.set(0, 1.2, DOOR_Z - 1.7);
    this.shaftGroup.add(shaftBox);
    this.shaftGroup.visible = false;
    this.scene.add(this.shaftGroup);
  }

  private buildCorridor(): void {
    this.corridorGroup = new THREE.Group();

    this.corridorWallMat = new THREE.MeshStandardMaterial({
      map: createCorridorWallTexture(false, 1),
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.08,
    });
    this.corridorFloorMat = new THREE.MeshStandardMaterial({
      map: createCorridorFloorTexture(1),
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.12,
    });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x111015, roughness: 0.9, metalness: 0.1 });

    const corLen = Math.abs(CORRIDOR_END_Z - DOOR_Z);
    const midZ = (DOOR_Z + CORRIDOR_END_Z) / 2;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(CORRIDOR_HALF_W * 2, corLen), this.corridorFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, midZ);
    this.corridorGroup.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(CORRIDOR_HALF_W * 2, corLen), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, CORRIDOR_HEIGHT, midZ);
    this.corridorGroup.add(ceil);

    const endWall = new THREE.Mesh(new THREE.PlaneGeometry(CORRIDOR_HALF_W * 2, CORRIDOR_HEIGHT), this.corridorWallMat);
    endWall.position.set(0, CORRIDOR_HEIGHT / 2, CORRIDOR_END_Z);
    this.corridorGroup.add(endWall);

    const leftSegs: [number, number][] = [
      [DOOR_Z, -5.5],
      [-8.5, -18.5],
      [-21.5, CORRIDOR_END_Z],
    ];
    for (const [zStart, zEnd] of leftSegs) {
      const len = Math.abs(zEnd - zStart);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(len, CORRIDOR_HEIGHT), this.corridorWallMat);
      wall.rotation.y = Math.PI / 2;
      wall.position.set(-CORRIDOR_HALF_W, CORRIDOR_HEIGHT / 2, (zStart + zEnd) / 2);
      this.corridorGroup.add(wall);
    }

    const rightSegs: [number, number][] = [
      [DOOR_Z, -12.5],
      [-15.5, CORRIDOR_END_Z],
    ];
    for (const [zStart, zEnd] of rightSegs) {
      const len = Math.abs(zEnd - zStart);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(len, CORRIDOR_HEIGHT), this.corridorWallMat);
      wall.rotation.y = -Math.PI / 2;
      wall.position.set(CORRIDOR_HALF_W, CORRIDOR_HEIGHT / 2, (zStart + zEnd) / 2);
      this.corridorGroup.add(wall);
    }

    this.buildSideRoom(-1, -7.0, this.corridorFloorMat, ceilMat);
    this.buildSideRoom(1, -14.0, this.corridorFloorMat, ceilMat);
    this.buildSideRoom(-1, -20.0, this.corridorFloorMat, ceilMat);

    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x2f3540, roughness: 0.5, metalness: 0.7 });
    const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, corLen, 8), pipeMat);
    pipe1.rotation.x = Math.PI / 2;
    pipe1.position.set(-1.35, CORRIDOR_HEIGHT - 0.14, midZ);
    this.corridorGroup.add(pipe1);

    const lampZs = [-4.2, -11.2, -18.2];
    for (const lz of lampZs) {
      const lampMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.05, 0.16),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      lampMesh.position.set(0, CORRIDOR_HEIGHT - 0.04, lz);
      this.corridorGroup.add(lampMesh);
      this.corridorLampMeshes.push(lampMesh);

      const pLight = new THREE.PointLight(0xfde68a, 1.2, 8.5, 1.8);
      pLight.position.set(0, CORRIDOR_HEIGHT - 0.25, lz);
      this.corridorGroup.add(pLight);
      this.corridorLights.push(pLight);
    }

    this.buildChapterPropGroups();

    // Floor 0 Terminal
    this.exitGateGroup = new THREE.Group();
    const exitMat = new THREE.MeshBasicMaterial({ map: createExitGateTexture() });
    const gateMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.3), exitMat);
    gateMesh.position.set(0, 1.15, -18.2);
    this.exitGateGroup.add(gateMesh);

    this.exitGateCollider = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.3, 0.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.exitGateCollider.position.copy(gateMesh.position);
    this.exitGateCollider.userData.exitGate = true;
    this.exitGateGroup.add(this.exitGateCollider);
    this.interactableMeshes.push(this.exitGateCollider);

    const exitLight = new THREE.PointLight(0x10b981, 3.0, 10, 1.5);
    exitLight.position.set(0, 2.0, -17.4);
    this.exitGateGroup.add(exitLight);

    this.exitGateGroup.visible = false;
    this.corridorGroup.add(this.exitGateGroup);

    // Psychological Shifting Prop (Composite wheelchair/chair group)
    this.movingPropGroup = new THREE.Group();
    const propMat = new THREE.MeshStandardMaterial({ color: 0x3f2d24, roughness: 0.78 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), propMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.06), propMat);
    back.position.set(0, 0.75, -0.2);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), metalMat);
    leg1.position.set(-0.2, 0.23, 0.2);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), metalMat);
    leg2.position.set(0.2, 0.23, 0.2);
    this.movingPropGroup.add(seat, back, leg1, leg2);
    this.movingPropGroup.visible = false;
    this.corridorGroup.add(this.movingPropGroup);

    this.scene.add(this.corridorGroup);
  }

  private buildChapterPropGroups(): void {
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.85 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.5, metalness: 0.6 });
    const paleHospital = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.9 });

    const ch1 = new THREE.Group();
    const aptPositions: [number, number, string][] = [
      [-CORRIDOR_HALF_W + 0.02, -3.8, '77'],
      [CORRIDOR_HALF_W - 0.02, -4.2, '78'],
      [CORRIDOR_HALF_W - 0.02, -9.8, '79'],
      [-CORRIDOR_HALF_W + 0.02, -12.5, '80'],
      [CORRIDOR_HALF_W - 0.02, -18.2, '81'],
    ];
    for (const [ax, az, label] of aptPositions) {
      const door = new THREE.Mesh(
        new THREE.PlaneGeometry(1.0, 2.05),
        new THREE.MeshStandardMaterial({ map: createApartmentDoorTexture(label), color: 0xffffff, roughness: 0.78 })
      );
      door.rotation.y = ax < 0 ? Math.PI / 2 : -Math.PI / 2;
      door.position.set(ax, 1.025, az);
      ch1.add(door);
    }
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.6), darkWood);
    table.position.set(-2.9, 0.375, -7.2);
    ch1.add(table);
    this.chapterGroups[1] = ch1;
    this.corridorGroup.add(ch1);

    const ch2 = new THREE.Group();
    for (const pz of [-5.2, -9.5, -13.8, -17.5]) {
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.35, CORRIDOR_HEIGHT, 0.35), concreteMat);
      colL.position.set(-1.32, CORRIDOR_HEIGHT / 2, pz);
      const colR = new THREE.Mesh(new THREE.BoxGeometry(0.35, CORRIDOR_HEIGHT, 0.35), concreteMat);
      colR.position.set(1.32, CORRIDOR_HEIGHT / 2, pz);
      ch2.add(colL, colR);
    }
    const trainCar = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.1, 4.6),
      new THREE.MeshStandardMaterial({ map: createMetroCarTexture(), roughness: 0.55, metalness: 0.4 })
    );
    trainCar.position.set(2.9, 1.05, -14.0);
    ch2.add(trainCar);
    this.chapterGroups[2] = ch2;
    this.corridorGroup.add(ch2);

    const ch3 = new THREE.Group();
    for (const [bx, bz] of [[-2.8, -7.0], [2.8, -14.0], [-2.8, -20.0]]) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.8), paleHospital);
      bed.position.set(bx, 0.225, bz);
      const opLamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.08, 12),
        new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
      );
      opLamp.position.set(bx, 2.15, bz);
      ch3.add(bed, opLamp);
    }
    const morgueBlock = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.1, 2.2), darkSteel);
    morgueBlock.position.set(-3.6, 1.05, -20.0);
    ch3.add(morgueBlock);
    this.chapterGroups[3] = ch3;
    this.corridorGroup.add(ch3);

    const ch4 = new THREE.Group();
    for (const rz of [-4.5, -8.5, -12.5, -16.5, -20.5]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_HALF_W * 2, 0.22, 0.22), darkSteel);
      rib.position.set(0, CORRIDOR_HEIGHT - 0.12, rz);
      ch4.add(rib);
    }
    const rackMat = new THREE.MeshBasicMaterial({ map: createServerRackTexture() });
    for (const [rx, rz] of [[-3.1, -6.5], [-3.1, -7.5], [3.1, -13.5], [3.1, -14.5]]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.0, 0.8), rackMat);
      rack.position.set(rx, 1.0, rz);
      ch4.add(rack);
    }
    this.chapterGroups[4] = ch4;
    this.corridorGroup.add(ch4);

    const ch5 = new THREE.Group();
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 });
    const innerShadowMat = new THREE.MeshBasicMaterial({ color: 0x05080b });
    for (const [tx, tz] of [[-2.9, -7.0], [2.9, -14.0]]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 10), glassMat);
      tube.position.set(tx, 1.1, tz);
      const fig = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.22), innerShadowMat);
      fig.position.set(tx, 1.0, tz);
      ch5.add(tube, fig);
    }
    this.chapterGroups[5] = ch5;
    this.corridorGroup.add(ch5);

    for (let c = 1; c <= 5; c++) this.chapterGroups[c as ChapterId].visible = c === 1;
  }

  private buildSideRoom(side: -1 | 1, centerZ: number, floorMat: THREE.Material, ceilMat: THREE.Material): void {
    const roomW = 2.4;
    const roomD = 3.0;
    const startX = side * CORRIDOR_HALF_W;
    const centerX = startX + side * (roomW / 2);

    const rFloor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
    rFloor.rotation.x = -Math.PI / 2;
    rFloor.position.set(centerX, 0, centerZ);
    this.corridorGroup.add(rFloor);

    const rCeil = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilMat);
    rCeil.rotation.x = Math.PI / 2;
    rCeil.position.set(centerX, CORRIDOR_HEIGHT, centerZ);
    this.corridorGroup.add(rCeil);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(roomD, CORRIDOR_HEIGHT), this.corridorWallMat);
    back.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    back.position.set(startX + side * roomW, CORRIDOR_HEIGHT / 2, centerZ);
    this.corridorGroup.add(back);

    const side1 = new THREE.Mesh(new THREE.PlaneGeometry(roomW, CORRIDOR_HEIGHT), this.corridorWallMat);
    side1.position.set(centerX, CORRIDOR_HEIGHT / 2, centerZ - roomD / 2);
    const side2 = new THREE.Mesh(new THREE.PlaneGeometry(roomW, CORRIDOR_HEIGHT), this.corridorWallMat);
    side2.rotation.y = Math.PI;
    side2.position.set(centerX, CORRIDOR_HEIGHT / 2, centerZ + roomD / 2);
    this.corridorGroup.add(side1, side2);
  }

  private buildPools(): void {
    const createSlot = (w: number, h: number): EntitySpriteSlot => {
      const group = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.15, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      plane.position.y = h / 2;
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(w * 0.35, 12),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      group.add(shadow, plane);
      group.visible = false;
      this.scene.add(group);
      return { group, plane, shadow, mat, lastKey: '' };
    };

    for (let i = 0; i < 4; i++) this.monsterSlots.push(createSlot(1.45, 1.85));
    for (let i = 0; i < 3; i++) this.survivorSlots.push(createSlot(1.15, 1.65));
    for (let i = 0; i < 6; i++) this.passengerSlots.push(createSlot(1.05, 1.55));
    for (let i = 0; i < 4; i++) this.itemSlots.push(createSlot(0.55, 0.55));
    for (let i = 0; i < 4; i++) this.loreSlots.push(createSlot(0.58, 0.58));

    this.phantomSlot = createSlot(1.2, 1.75);
    this.doorGhostSlot = createSlot(1.25, 1.8);

    // Pooled Corridor Obstacles
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
      mesh.visible = false;
      this.corridorGroup.add(mesh);
      this.obstacleMeshes.push({ mesh, mat, lastKind: '' });
    }

    // Pooled Floor Interactables (Breakers, Locked Doors, Cabinets, 1989 Console)
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.25, 0.25), mat);
      mesh.visible = false;
      this.corridorGroup.add(mesh);
      this.interactableMeshes.push(mesh);
      this.floorInteractMeshes.push({ mesh, mat, lastKey: '' });
    }

    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.65), new THREE.MeshBasicMaterial({ visible: false }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.interactableMeshes.push(mesh);
      this.itemColliders.push({ mesh, id: '', itemType: 'battery' });
    }
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.interactableMeshes.push(mesh);
      this.loreColliders.push({ mesh, id: '', loreId: '', loreKind: 'note', title: '' });
    }
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.65, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.interactableMeshes.push(mesh);
      this.survivorColliders.push({ mesh, id: '', name: '' });
    }

    this.anomalyCollider = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.75, 0.9),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.anomalyCollider.visible = false;
    this.scene.add(this.anomalyCollider);
    this.interactableMeshes.push(this.anomalyCollider);

    const pGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ active: false, mesh, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  private getEntityTex(key: string, buildFn: () => THREE.Texture): THREE.Texture {
    let t = this.textureCache.get(key);
    if (!t) {
      t = buildFn();
      this.textureCache.set(key, t);
    }
    return t;
  }

  public emitEvents(events: SimEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'door_slam' || ev.type === 'spark' || ev.type === 'guard_shot') {
        const count = ev.type === 'door_slam' && ev.heavy ? 12 : 7;
        for (let i = 0; i < count; i++) {
          const slot = this.particles[this.particleCursor];
          this.particleCursor = (this.particleCursor + 1) % this.particles.length;
          slot.active = true;
          slot.life = 0.35 + Math.random() * 0.25;
          slot.mesh.visible = true;
          slot.mesh.position.set(ev.x + (Math.random() - 0.5) * 0.6, 1.1 + (Math.random() - 0.5) * 0.7, ev.z + 0.1);
          (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(
            ev.type === 'door_slam' && Math.random() > 0.4 ? 0xdc2626 : 0xfde047
          );
          slot.vx = (Math.random() - 0.5) * 3.0;
          slot.vy = Math.random() * 2.5;
          slot.vz = (Math.random() - 0.5) * 3.0;
        }
      }
    }
  }

  public updateAndRender(world: GameWorld, dt: number, time: number): void {
    if (this.disposed) return;

    // Smooth crouch camera height transition
    const targetEyeY = world.player.crouching ? PLAYER_CROUCH_EYE_Y : PLAYER_EYE_Y;
    this.currentEyeY += (targetEyeY - this.currentEyeY) * Math.min(1, dt * 12);

    const shakeMag = world.cameraShake * world.cameraShake * 0.065;
    const sx = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const sy = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const movingVib = world.elevatorState === 'moving' ? Math.sin(time * 42) * 0.006 : 0;

    this.camera.position.set(
      world.player.x + sx,
      this.currentEyeY + world.player.headBob + sy + movingVib,
      world.player.z
    );
    this.camera.rotation.set(world.player.pitch + sx * 0.6, world.player.yaw + sy * 0.6, 0, 'YXZ');

    this.updateCrosshairTarget(world);
    this.updatePanelVisuals(world);

    // Update cabin gadget textures on change
    if (world.subsystems.blownFuse !== this.lastFuseBlown) {
      this.lastFuseBlown = world.subsystems.blownFuse;
      this.fuseBoxMat.map = this.getEntityTex(this.lastFuseBlown ? 'fusebox_1' : 'fusebox_0', () =>
        createFuseBoxTexture(this.lastFuseBlown)
      );
      this.fuseBoxMat.needsUpdate = true;
    }
    if (world.subsystems.cabinLightOn !== this.lastLightOn) {
      this.lastLightOn = world.subsystems.cabinLightOn;
      this.lightSwitchMat.map = this.getEntityTex(this.lastLightOn ? 'lswitch_1' : 'lswitch_0', () =>
        createLightSwitchTexture(this.lastLightOn)
      );
      this.lightSwitchMat.needsUpdate = true;
    }
    const rKey = `${world.subsystems.radioOn ? 1 : 0}_${world.subsystems.radioChannel}`;
    if (rKey !== this.lastRadioKey) {
      this.lastRadioKey = rKey;
      this.radioMat.map = this.getEntityTex(`radio_${rKey}`, () =>
        createRadioTexture(world.subsystems.radioOn, world.subsystems.radioChannel)
      );
      this.radioMat.needsUpdate = true;
    }
    const hasCrtGlitch = world.subsystems.crtGlitchTimer > 0;
    if (hasCrtGlitch !== this.lastCrtGlitch) {
      this.lastCrtGlitch = hasCrtGlitch;
      this.crtMat.map = this.getEntityTex(hasCrtGlitch ? 'crt_1' : 'crt_0', () =>
        createCrtMonitorTexture(hasCrtGlitch)
      );
      this.crtMat.needsUpdate = true;
    }

    const hasMirrorShadow = world.anomaly.mirrorShadowTimer > 0;
    if (hasMirrorShadow !== this.lastMirrorShadow) {
      this.lastMirrorShadow = hasMirrorShadow;
      this.mirrorMat.map = this.getEntityTex(hasMirrorShadow ? 'mirror_1' : 'mirror_0', () =>
        createMirrorTexture(hasMirrorShadow)
      );
      this.mirrorMat.needsUpdate = true;
    }

    const openSlide = world.doorOpenAmount * 0.92;
    const dShake = world.doorShake > 0.02 ? (Math.random() - 0.5) * world.doorShake * 0.04 : 0;
    this.leftDoor.position.set(-0.46 - openSlide + dShake, 1.05, DOOR_Z);
    this.rightDoor.position.set(0.46 + openSlide + dShake, 1.05, DOOR_Z);
    this.leftGrille.position.set(-0.45 - openSlide * 0.96 + dShake, 1.04, DOOR_Z + 0.08);
    this.rightGrille.position.set(0.45 + openSlide * 0.96 + dShake, 1.04, DOOR_Z + 0.08);

    if (world.doorScratches !== this.lastDoorScratches) {
      this.lastDoorScratches = world.doorScratches;
      this.doorMat.map?.dispose();
      this.doorMat.map = createDoorLeafTexture(world.doorScratches);
      this.doorMat.needsUpdate = true;
    }

    const isMoving = world.elevatorState === 'moving' || world.elevatorState === 'jammed';
    this.shaftGroup.visible = isMoving;
    this.corridorGroup.visible = !isMoving;

    if (isMoving) {
      const tex = this.shaftWallsMat.map;
      if (tex) tex.offset.y = -(world.floorProgress * 0.8) % 1;
    }

    const floorState = world.floors[world.currentFloor];
    if (floorState) {
      const ch = floorState.config.chapter;
      const cKey = `${ch}_${floorState.config.hasBlood ? 1 : 0}`;
      if (cKey !== this.lastCorridorKey) {
        this.lastCorridorKey = cKey;
        this.corridorWallMat.map = this.getEntityTex(`cwall_${cKey}`, () =>
          createCorridorWallTexture(floorState.config.hasBlood, ch)
        );
        this.corridorWallMat.needsUpdate = true;
        this.corridorFloorMat.map = this.getEntityTex(`cfloor_${ch}`, () =>
          createCorridorFloorTexture(ch)
        );
        this.corridorFloorMat.needsUpdate = true;
        for (let c = 1; c <= 5; c++) this.chapterGroups[c as ChapterId].visible = c === ch;
      }
      this.exitGateGroup.visible = floorState.config.floor === 0;

      // Update Corridor Obstacles
      const obs = floorState.obstacles;
      for (let i = 0; i < this.obstacleMeshes.length; i++) {
        const slot = this.obstacleMeshes[i];
        const o = obs[i];
        if (!o) {
          slot.mesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        slot.mesh.scale.set(o.halfW * 2, o.height, o.halfD * 2);
        slot.mesh.position.set(o.x, o.height / 2, o.z);
        if (slot.lastKind !== o.kind) {
          slot.lastKind = o.kind;
          slot.mat.map = this.getEntityTex(`obs_${o.kind}`, () => createObstacleTexture(o.kind));
          slot.mat.needsUpdate = true;
        }
      }

      // Update Floor Interactables (breakers, locked doors, cabinets, 1989 relay)
      const fObjs = floorState.interactables;
      for (let i = 0; i < this.floorInteractMeshes.length; i++) {
        const slot = this.floorInteractMeshes[i];
        const obj = fObjs[i];
        if (!obj) {
          slot.mesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        const isDoor = obj.kind === 'locked_door';
        slot.mesh.scale.set(isDoor ? 0.3 : 1.0, isDoor ? 1.6 : 1.0, isDoor ? 1.6 : 1.0);
        slot.mesh.position.set(obj.x, isDoor ? 1.0 : 0.95, obj.z);
        slot.mesh.userData.floorInteractable = obj;

        const key = `${obj.kind}_${obj.resolved ? 1 : 0}`;
        if (slot.lastKey !== key) {
          slot.lastKey = key;
          slot.mat.map = this.getEntityTex(`fi_${key}`, () =>
            createFloorInteractableTexture(obj.kind, obj.resolved)
          );
          slot.mat.needsUpdate = true;
        }
      }

      // Update Shifting Psychological Prop
      if (floorState.movingProp) {
        this.movingPropGroup.visible = true;
        this.movingPropGroup.position.set(floorState.movingProp.x, 0, floorState.movingProp.z);
        this.movingPropGroup.rotation.y = floorState.movingProp.yaw;
      } else {
        this.movingPropGroup.visible = false;
      }
    }

    // Lighting control (respects cabinLightOn & flashlightOn!)
    this.ventFanGroup.rotation.y += dt * (world.power > 0 ? 5.5 : 0.6);
    for (const d of this.dustMotes) {
      d.mesh.position.set(
        d.baseX + Math.sin(time * d.speed + d.phase) * 0.08,
        d.baseY + Math.cos(time * d.speed * 0.8 + d.phase) * 0.06,
        d.baseZ
      );
    }

    const flickerRate = floorState?.config.flickerRate ?? 0.2;
    const cabinFlicker =
      flickerRate > 0.28 || world.elevatorState === 'jammed'
        ? Math.sin(time * 18) > -0.75
        : true;
    const cabinOn =
      world.subsystems.cabinLightOn &&
      !world.subsystems.blownFuse &&
      world.blackoutTimer <= 0 &&
      (world.power > 0 || world.emergencyMode) &&
      cabinFlicker;

    this.cabinLight.intensity = cabinOn ? (world.emergencyMode ? 1.4 : 2.15) : 0.08;
    this.cabinLight.color.setHex(world.emergencyMode ? 0xff7b7b : 0xffcf7a);
    (this.cabinBulbMesh.material as THREE.MeshBasicMaterial).color.setHex(
      cabinOn ? (world.emergencyMode ? 0xef4444 : 0xfde68a) : 0x1c1415
    );

    const beaconPulse = 0.55 + Math.max(0, Math.sin(time * 6.0)) * 1.45;
    this.emergencyBeaconLight.intensity =
      world.blackoutTimer > 0 || world.elevatorState === 'jammed' || world.subsystems.blownFuse
        ? beaconPulse * 1.35
        : beaconPulse * 0.4;

    this.flashlight.intensity = world.player.flashlightOn
      ? world.blackoutTimer > 0
        ? 2.6
        : 3.9
      : 0;

    const baseLight = floorState?.powerRestored
      ? Math.max(0.65, floorState.config.lightLevel)
      : floorState?.config.lightLevel ?? 0.4;
    this.corridorLights.forEach((pl, idx) => {
      const lampOn =
        world.blackoutTimer <= 0 &&
        Math.sin(time * (8 + idx * 3.1)) > -1 + baseLight * 1.75;
      pl.intensity = lampOn ? 0.5 + baseLight * 1.15 : 0;
      (this.corridorLampMeshes[idx].material as THREE.MeshBasicMaterial).color.setHex(
        lampOn ? 0xfef3c7 : 0x1e293b
      );
    });

    this.updateEntities(world, time);

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 7.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.03, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public setPointerNDC(x: number, y: number, active: boolean): void {
    this.pointerNDC.set(x, y);
    this.usePointerNDC = active;
  }

  public refreshLookTarget(world: GameWorld): void {
    this.updateCrosshairTarget(world);
  }

  private raycastInteractables(ndc: THREE.Vector2, world: GameWorld): LookTarget {
    _raycaster.setFromCamera(ndc, this.camera);
    _raycaster.far = 3.4;
    const hits = _raycaster.intersectObjects(this.interactableMeshes, false);

    for (const h of hits) {
      if (!h.object.visible && h.object !== this.exitGateCollider) continue;

      const btn = h.object.userData.panelButton as PanelButtonRecord | undefined;
      if (btn && h.distance <= 3.25) return btn.target;

      const gadget = h.object.userData.cabinGadget as string | undefined;
      if (gadget && h.distance <= 2.9) {
        if (gadget === 'fusebox') return { kind: 'cabin_fusebox', label: 'Открыть электрощит кабины' };
        if (gadget === 'lightswitch') {
          return {
            kind: 'cabin_lightswitch',
            label: world.subsystems.cabinLightOn ? 'Выключить свет кабины' : 'Включить свет кабины',
          };
        }
        if (gadget === 'radio') return { kind: 'cabin_radio', label: 'Настроить советское радио' };
        if (gadget === 'crt') return { kind: 'cabin_crt', label: 'Проверить монитор наблюдения' };
      }

      if (h.object.userData.exitGate && this.exitGateGroup.visible && h.distance <= 3.0) {
        return { kind: 'exit_gate', label: 'Терминал «Ядро-0»' };
      }

      const fObj = h.object.userData.floorInteractable as
        | GameWorld['floors'][number]['interactables'][number]
        | undefined;
      if (fObj && !fObj.resolved && h.distance <= 2.8) {
        return {
          kind: 'floor_interactable',
          id: fObj.id,
          interactKind: fObj.kind,
          label: fObj.label,
        };
      }

      const anomId = h.object.userData.anomalyId as string | undefined;
      if (anomId && h.distance <= 2.8) {
        return { kind: 'monster_anomaly', id: anomId, label: 'Прогнать безбилетного Пассажира' };
      }

      const loreData = h.object.userData.loreInfo as
        | { id: string; loreId: string; loreKind: LoreKind; title: string }
        | undefined;
      if (loreData && h.distance <= 2.8) {
        return {
          kind: 'lore',
          id: loreData.id,
          loreId: loreData.loreId,
          loreKind: loreData.loreKind,
          label: `${LORE_ACTION_LABELS[loreData.loreKind]}: ${loreData.title}`,
        };
      }

      const itemData = h.object.userData.itemInfo as { id: string; itemType: ItemType } | undefined;
      if (itemData && h.distance <= 2.65) {
        const label =
          itemData.itemType === 'battery'
            ? 'Взять батарею (+25% энергии)'
            : itemData.itemType === 'medkit'
            ? 'Взять аптечку'
            : itemData.itemType === 'fuse'
            ? 'Взять предохранитель'
            : 'Взять ремкомплект (+25% двери)';
        return { kind: 'item', id: itemData.id, itemType: itemData.itemType, label };
      }

      const survData = h.object.userData.survivorInfo as { id: string; name: string; boarded: boolean } | undefined;
      if (survData && h.distance <= 3.0) {
        return {
          kind: 'survivor',
          id: survData.id,
          label: survData.boarded ? `Поговорить: ${survData.name}` : `Осмотреть и решить: ${survData.name}`,
        };
      }

      if (
        h.object.userData.elevatorDoor &&
        h.distance <= 2.8 &&
        world.elevatorState === 'idle' &&
        world.doorIntegrity > 0
      ) {
        if (world.doorState === 'closed' || world.doorState === 'closing') {
          return { kind: 'button_open', label: 'Открыть двери (Q — прислушаться)' };
        }
        return { kind: 'button_close', label: 'Закрыть двери' };
      }
    }

    return null;
  }

  private updateCrosshairTarget(world: GameWorld): void {
    if (
      world.panelOpen ||
      world.journalOpen ||
      world.endingChoiceOpen ||
      world.subsystems.systemsModalTab !== null ||
      Boolean(world.activeLore) ||
      Boolean(world.activeBranchDialogue)
    ) {
      world.lookTarget = null;
      world.activePrompt = null;
      return;
    }

    let nextTarget: LookTarget = null;
    if (this.usePointerNDC) nextTarget = this.raycastInteractables(this.pointerNDC, world);
    if (!nextTarget) nextTarget = this.raycastInteractables(_centerNDC, world);

    world.lookTarget = nextTarget;
    world.activePrompt = nextTarget ? `[E / Клик] ${nextTarget.label}` : null;
  }

  private updatePanelVisuals(world: GameWorld): void {
    const displayText =
      world.anomaly.negativeFloorTimer > 0 && world.anomaly.negativeFloorText
        ? world.anomaly.negativeFloorText
        : String(world.currentFloor).padStart(2, '0');
    const ledKey = `${displayText}_${world.elevatorState}`;
    if (ledKey !== this.lastLedKey) {
      this.lastLedKey = ledKey;
      this.ledDisplayMat.map?.dispose();
      this.ledDisplayMat.map = createLedDisplayTexture(
        displayText,
        world.elevatorState === 'jammed' || world.anomaly.negativeFloorTimer > 0 || world.subsystems.blownFuse,
        world.elevatorState === 'moving'
      );
      this.ledDisplayMat.needsUpdate = true;
    }

    const lookKey =
      world.lookTarget?.kind === 'button_floor'
        ? `floor_${world.lookTarget.floor}`
        : world.lookTarget?.kind === 'button_open'
        ? 'open'
        : world.lookTarget?.kind === 'button_close'
        ? 'close'
        : world.lookTarget?.kind === 'button_emergency'
        ? 'emergency'
        : '';

    for (const btn of this.panelButtons) {
      const isPressed = world.pressedButtonFlash?.key === btn.key;
      const isHovered = lookKey === btn.key;
      const floorNum = btn.target.kind === 'button_floor' ? btn.target.floor : -1;
      const isCurrent = floorNum === world.currentFloor;
      const isTarget = floorNum === world.targetFloor;
      const isLocked = floorNum >= 0 && floorNum < world.subsystems.unlockedMinFloor;
      const isBroken = floorNum >= 0 && world.subsystems.brokenButtons.includes(floorNum);

      const visualState:
        | 'normal'
        | 'current'
        | 'target'
        | 'hovered'
        | 'pressed'
        | 'danger'
        | 'exit'
        | 'locked'
        | 'broken' = isPressed
        ? 'pressed'
        : isBroken
        ? 'broken'
        : isHovered
        ? 'hovered'
        : isTarget
        ? 'target'
        : isCurrent
        ? 'current'
        : isLocked
        ? 'locked'
        : btn.defaultKind;

      if (btn.lastState !== visualState) {
        btn.lastState = visualState;
        (btn.mesh.material as THREE.MeshBasicMaterial).map = this.getButtonTex(
          btn.defaultLabel,
          visualState
        );
      }

      btn.mesh.position.z = isPressed ? btn.baseX - 0.012 : btn.baseX;
    }
  }

  private updateEntities(world: GameWorld, time: number): void {
    const floorState = world.floors[world.currentFloor];
    const isIdle = world.elevatorState === 'idle';
    const camPos = this.camera.position;

    const orientBillboard = (slot: EntitySpriteSlot) => {
      _lookDir.subVectors(camPos, slot.group.position);
      slot.plane.rotation.y = Math.atan2(_lookDir.x, _lookDir.z);
    };

    let mIdx = 0;
    let hasAnomalyCollider = false;
    if (floorState && isIdle) {
      for (const m of floorState.monsters) {
        if (m.state === 'dead' || m.state === 'vanished' || mIdx >= this.monsterSlots.length) continue;
        const slot = this.monsterSlots[mIdx++];
        slot.group.visible = true;
        const bob = m.state === 'chasing' || m.state === 'searching' ? Math.abs(Math.sin(m.walkCycle)) * 0.06 : 0;
        slot.group.position.set(m.x, bob, m.z);

        const scale =
          m.type === 'breaker'
            ? 1.32
            : m.type === 'watcher'
            ? 1.24
            : m.type === 'neighbor' && m.disguiseBroken
            ? 1.15
            : 1.0;
        slot.plane.scale.set(scale, scale, 1);

        const stepFrame = Math.floor(m.walkCycle) % 2;
        const texKey = `m_${m.type}_${m.state === 'attacking' ? 1 : 0}_${m.hitFlash > 0 ? 1 : 0}_${stepFrame}_${m.disguiseBroken ? 1 : 0}`;
        if (slot.lastKey !== texKey) {
          slot.lastKey = texKey;
          slot.mat.map = this.getEntityTex(texKey, () =>
            createMonsterSpriteTexture(
              m.type as MonsterType,
              m.state === 'attacking',
              m.hitFlash > 0,
              stepFrame * 1.5,
              m.disguiseBroken
            )
          );
          slot.mat.needsUpdate = true;
        }
        orientBillboard(slot);

        if (m.type === 'anomaly_passenger') {
          this.anomalyCollider.visible = true;
          this.anomalyCollider.position.set(m.x, 0.9, m.z);
          this.anomalyCollider.userData.anomalyId = m.id;
          hasAnomalyCollider = true;
        }
      }
    }
    for (let i = mIdx; i < this.monsterSlots.length; i++) this.monsterSlots[i].group.visible = false;
    if (!hasAnomalyCollider) this.anomalyCollider.visible = false;

    let sIdx = 0;
    let scIdx = 0;
    if (floorState && isIdle) {
      for (const s of floorState.survivors) {
        if (s.state === 'dead' || s.state === 'boarded' || sIdx >= this.survivorSlots.length) continue;
        const slot = this.survivorSlots[sIdx++];
        slot.group.visible = true;
        const bob = s.state === 'running_to_lift' ? Math.abs(Math.sin(s.walkCycle)) * 0.05 : 0;
        slot.group.position.set(s.x, bob, s.z);
        const scale = s.role === 'child' ? 0.78 : 1.0;
        slot.plane.scale.set(scale, scale, 1);

        const stepFrame = Math.floor(s.walkCycle) % 2;
        const texKey = `s_${s.role}_${stepFrame}`;
        if (slot.lastKey !== texKey) {
          slot.lastKey = texKey;
          slot.mat.map = this.getEntityTex(texKey, () =>
            createSurvivorSpriteTexture(s.role as SurvivorRole, stepFrame * 1.5)
          );
          slot.mat.needsUpdate = true;
        }
        orientBillboard(slot);

        if ((s.state === 'waiting' || s.state === 'refused') && scIdx < this.survivorColliders.length) {
          const col = this.survivorColliders[scIdx++];
          col.mesh.visible = true;
          col.mesh.position.set(s.x, 0.85, s.z);
          col.mesh.userData.survivorInfo = { id: s.id, name: s.name, boarded: false };
        }
      }
    }
    for (let i = sIdx; i < this.survivorSlots.length; i++) this.survivorSlots[i].group.visible = false;

    let pIdx = 0;
    for (const p of world.passengers) {
      if (p.hp <= 0 || pIdx >= this.passengerSlots.length) continue;
      const slot = this.passengerSlots[pIdx++];
      slot.group.visible = true;
      slot.group.position.set(p.x, 0, p.z);
      const scale = p.role === 'child' ? 0.78 : 1.0;
      slot.plane.scale.set(scale, scale, 1);

      const stepFrame = Math.floor(p.walkCycle) % 2;
      const texKey = `s_${p.role}_${stepFrame}`;
      if (slot.lastKey !== texKey) {
        slot.lastKey = texKey;
        slot.mat.map = this.getEntityTex(texKey, () =>
          createSurvivorSpriteTexture(p.role as SurvivorRole, stepFrame * 1.5)
        );
        slot.mat.needsUpdate = true;
      }
      orientBillboard(slot);

      if (scIdx < this.survivorColliders.length) {
        const col = this.survivorColliders[scIdx++];
        col.mesh.visible = true;
        col.mesh.position.set(p.x, 0.85, p.z);
        col.mesh.userData.survivorInfo = { id: p.id, name: p.name, boarded: true };
      }
    }
    for (let i = pIdx; i < this.passengerSlots.length; i++) this.passengerSlots[i].group.visible = false;
    for (let i = scIdx; i < this.survivorColliders.length; i++) this.survivorColliders[i].mesh.visible = false;

    let iIdx = 0;
    if (floorState && isIdle) {
      for (const item of floorState.items) {
        if (item.collected || iIdx >= this.itemSlots.length) continue;
        const slot = this.itemSlots[iIdx];
        const col = this.itemColliders[iIdx];
        iIdx++;
        slot.group.visible = true;
        const hover = 0.08 + Math.sin(time * 3.5 + item.z) * 0.04;
        slot.group.position.set(item.x, hover, item.z);
        const texKey = `item_${item.type}`;
        if (slot.lastKey !== texKey) {
          slot.lastKey = texKey;
          slot.mat.map = this.getEntityTex(texKey, () => createItemSpriteTexture(item.type));
          slot.mat.needsUpdate = true;
        }
        orientBillboard(slot);
        col.mesh.visible = true;
        col.mesh.position.set(item.x, 0.35, item.z);
        col.mesh.userData.itemInfo = { id: item.id, itemType: item.type };
      }
    }
    for (let i = iIdx; i < this.itemSlots.length; i++) {
      this.itemSlots[i].group.visible = false;
      this.itemColliders[i].mesh.visible = false;
    }

    let lIdx = 0;
    if (floorState && isIdle) {
      for (const lore of floorState.loreItems) {
        if (lore.collected || lIdx >= this.loreSlots.length) continue;
        const slot = this.loreSlots[lIdx];
        const col = this.loreColliders[lIdx];
        lIdx++;
        slot.group.visible = true;
        const isPhone = lore.kind === 'phone';
        const phoneJiggle = isPhone ? Math.sin(time * 28) * 0.015 : 0;
        const hover = isPhone ? 0.52 : 0.14 + Math.sin(time * 2.5 + lore.z) * 0.025;
        slot.group.position.set(lore.x + phoneJiggle, hover, lore.z);
        const texKey = `lore_${lore.kind}`;
        if (slot.lastKey !== texKey) {
          slot.lastKey = texKey;
          slot.mat.map = this.getEntityTex(texKey, () => createLoreSpriteTexture(lore.kind));
          slot.mat.needsUpdate = true;
        }
        orientBillboard(slot);
        const entry = LORE_ENTRIES[lore.loreId];
        col.mesh.visible = true;
        col.mesh.position.set(lore.x, hover + 0.18, lore.z);
        col.mesh.userData.loreInfo = {
          id: lore.id,
          loreId: lore.loreId,
          loreKind: lore.kind,
          title: entry ? entry.title : 'Улика',
        };
      }
    }
    for (let i = lIdx; i < this.loreSlots.length; i++) {
      this.loreSlots[i].group.visible = false;
      this.loreColliders[i].mesh.visible = false;
    }

    if (world.anomaly.phantomPassengerTimer > 0) {
      this.phantomSlot.group.visible = true;
      this.phantomSlot.group.position.set(-0.92, 0, 0.92);
      if (this.phantomSlot.lastKey !== 'anom_watcher') {
        this.phantomSlot.lastKey = 'anom_watcher';
        this.phantomSlot.mat.map = this.getEntityTex('anom_watcher', () =>
          createMonsterSpriteTexture('watcher', false, false, 0)
        );
        this.phantomSlot.mat.needsUpdate = true;
      }
      orientBillboard(this.phantomSlot);
    } else {
      this.phantomSlot.group.visible = false;
    }

    if (world.anomaly.doorGhostTimer > 0) {
      this.doorGhostSlot.group.visible = true;
      this.doorGhostSlot.group.position.set(0.18, 0, DOOR_Z - 0.85);
      if (this.doorGhostSlot.lastKey !== 'anom_ghost') {
        this.doorGhostSlot.lastKey = 'anom_ghost';
        this.doorGhostSlot.mat.map = this.getEntityTex('anom_ghost', () =>
          createMonsterSpriteTexture('watcher', true, false, 1)
        );
        this.doorGhostSlot.mat.needsUpdate = true;
      }
      orientBillboard(this.doorGhostSlot);
    } else {
      this.doorGhostSlot.group.visible = false;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.resizeObserver.disconnect();
    for (const tex of this.textureCache.values()) tex.dispose();
    this.textureCache.clear();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
