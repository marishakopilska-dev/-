import { CHAPTER_INFO } from './storyData';
import {
  ChapterId,
  FloorConfig,
  FloorInteractable,
  FloorItem,
  FloorLoreItem,
  FloorObstacle,
  FloorRuntimeState,
  LoreKind,
  MonsterEntity,
  MonsterType,
  MovingPropState,
  SurvivorEntity,
  SurvivorRole,
} from './types';

function chapterForFloor(floor: number): ChapterId {
  if (floor >= 16) return 1;
  if (floor >= 12) return 2;
  if (floor >= 8) return 3;
  if (floor >= 4) return 4;
  return 5;
}

function makeFloorConfig(
  floor: number,
  name: string,
  subtitle: string,
  dangerTier: FloorConfig['dangerTier'],
  lightLevel: number,
  flickerRate: number,
  blackoutChance: number,
  jamChance: number,
  hasBlood: boolean,
  hasSparks: boolean,
  description: string,
  roomLabels: [string, string, string],
  situationHint: string
): FloorConfig {
  const chapter = chapterForFloor(floor);
  return {
    floor,
    chapter,
    chapterTitle: CHAPTER_INFO[chapter].title,
    name,
    subtitle,
    dangerTier,
    lightLevel,
    flickerRate,
    blackoutChance,
    jamChance,
    hasBlood,
    hasSparks,
    description,
    roomLabels,
    situationHint,
  };
}

