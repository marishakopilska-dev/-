import { GameWorld, KeyId, QuestState } from './types';

export const KEY_LABELS_RU: Record<KeyId, string> = {
  basement_key: 'Ключ от техподвала №17',
  metro_key: 'Жетон дежурного метро',
  hospital_key: 'Ключ-карта архива',
  bunker_code: 'Шифр гермозатвора «Гранит»',
  core_card: 'Мастер-карта «Ядро-0»',
};

export function buildInitialQuests(): QuestState[] {
  return [
    {
      id: 'q_power_18',
      chapter: 1,
      title: 'Восстановить контур этажа 18',
      situation:
        'На 18-м этаже выбило питание шахты — спуск ниже 16-го заблокирован, в коридоре звонит внутренний телефон.',
      objective:
        'Найдите предохранитель в квартире №73 (18 эт.) и установите его в настенный электрощит коридора.',
      danger: 'Шум шагов и яркий фонарь привлекают тварей. Используйте [C] для тихого шага.',
      reward: 'Разблокировка спуска на этажи 15–12 (Метро «Глубокая-2»).',
      failureConsequence: 'Без починки щитка спуск ниже подвала заблокирован.',
      status: 'active',
      targetFloor: 18,
      progress: 0,
      maxProgress: 1,
    },
    {
      id: 'q_basement_16',
      chapter: 1,
      title: 'Открыть гермошлюз подвала №17',
      situation:
        'Стальная дверь техузла на 16-м этаже заперта на старый навесной замок.',
      objective:
        'Отыщите ключ от техподвала в подсобке 17-го этажа и откройте стальную дверь на 16-м.',
      danger: 'На 17-м этаже бродит слепой Слушатель — двигайтесь в приседе и гасите свет.',
      reward: 'Проход в подземную ветку метро и +1 предохранитель.',
      failureConsequence: 'Без ключа техузел останется закрытым.',
      status: 'active',
      targetFloor: 16,
      progress: 0,
      maxProgress: 1,
    },
    {
      id: 'q_floor13_mystery',
      chapter: 2,
      title: 'Приказ диспетчера: 13-й этаж',
      situation:
        'Диспетчер строго запретил открывать двери на 13-м этаже, но лифт сам тянет кабину к этому уровню.',
      objective:
        'Остерегайтесь Подражателя на 13-м этаже, доберитесь до релейного узла в тоннеле и заберите плёнку 1989 года.',
      danger: 'Подражатель имитирует голоса людей за закрытыми дверями. Проверяйте радиоканал 101.3 / 13.0.',
      reward: 'Разоблачение лжи диспетчера и доступ к больнице (11–8).',
      failureConsequence: 'Ловушка Подражателя или потеря правды о 1989 годе.',
      status: 'pending',
      targetFloor: 13,
      progress: 0,
      maxProgress: 1,
    },
    {
      id: 'q_hospital_key',
      chapter: 3,
      title: 'Карантин и шифр бункера',
      situation:
        'Спуск к военному бункеру перекрыт кодовым реле. Врачи оставили ключ-карту и шифр в корпусе №4.',
      objective:
        'Поговорите с доктором Еленой (10 эт.) или вскройте шкаф архива (9 эт.), чтобы получить доступ к бункеру (7–4).',
      danger: 'Два Слушателя в тихих палатах и поддельные крики о помощи.',
      reward: 'Разблокировка этажей военного бункера (7–4).',
      failureConsequence: 'Нельзя опуститься ниже больничного морга.',
      status: 'pending',
      targetFloor: 9,
      progress: 0,
      maxProgress: 1,
    },
    {
      id: 'q_bunker_relay',
      chapter: 4,
      title: 'Перегрузка серверного узла',
      situation:
        'В бункере «Гранит» рубильник питания «Ядро-0» обесточен, а на 6-м этаже кто-то выдаёт себя за бойца.',
      objective:
        'Запустите резервный щиток в серверной (5 эт.) и заберите мастер-карту допуска к лаборатории.',
      danger: 'В бункере охотится Сосед и Ломатель, пробивающий двери кабины.',
      reward: 'Доступ в секретную лабораторию (3–0).',
      failureConsequence: 'Кабина не пройдёт ниже 4-го этажа.',
      status: 'pending',
      targetFloor: 5,
      progress: 0,
      maxProgress: 1,
    },
    {
      id: 'q_core_truth',
      chapter: 5,
      title: 'Протокол «Нулевой техник»',
      situation:
        'Архивы 1978, 1989 и 1998 годов содержат ваше имя. Ваша память о прошлых сменах была стёрта.',
      objective:
        'Найдите личное дело на 1-м этаже, раскройте истинную роль диспетчера и активируйте пульт на 0-м этаже.',
      danger: 'Максимальная активность аномалий: голос собственного эха, сбои монитора и Пассажир-невидимка.',
      reward: 'Доступ к Истинной концовке разрыва петли.',
      failureConsequence: 'Контур останется активным, а цикл повторится снова.',
      status: 'pending',
      targetFloor: 0,
      progress: 0,
      maxProgress: 1,
    },
  ];
}