export const FLOOR_CONFIGS: FloorConfig[] = [
  // ГЛАВА 1 — ЖИЛОЙ ДОМ №17 (Этажи 20–16)
  makeFloorConfig(
    20,
    'Подъезд · Техэтаж',
    'Наряд №418/98',
    'safe',
    0.72,
    0.1,
    0.04,
    0.02,
    false,
    false,
    'Октябрь 1998. Жилой дом №17 пуст, на столе наряд техника и щиток без предохранителя.',
    ['Кв. 81', 'Кладовая', 'Щитовая'],
    'Осмотрите 20-й этаж, возьмите наряд и спускайтесь к 18-му.'
  ),
  makeFloorConfig(
    19,
    'Жилой этаж №19',
    'Квартиры 77–80',
    'caution',
    0.58,
    0.2,
    0.08,
    0.06,
    false,
    false,
    'Заваленная мебелью площадка. У открытой двери квартиры 78 ждёт охранник Иван — решите, пускать ли его.',
    ['Кв. 77', 'Кв. 78', 'Лестница'],
    'Проберитесь мимо завала, изучите дневник и поговорите с охранником.'
  ),
  makeFloorConfig(
    18,
    'Жилой этаж №18',
    'Обесточенный узел',
    'caution',
    0.34,
    0.32,
    0.14,
    0.1,
    true,
    true,
    'Свет почти погас, на стене звонит телефон. Для спуска ниже подвала нужен предохранитель из кв. 73.',
    ['Кв. 73', 'Телефон', 'Щиток'],
    'Найдите предохранитель в левой комнате (кв. 73) и вставьте в электрощит коридора.'
  ),
  makeFloorConfig(
    17,
    'Лестничный блок №17',
    'Территория Слушателя',
    'danger',
    0.28,
    0.38,
    0.18,
    0.12,
    true,
    true,
    'В тёмном коридоре бродит слепой Слушатель. Крадитесь на [C] и гасите фонарь [L], чтобы забрать ключ.',
    ['Подсобка', 'Кладовая', 'Лестница'],
    'Тихо заберите ключ от техподвала из шкафа и не шумите!'
  ),
  makeFloorConfig(
    16,
    'Подвал дома №17',
    'Запертый техшлюз',
    'danger',
    0.25,
    0.42,
    0.22,
    0.16,
    true,
    true,
    'Сырой подвал с запертой стальной дверью. Тут же бродит странный Сосед, зовущий вас по имени...',
    ['Бойлерная', 'Шлюз', 'Техузел'],
    'Откройте запертую дверь ключом с 17-го эт., чтобы пробить проход к 15–12.'
  ),

  // ГЛАВА 2 — МЕТРО И ЗАПРЕТНЫЙ 13-Й ЭТАЖ (Этажи 15–12)
  makeFloorConfig(
    15,
    'Станция «Глубокая-2»',
    'Заброшенный перрон',
    'caution',
    0.42,
    0.3,
    0.18,
    0.14,
    false,
    true,
    'Кафельные колонны и ржавый вагон. Внутри вагона осталась плёнка техника 1989 года.',
    ['Касса', 'Вагон', 'Пост ДСП'],
    'Заберите магнитную кассету 1989 года и прослушайте радио 101.3.'
  ),
  makeFloorConfig(
    14,
    'Платформа и тупик',
    'Депо ветки',
    'danger',
    0.32,
    0.38,
    0.22,
    0.16,
    true,
    true,
    'Путеец Сергей прячется в щитовой, а по платформе рыщет Слушатель. Не бегите бездумно.',
    ['Тоннель А', 'Вагон №2', 'Щитовая'],
    'Тихо доберитесь до Сергея (правая комната) и проверьте шкафы с батареями.'
  ),
  makeFloorConfig(
    13,
    'ЗАПРЕТНЫЙ ЭТАЖ №13',
    'ПРИКАЗ: НЕ ОТКРЫВАТЬ',
    'critical',
    0.18,
    0.58,
    0.32,
    0.25,
    true,
    true,
    'Диспетчер строго запретил открывать здесь двери — но на частоте 13.0 звучит ВАШ голос из 1989 года.',
    ['Штрек 13', 'Реле 1989', 'Зеркало'],
    'Рискните открыть двери 13-го, проскочите мимо Подражателя и заберите запись с реле!'
  ),
  makeFloorConfig(
    12,
    'Служебный шлюз метро',
    'Переход к больнице',
    'danger',
    0.3,
    0.42,
    0.24,
    0.18,
    true,
    false,
    'Гермопереход перекрыт релейным замком. Найдите жетон дежурного и восстановите питание шлюза.',
    ['Дежурка', 'Насосная', 'Шлюз'],
    'Восстановите щиток шлюза на 12-м этаже, чтобы открыть спуск в Больницу (11–8).'
  ),

  // ГЛАВА 3 — ЗАБРОШЕННАЯ БОЛЬНИЦА №4 (Этажи 11–8)
  makeFloorConfig(
    11,
    'Приёмное отделение',
    'Больница №4 · Карантин',
    'caution',
    0.46,
    0.35,
    0.16,
    0.14,
    true,
    false,
    'Зелёный кафель, каталки в коридоре. Инвалидная коляска меняет место, стоит отвернуться...',
    ['Палата 1', 'Регистратура', 'Архив'],
    'Прочтите карту амнезии в регистратуре и двигайтесь тихо мимо Слушателя.'
  ),
  makeFloorConfig(
    10,
    'Операционный блок',
    'Кабинет врача',
    'danger',
    0.38,
    0.45,
    0.22,
    0.16,
    true,
    true,
    'Врач Елена Морозова заперлась в ординаторской. По коридору блуждает Сосед с искажённым лицом.',
    ['Операционная', 'Ординаторская', 'Склад'],
    'Поговорите с Еленой, возьмите ключ-карту архива в операционной.'
  ),
  makeFloorConfig(
    9,
    'Больничный архив',
    'Картотека 1978–1996',
    'danger',
    0.24,
    0.5,
    0.25,
    0.2,
    true,
    false,
    'Два Слушателя в темноте и запертый сейф-архив. Выключите фонарь [L] и идите в приседе [C].',
    ['Палата 4', 'Архив Б', 'Процедурная'],
    'Откройте архивную дверь ключ-картой и восстановите питание спуска к бункеру.'
  ),
  makeFloorConfig(
    8,
    'Подземный морг',
    'Зов из темноты',
    'critical',
    0.18,
    0.58,
    0.32,
    0.24,
    true,
    true,
    'Кто-то отчаянно просит о помощи голосом жильца... Сверьте сигнал по радио 101.3 перед открытием!',
    ['Секционная', 'Ячейки', 'Телефон'],
    'Не попадитесь в ловушку Подражателя! Заберите щитовые детали и двигайтесь к бункеру.'
  ),

  // ГЛАВА 4 — ВОЕННЫЙ БУНКЕР «ГРАНИТ» (Этажи 7–4)
  makeFloorConfig(
    7,
    'КПП бункера «Гранит»',
    'Гермозатвор №1',
    'danger',
    0.36,
    0.38,
    0.22,
    0.22,
    true,
    true,
    'Красные лампы, стойки и секретная директива о подмене диспетчера.',
    ['Пост КПП', 'Оружейная', 'Склад'],
    'Заберите батареи и проверьте директивы на посту КПП.'
  ),
  makeFloorConfig(
    6,
    'Командный центр',
    'Узел связи «Гранит»',
    'danger',
    0.34,
    0.42,
    0.24,
    0.22,
    true,
    true,
    'Майор Громов обороняет штаб от Ломателя. У него шифр гермозатвора и запчасти.',
    ['Штаб', 'Комната связи', 'Пост 2'],
    'Доберитесь до майора, получите шифр бункера и отбейте атаку.'
  ),
  makeFloorConfig(
    5,
    'Серверный зал ЭВМ',
    'Маршрутизатор шахты',
    'critical',
    0.24,
    0.52,
    0.3,
    0.24,
    true,
    true,
    'Между стойками ЭВМ прячется щиток допуска. В зале бродят Ломатель и Подражатель.',
    ['Стойки А', 'Стойки Б', 'Щитовая ЭВМ'],
    'Введите шифр на серверном щите (5 эт.), чтобы открыть спуск к Лаборатории (3–0).'
  ),
  makeFloorConfig(
    4,
    'Закрытый шлюз КПП',
    'Граница «Ядро-0»',
    'critical',
    0.2,
    0.58,
    0.32,
    0.26,
    true,
    true,
    'Проломленные переборки и частые сбои питания кабины. Проверяйте предохранители в лифте!',
    ['Шлюз А', 'Склад ЗИП', 'Пост 4'],
    'Подберите ремкомплект и предохранитель перед финальным спуском.'
  ),

  // ГЛАВА 5 — СЕКРЕТНАЯ ЛАБОРАТОРИЯ «ЯДРО-0» (Этажи 3–0)
  makeFloorConfig(
    3,
    'Сектор наблюдения',
    'Лаборатория «Ядро-0»',
    'critical',
    0.28,
    0.52,
    0.28,
    0.24,
    true,
    true,
    'Мониторы наблюдения, капсулы и отчёт о вертикальной мембране.',
    ['Наблюдение', 'Камера 1', 'Архив 0'],
    'Заберите отчёт профессора Орлова — время петли на исходе.'
  ),
  makeFloorConfig(
    2,
    'Экспериментальный зал',
    'Камера изоляции',
    'critical',
    0.24,
    0.56,
    0.3,
    0.26,
    true,
    true,
    'В комнате наблюдения спряталась Лиза Смирнова с мастер-картой нулевого этажа.',
    ['Пост 02', 'Камера 3', 'Изолятор'],
    'Спасите Лизу и получите мастер-карту допуска к 0-му этажу!'
  ),
  makeFloorConfig(
    1,
    'Архив техников 1978–1998',
    'Ваше личное дело',
    'critical',
    0.2,
    0.65,
    0.34,
    0.28,
    true,
    true,
    'Здесь хранятся досье всех прошлых смен — и ваша фотография двадцатилетней давности.',
    ['Досье', 'Шлюз-0', 'Пульт'],
    'Восстановите память о 1978 и 1989 годах и откройте дверь к 0-му уровню.'
  ),
  makeFloorConfig(
    0,
    'Уровень 0 · Ядро контура',
    'Главный терминал',
    'evacuation',
    0.7,
    0.22,
    0.05,
    0.0,
    false,
    true,
    'Центр комплекса «Ядро-0». Отсюда диспетчер управлял петлёй. Время решить судьбу лифта.',
    ['Пульт Ядра', 'Архив 00', 'Выход'],
    'Пройдите к зелёному терминалу «Ядро-0» и выберите судьбу комплекса.'
  ),
];

function createMonster(
  id: string,
  type: MonsterType,
  x: number,
  z: number,
  difficultyScale: number,
  mimicVoiceName?: string
): MonsterEntity {
  const base =
    type === 'breaker'
      ? { hp: 110, speed: 1.5, damageToDoor: 18, damageToPlayer: 28 }
      : type === 'watcher'
      ? { hp: 70, speed: 1.15, damageToDoor: 6, damageToPlayer: 18 }
      : type === 'listener'
      ? { hp: 72, speed: 2.85, damageToDoor: 12, damageToPlayer: 24 }
      : type === 'mimic'
      ? { hp: 65, speed: 2.7, damageToDoor: 14, damageToPlayer: 22 }
      : type === 'neighbor'
      ? { hp: 78, speed: 2.35, damageToDoor: 11, damageToPlayer: 20 }
      : { hp: 60, speed: 1.9, damageToDoor: 10, damageToPlayer: 18 };

  return {
    id,
    type,
    x,
    z,
    homeX: x,
    homeZ: z,
    hp: Math.round(base.hp * difficultyScale),
    maxHp: Math.round(base.hp * difficultyScale),
    speed: base.speed,
    damageToDoor: base.damageToDoor,
    damageToPlayer: base.damageToPlayer,
    state: type === 'watcher' || type === 'neighbor' ? 'wandering' : 'wandering',
    stateTimer: 1.4,
    attackCooldown: 0,
    walkCycle: 0,
    hitFlash: 0,
    staggerTimer: 0,
    lastKnownX: x,
    lastKnownZ: z,
    alertness: 0,
    patrolDir: 1,
    disguiseBroken: false,
    mimicVoiceName,
    whisperLine:
      type === 'neighbor'
        ? 'Сосед... пусти меня в лифт, я просто замёрз на лестнице...'
        : type === 'mimic'
        ? `(${mimicVoiceName ?? 'Голос за дверью'}): «Открой скорее, я прямо за дверью!»`
        : undefined,
  };
}