export interface RadioChannelInfo {
  channel: 1 | 2 | 3;
  freq: string;
  name: string;
  getMessage: (world: GameWorld) => string;
}

export const RADIO_CHANNELS: RadioChannelInfo[] = [
  {
    channel: 1,
    freq: '87.4 МГц',
    name: 'Диспетчер РЭУ-4',
    getMessage: (world) => {
      if (world.consequences.dispatcherExposed || world.currentFloor <= 12) {
        return '«Техник... вы нарушили инструкцию. Я всё ещё вижу вас через камеру кабины. Не спускайтесь к 0-му...»';
      }
      if (world.currentFloor <= 15) {
        return '«Повторяю приказ: ни при каких обстоятельствах не открывайте двери на 13-м этаже! Проезжайте его без остановки.»';
      }
      return '«Заявка №418 активна. Проверьте щиток на 18-м и спуститесь в подвал. На 13-й этаж — ни ногой!»';
    },
  },
  {
    channel: 2,
    freq: '101.3 МГц',
    name: 'Шахтовый эфир',
    getMessage: (world) => {
      const floorState = world.floors[world.currentFloor];
      if (!floorState) return '[Тихий фон трансформатора]';
      const hasMimic = floorState.monsters.some(
        (m) => m.type === 'mimic' && m.state !== 'dead' && m.state !== 'vanished'
      );
      const hasListener = floorState.monsters.some(
        (m) => m.type === 'listener' && m.state !== 'dead'
      );
      const hasNeighbor = floorState.monsters.some(
        (m) => m.type === 'neighbor' && m.state !== 'dead'
      );
      const realSurvivors = floorState.survivors.filter((s) => s.state === 'waiting' && !s.isMimicTrap);

      if (hasMimic) {
        return '«[Искажение сигнала]... Помогите... Откройте дверь... Это ваш... [повторяет зацикленную фразу без дыхания]»';
      }
      if (hasListener) {
        return '[Прерывистое прислушивание, скрежет когтей о бетон] «Он ориентируется на звук шагов и яркий свет...»';
      }
      if (hasNeighbor) {
        return '«...сосед... почему вы не открываете... я стою прямо у вашего коридора...»';
      }
      if (realSurvivors.length > 0) {
        return `«Живой сигнал рации поблизости: ${realSurvivors[0].name} ждёт на ${world.currentFloor} этаже.»`;
      }
      return '«[Гул вентиляционной шахты]... Чисто. Двигайтесь осторожно.»';
    },
  },
  {
    channel: 3,
    freq: '13.0 МГц',
    name: 'Чёрная частота 1989',
    getMessage: (world) => {
      if (world.currentFloor === 13) {
        return '«[Вашим собственным голосом]: Я уже спускался сюда в 1989-м. Диспетчер солгал — 13-й этаж хранит правду!»';
      }
      if (world.subsystems.cabinStowawayAlerted || world.passengers.some((p) => p.isMimicTrap)) {
        return '«ТРЕВОГА КОНТУРА: Внутри кабины зафиксирован лишний биосигнал! Осмотрите пассажиров!»';
      }
      if (world.consequences.memoryRestored || world.secretCluesCount >= 3) {
        return '«[Архивная запись 1978]: Объект №17 стабилен. Память техника сброшена перед новой сменой.»';
      }
      return '«[Шёпот из-за стенки кабины]... ты уже был здесь... посмотри на номер смены...»';
    },
  },
];

export function markQuestActive(world: GameWorld, questId: string): void {
  const q = world.quests.find((x) => x.id === questId);
  if (q && q.status === 'pending') {
    q.status = 'active';
  }
}

export function completeQuest(world: GameWorld, questId: string): boolean {
  const q = world.quests.find((x) => x.id === questId);
  if (!q || q.status === 'completed') return false;
  q.status = 'completed';
  q.progress = q.maxProgress;
  return true;
}

export function failQuest(world: GameWorld, questId: string): boolean {
  const q = world.quests.find((x) => x.id === questId);
  if (!q || q.status === 'completed' || q.status === 'failed') return false;
  q.status = 'failed';
  return true;
}