function createSurvivor(
  id: string,
  name: string,
  role: SurvivorRole,
  x: number,
  z: number,
  quote: string,
  floorFound: number,
  isMimicTrap = false
): SurvivorEntity {
  return {
    id,
    name,
    role,
    x,
    z,
    hp: 100,
    maxHp: 100,
    speed: 2.35,
    state: 'waiting',
    quote,
    quoteTimer: 0,
    actionCooldown: 0,
    walkCycle: 0,
    floorFound,
    talkedTo: false,
    isMimicTrap,
  };
}

function makeItem(id: string, type: FloorItem['type'], x: number, z: number): FloorItem {
  return { id, type, x, z, collected: false };
}

function makeLore(
  id: string,
  loreId: string,
  kind: LoreKind,
  x: number,
  z: number
): FloorLoreItem {
  return { id, loreId, kind, x, z, collected: false };
}

export function buildInitialFloors(_seedOffset = 0): Record<number, FloorRuntimeState> {
  const result: Record<number, FloorRuntimeState> = {};

  const loreMap: Record<number, FloorLoreItem[]> = {
    20: [makeLore('fl_20', 'ch1_order', 'note', -2.3, -6.2)],
    19: [makeLore('fl_19', 'ch1_diary_resident', 'diary', 2.4, -12.5)],
    18: [makeLore('fl_18', 'ch1_phone_18', 'phone', -1.25, -9.5)],
    16: [makeLore('fl_16', 'ch1_basement_photo', 'photo', -2.5, -18.5)],
    15: [makeLore('fl_15', 'ch2_cassette_driver', 'cassette', 2.4, -12.8)],
    13: [makeLore('fl_13', 'ch2_floor13_tape', 'cassette', 0.0, -21.2)],
    12: [makeLore('fl_12', 'ch2_tunnel_doc', 'document', -2.3, -18.2)],
    11: [makeLore('fl_11', 'ch3_medcard', 'document', 2.4, -12.4)],
    10: [makeLore('fl_10', 'ch3_doctor_diary', 'diary', -2.4, -6.2)],
    8: [makeLore('fl_8', 'ch3_morgue_phone', 'phone', 1.15, -16.5)],
    7: [makeLore('fl_7', 'ch4_bunker_order', 'document', -2.3, -6.3)],
    5: [makeLore('fl_5', 'ch4_server_cassette', 'cassette', 2.4, -12.6)],
    3: [makeLore('fl_3', 'ch5_lab_report', 'document', -2.4, -6.4)],
    1: [makeLore('fl_1', 'ch5_secret_truth', 'diary', 2.3, -12.6)],
  };

  for (const cfg of FLOOR_CONFIGS) {
    const f = cfg.floor;
    const scale = 1 + (20 - f) * 0.025;
    const survivors: SurvivorEntity[] = [];
    const monsters: MonsterEntity[] = [];
    const items: FloorItem[] = [];
    const loreItems = loreMap[f] ?? [];
    const interactables: FloorInteractable[] = [];
    const obstacles: FloorObstacle[] = [];
    let movingProp: MovingPropState | undefined;

    // Floor-specific varied physical layouts (barricades, crates, gurneys, server racks)
    if (f === 19 || f === 17) {
      obstacles.push({
        id: `ob_${f}_1`,
        kind: 'barricade',
        x: 0.55,
        z: -7.8,
        halfW: 0.65,
        halfD: 0.35,
        height: 1.25,
        blocksSight: true,
      });
      obstacles.push({
        id: `ob_${f}_2`,
        kind: 'crate',
        x: -0.65,
        z: -14.2,
        halfW: 0.55,
        halfD: 0.55,
        height: 1.4,
        blocksSight: true,
      });
    } else if (f === 15 || f === 14 || f === 13) {
      obstacles.push({
        id: `ob_${f}_1`,
        kind: 'pillar',
        x: -0.55,
        z: -9.5,
        halfW: 0.35,
        halfD: 0.35,
        height: 2.5,
        blocksSight: true,
      });
      obstacles.push({
        id: `ob_${f}_2`,
        kind: 'crate',
        x: 0.65,
        z: -16.0,
        halfW: 0.55,
        halfD: 0.5,
        height: 1.35,
        blocksSight: true,
      });
    } else if (f <= 11 && f >= 8) {
      obstacles.push({
        id: `ob_${f}_1`,
        kind: 'gurney',
        x: -0.55,
        z: -8.6,
        halfW: 0.45,
        halfD: 0.9,
        height: 0.95,
        blocksSight: false,
      });
      obstacles.push({
        id: `ob_${f}_2`,
        kind: 'gurney',
        x: 0.6,
        z: -15.4,
        halfW: 0.45,
        halfD: 0.9,
        height: 0.95,
        blocksSight: false,
      });
    } else if (f <= 7 && f >= 1) {
      obstacles.push({
        id: `ob_${f}_1`,
        kind: 'rack',
        x: -0.65,
        z: -9.2,
        halfW: 0.45,
        halfD: 0.75,
        height: 2.1,
        blocksSight: true,
      });
      obstacles.push({
        id: `ob_${f}_2`,
        kind: 'rack',
        x: 0.65,
        z: -16.8,
        halfW: 0.45,
        halfD: 0.75,
        height: 2.1,
        blocksSight: true,
      });
    }

    // Psychological Horror: shifting prop when player turns away!
    if (f === 19 || f === 16 || f === 11 || f === 8 || f === 3) {
      movingProp = {
        id: `mp_${f}`,
        kind: f >= 16 ? 'chair' : f >= 8 ? 'wheelchair' : 'mannequin',
        x: 0.85,
        z: -10.5,
        altX: -0.75,
        altZ: -5.2,
        yaw: 0.4,
        shifted: false,
      };
    }

    // Interactive Quest Objectives & Locked Rooms per Floor
    if (f === 18) {
      interactables.push({
        id: 'cab_18_fuse',
        kind: 'cabinet',
        label: 'Шкаф кв. 73 (предохранитель)',
        x: -2.4,
        z: -6.2,
        resolved: false,
        givesItem: 'fuse',
      });
      interactables.push({
        id: 'brk_18',
        kind: 'breaker_box',
        label: 'Настенный электрощит (18 эт.)',
        x: 1.35,
        z: -11.5,
        resolved: false,
        unlocksFloor: 12,
        questId: 'q_power_18',
      });
    } else if (f === 17) {
      interactables.push({
        id: 'cab_17_key',
        kind: 'cabinet',
        label: 'Ящик подсобки (ключ подвала)',
        x: 2.45,
        z: -12.6,
        resolved: false,
        givesKey: 'basement_key',
      });
    } else if (f === 16) {
      interactables.push({
        id: 'door_16_lock',
        kind: 'locked_door',
        label: 'Стальной шлюз подвала №17',
        x: -1.65,
        z: -18.5,
        resolved: false,
        requiredKey: 'basement_key',
        givesItem: 'fuse',
        unlocksFloor: 12,
        questId: 'q_basement_16',
      });
    } else if (f === 13) {
      interactables.push({
        id: 'brk_13',
        kind: 'altar_13',
        label: 'Релейный пульт 13-го этажа (1989)',
        x: 0.0,
        z: -19.2,
        resolved: false,
        unlocksFloor: 8,
        questId: 'q_floor13_mystery',
      });
    } else if (f === 12) {
      interactables.push({
        id: 'brk_12',
        kind: 'breaker_box',
        label: 'Шлюзовой щиток метро (доступ 11–8)',
        x: 1.35,
        z: -17.0,
        resolved: false,
        unlocksFloor: 8,
      });
    } else if (f === 10) {
      interactables.push({
        id: 'cab_10_hkey',
        kind: 'cabinet',
        label: 'Сейф ординаторской (ключ-карта архива)',
        x: 2.45,
        z: -12.5,
        resolved: false,
        givesKey: 'hospital_key',
      });
    } else if (f === 9) {
      interactables.push({
        id: 'door_9_lock',
        kind: 'locked_door',
        label: 'Дверь закрытого архива (9 эт.)',
        x: -1.65,
        z: -18.5,
        resolved: false,
        requiredKey: 'hospital_key',
        givesKey: 'bunker_code',
        unlocksFloor: 4,
        questId: 'q_hospital_key',
      });
    } else if (f === 5) {
      interactables.push({
        id: 'brk_5_bunker',
        kind: 'breaker_box',
        label: 'Серверный щит «Гранит» (доступ 3–0)',
        x: -1.35,
        z: -18.2,
        resolved: false,
        requiredKey: 'bunker_code',
        unlocksFloor: 0,
        questId: 'q_bunker_relay',
      });
    } else if (f === 1) {
      interactables.push({
        id: 'door_1_core',
        kind: 'locked_door',
        label: 'Терминал памяти 1978–1998',
        x: -1.65,
        z: -18.5,
        resolved: false,
        requiredKey: 'core_card',
        questId: 'q_core_truth',
      });
    }

    // Named survivors — NO auto-boarding; player must converse & accept/refuse!
    if (f === 19) {
      survivors.push(
        createSurvivor(
          's_19',
          'Иван Егоров',
          'guard',
          -0.65,
          -10.2,
          'Эй, техник! За завалом кто-то ходит — поговори со мной и пусти в кабину!',
          19
        )
      );
    } else if (f === 14) {
      survivors.push(
        createSurvivor(
          's_14',
          'Сергей Петров',
          'engineer',
          2.3,
          -12.3,
          'Тшш! Не шуми на платформе... Я чинил здесь реле, заберёшь меня?',
          14
        )
      );
    } else if (f === 10) {
      survivors.push(
        createSurvivor(
          's_10',
          'Елена Морозова',
          'nurse',
          -2.2,
          -6.3,
          'Тише, пожалуйста! Я врач Елена — поговорите со мной перед тем, как открыть!',
          10
        )
      );
    } else if (f === 8) {
      // Mimic trap posing as a terrified resident calling for help!
      survivors.push(
        createSurvivor(
          's_8_mimic',
          'Анна (?)',
          'resident',
          -0.2,
          -11.2,
          'Откройте, я так замёрзла в морге! Это я, Анна из 19-го этажа!',
          8,
          true
        )
      );
    } else if (f === 6) {
      survivors.push(
        createSurvivor(
          's_6',
          'Майор Громов',
          'guard',
          0.45,
          -11.8,
          'Стой, свой! У меня шифр от бункера, подойди ближе.',
          6
        )
      );
    } else if (f === 2) {
      survivors.push(
        createSurvivor(
          's_2',
          'Лиза Смирнова',
          'child',
          -2.2,
          -12.4,
          'Дядя техник, у меня папина ключ-карта от нулевого этажа... вы заберёте меня?',
          2
        )
      );
    }

    // Distinct Monster Archetypes & Stealth/AI Placements
    if (f === 18) {
      monsters.push(createMonster('m_18_w', 'watcher', 0.25, -17.5, scale));
    } else if (f === 17) {
      monsters.push(createMonster('m_17_l', 'listener', -0.2, -16.2, scale));
    } else if (f === 16) {
      monsters.push(createMonster('m_16_n', 'neighbor', 0.35, -13.6, scale));
    } else if (f === 15) {
      monsters.push(createMonster('m_15_w', 'watcher', -0.2, -17.8, scale));
    } else if (f === 14) {
      monsters.push(createMonster('m_14_l', 'listener', -0.3, -15.4, scale));
    } else if (f === 13) {
      monsters.push(createMonster('m_13_m', 'mimic', 0.15, -14.2, scale, 'Диспетчер / Иван'));
      monsters.push(createMonster('m_13_b', 'breaker', -0.45, -20.6, scale));
    } else if (f === 12) {
      monsters.push(createMonster('m_12_n', 'neighbor', 0.4, -14.8, scale));
    } else if (f === 11) {
      monsters.push(createMonster('m_11_l', 'listener', -0.3, -13.8, scale));
    } else if (f === 10) {
      monsters.push(createMonster('m_10_n', 'neighbor', 0.4, -16.0, scale));
      monsters.push(createMonster('m_10_w', 'watcher', 0.0, -20.8, scale));
    } else if (f === 9) {
      monsters.push(createMonster('m_9_l1', 'listener', -0.5, -13.0, scale));
      monsters.push(createMonster('m_9_l2', 'listener', 0.5, -18.2, scale));
    } else if (f === 8) {
      monsters.push(createMonster('m_8_m', 'mimic', 0.1, -15.0, scale, 'Анна'));
    } else if (f === 7) {
      monsters.push(createMonster('m_7_n', 'neighbor', 0.35, -15.8, scale));
    } else if (f === 6) {
      monsters.push(createMonster('m_6_b', 'breaker', -0.2, -16.5, scale));
    } else if (f === 5) {
      monsters.push(createMonster('m_5_b', 'breaker', 0.3, -15.8, scale));
      monsters.push(createMonster('m_5_l', 'listener', -0.5, -20.2, scale));
    } else if (f === 4) {
      monsters.push(createMonster('m_4_b', 'breaker', 0.0, -14.6, scale));
      monsters.push(createMonster('m_4_w', 'watcher', 2.2, -12.8, scale));
    } else if (f === 3) {
      monsters.push(createMonster('m_3_l', 'listener', -0.4, -14.4, scale));
      monsters.push(createMonster('m_3_m', 'mimic', 0.4, -19.5, scale, 'Техник-двойник'));
    } else if (f === 2) {
      monsters.push(createMonster('m_2_b', 'breaker', 0.0, -15.8, scale));
      monsters.push(createMonster('m_2_l', 'listener', 2.1, -18.2, scale));
    } else if (f === 1) {
      monsters.push(createMonster('m_1_m', 'mimic', -0.4, -13.8, scale, 'Твой голос'));
      monsters.push(createMonster('m_1_b', 'breaker', 0.3, -17.5, scale));
    }

    // Meaningful survival supplies including fuses
    if (f === 20) items.push(makeItem('it_20_bat', 'battery', 0.9, -4.5));
    else if (f === 18) items.push(makeItem('it_18_med', 'medkit', 2.2, -12.5));
    else if (f === 16) items.push(makeItem('it_16_scr', 'scrap', -2.4, -6.5));
    else if (f === 15) items.push(makeItem('it_15_fus', 'fuse', 2.3, -6.2));
    else if (f === 13) items.push(makeItem('it_13_scr', 'scrap', -2.4, -12.4));
    else if (f === 11) items.push(makeItem('it_11_med', 'medkit', -2.2, -6.3));
    else if (f === 9) items.push(makeItem('it_9_bat', 'battery', 2.2, -18.5));
    else if (f === 7) items.push(makeItem('it_7_fus', 'fuse', 2.3, -6.5));
    else if (f === 5) items.push(makeItem('it_5_bat', 'battery', -2.3, -12.5));
    else if (f === 3) items.push(makeItem('it_3_med', 'medkit', 2.4, -12.4));
    else if (f === 1) items.push(makeItem('it_1_scr', 'scrap', -2.4, -6.5));

    result[f] = {
      config: cfg,
      visited: f === 20,
      cleared: f === 20 || f === 0,
      powerRestored: f === 20 || f === 19 || f === 0,
      survivors,
      monsters,
      items,
      loreItems,
      interactables,
      obstacles,
      movingProp,
      scratchesOnWalls: f <= 16 ? Math.min(8, Math.floor((20 - f) / 2)) : 0,
    };
  }

  return result;
}
