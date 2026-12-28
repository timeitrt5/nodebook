import React, { createContext, useContext } from 'react';
import { Locale, ThemePresetId } from '../types/workspace';

export type { Locale };

export const DEFAULT_LOCALE: Locale = 'ru';

export interface Translations {
  common: {
    cancel: string;
    delete: string;
    done: string;
    clear: string;
    save: string;
    confirm: string;
    loading: string;
    untitledNote: string;
    justNow: string;
    yesterday: string;
    minAgo: (n: number) => string;
    hourAgo: (n: number) => string;
    daysAgo: (n: number) => string;
    zoomIn: string;
    zoomOut: string;
    fitToView: string;
    resetView: string;
  };
  sidebar: {
    notes: string;
    graphBoard: string;
    taskPlanner: string;
    settings: string;
    trash: string;
    searchPlaceholder: string;
    library: string;
    allNotes: string;
    pinned: string;
    tags: string;
    addTagsHint: string;
    addTagsSubHint: string;
    newNote: string;
    expandSidebar: string;
    collapseSidebar: string;
    expandTag: (name: string) => string;
    collapseTag: (name: string) => string;
  };
  notes: {
    allNotesTitle: string;
    pinnedTitle: string;
    noteCount: (n: number) => string;
    filterPlaceholder: string;
    noNotesMatch: string;
    noNotesYet: string;
    clearFilter: string;
    emptyNote: string;
    emptyStatePrompt: string;
    createNote: string;
    createFirstNote: string;
    linksCount: (n: number) => string;
    doneRatio: (done: number, total: number) => string;
    bold: string;
    italic: string;
    heading: string;
    checkbox: string;
    bulletList: string;
    quote: string;
    inlineCode: string;
    insertWikiLink: string;
    modeEdit: string;
    modeSplit: string;
    modeRead: string;
    pinNote: string;
    unpinNote: string;
    toggleHubOn: string;
    toggleHubOff: string;
    graphButton: string;
    graphButtonTitle: string;
    exportMd: string;
    focusEnter: string;
    focusExit: string;
    deleteNote: string;
    noteTitlePlaceholder: string;
    updatedLabel: (rel: string) => string;
    wordsCount: (n: number) => string;
    graphHubBadge: string;
    editorPlaceholder: string;
    linkToNote: string;
    linkedTasks: (n: number) => string;
    backlinks: (n: number) => string;
    emptyPreviewHint: string;
    openNoteTooltip: (title: string) => string;
    createNoteTooltip: (title: string) => string;
    noteCreatedToast: (title: string) => string;
    noteExportedToast: (title: string) => string;
    noteDeletedToast: string;
    wikiFallback: string;
    boldFallback: string;
    italicFallback: string;
    codeFallback: string;
    heading1: string;
    heading2: string;
    codeBlock: string;
    insertImage: string;
    collapseList: string;
    expandList: string;
    duplicateNote: string;
    noteDuplicatedToast: string;
    moveToTrash: string;
    focusModeShort: string;
    codeBlockFallback: string;
  };
  graphBoard: {
    networkGraph: string;
    infiniteBoard: string;
    graphStats: (notes: number, tasks: number) => string;
    boardStats: (cards: number, edges: number) => string;
    tabGraph: string;
    tabBoard: string;
  };
  graph: {
    legendHub: string;
    legendNote: string;
    legendTask: string;
    controls: string;
    gravity: string;
    linkDistance: string;
    nodeSize: string;
    showLabels: string;
    showTagHubs: string;
    incompleteTasksOnly: string;
    drawerHubNote: string;
    drawerNote: string;
    drawerTask: string;
    drawerTagHub: string;
    closeDrawer: string;
    majorHubNode: string;
    openEditor: string;
    dueDate: string;
    priority: string;
    priorityLow: string;
    priorityMedium: string;
    priorityHigh: string;
    openLinkedNote: string;
    connectedNotesCount: (n: number) => string;
    untitled: string;
    emptyTitle: string;
    emptySubtitle: string;
    createFirstNote: string;
    controlsHint: string;
    controlsHint3D: string;
    modeToggleLabel: string;
    mode2d: string;
    mode3d: string;
  };
  board: {
    move: string;
    connect: string;
    note: string;
    checklist: string;
    sticky: string;
    connectHintSource: string;
    connectHintTarget: string;
    newNoteCard: string;
    newChecklistCard: string;
    newStickyCard: string;
    defaultCardBody: string;
    firstActionItem: string;
    addItemPlaceholder: string;
    noLinkedNote: string;
    openLinkedNote: string;
    deleteCard: string;
    resizeHint: string;
    removeConnectionTitle: string;
    connectionRemovedToast: string;
    cardsConnectedToast: string;
    setTone: (tone: string) => string;
    emptyTitle: string;
    emptySubtitle: string;
    addFirstCard: string;
    frame: string;
    newFrameTitle: string;
    framePlaceholder: string;
    duplicate: string;
    openAsNote: string;
    openedNoteToast: (title: string) => string;
    createdNoteFromCardToast: (title: string) => string;
    cardDuplicatedToast: string;
    clickToEditHint: string;
    editEdgeLabel: string;
    edgeLabelPlaceholder: string;
    deleteEdge: string;
    undo: string;
    redo: string;
    snapToGrid: string;
    colors: {
      default: string;
      green: string;
      blue: string;
      amber: string;
      red: string;
    };
  };
  tasks: {
    title: string;
    today: string;
    upcoming: string;
    allTasks: string;
    hideCompleted: string;
    filterPriority: string;
    priorityAll: string;
    addPlaceholder: string;
    addButton: string;
    priorityHigh: string;
    priorityMedium: string;
    priorityLow: string;
    priorityHighShort: string;
    priorityMediumShort: string;
    priorityLowShort: string;
    priorityLabel: (level: string) => string;
    linkNoteOptional: string;
    linkCardOptional: string;
    subToday: string;
    subUpcoming: string;
    subAll: string;
    doneSummary: (done: number, total: number) => string;
    emptyState: string;
    emptyTitle: string;
    emptySubtitle: string;
    addFirstTask: string;
    tomorrow: string;
    overduePrefix: (date: string) => string;
    editDueDate: string;
    editPriority: string;
    deleteTask: string;
    taskAddedToast: string;
  };
  palette: {
    placeholder: string;
    dialogLabel: string;
    groupActions: string;
    groupNotes: string;
    groupTasks: string;
    groupBoardCards: string;
    groupThemes: string;
    createNoteNamed: (q: string) => string;
    createNewNote: string;
    openGraph: string;
    openBoard: string;
    openTasks: string;
    toggleFocus: string;
    openSettings: string;
    switchThemeTo: (name: string) => string;
    taskDone: string;
    noResults: string;
  };
  settings: {
    title: string;
    storageBrowser: string;
    storageTauri: string;
    languageTitle: string;
    languageDesc: string;
    languageRu: string;
    languageEn: string;
    languageChangedToast: string;
    themePresetsTitle: string;
    themePresetsDesc: string;
    themeChangedToast: (name: string) => string;
    appearanceTitle: string;
    appearanceDesc: string;
    accentColor: string;
    setAccentLabel: (hex: string) => string;
    uiDensity: string;
    densityCompact: string;
    densitySpacious: string;
    editorFontSize: string;
    boardBackground: string;
    bgDots: string;
    bgLines: string;
    bgBlank: string;
    graphTitle: string;
    graphDesc: string;
    showLabels: string;
    showTagHubs: string;
    incompleteOnly: string;
    graphBackground: string;
    graphBackgroundDesc: string;
    graphBgSolid: string;
    graphBgStarfield: string;
    graphBgCodeRain: string;
    graphBgGrid: string;
    backupTitle: string;
    backupDesc: string;
    backupJson: string;
    restoreJson: string;
    exportZip: string;
    archiving: string;
    backupDownloadedToast: string;
    restoreSuccessToast: string;
    restoreErrorToast: string;
    zipExportedToast: (n: number) => string;
    zipErrorToast: string;
    resetTitle: string;
    resetDesc: string;
    resetButton: string;
    confirmReset: string;
    resetDoneToast: string;
  };
  quickCapture: {
    buttonTitle: string;
    placeholderTask: string;
    placeholderNote: string;
    modeTask: string;
    modeNote: string;
    submitHint: string;
    submit: string;
    dialogLabel: string;
    capturedTaskToast: string;
    capturedNoteToast: string;
  };
  daily: {
    buttonLabel: string;
    calendarTitle: string;
    prevMonth: string;
    nextMonth: string;
    todayLabel: string;
    weekdays: string[];
    dayHasActivity: (date: string) => string;
    openDayNote: (date: string) => string;
    template: (date: string) => string;
  };
  images: {
    pastedNoteToast: string;
    pastedBoardToast: string;
    imageCardTitle: string;
    pasteErrorToast: string;
    fallbackLabel: string;
  };
  localGraph: {
    buttonLabel: string;
    buttonTitle: string;
    panelTitle: string;
    closePanel: string;
    emptyHint: string;
    hopsCaption: string;
  };
  tagColors: {
    sectionTitle: string;
    sectionDesc: string;
    tagPlaceholder: string;
    addButton: string;
    removeLabel: (tag: string) => string;
    emptyHint: string;
    duplicateToast: string;
  };
  pomodoro: {
    focusLabel: string;
    breakLabel: string;
    presetFocus: string;
    presetBreak: string;
    start: string;
    pause: string;
    reset: string;
    linkTask: string;
    noTask: string;
    activeTaskLabel: string;
    focusDoneToast: string;
    breakDoneToast: string;
    pickTaskTitle: string;
  };
  codeBlock: {
    copy: string;
    copied: string;
    plainText: string;
  };
  tabs: {
    closeTab: string;
    newTab: string;
  };
  splitView: {
    toggleOpen: string;
    toggleClose: string;
    paneNote: string;
    paneGraph: string;
    paneTasks: string;
    selectNote: string;
    noNoteSelected: string;
    closePane: string;
  };
  trash: {
    title: string;
    subtitle: string;
    emptyTrash: string;
    confirmEmpty: string;
    restore: string;
    deleteForever: string;
    kindNote: string;
    kindTask: string;
    deletedAtLabel: (date: string) => string;
    emptyTitle: string;
    emptySubtitle: string;
    movedToTrashToast: string;
    restoredToast: string;
    deletedForeverToast: string;
    emptiedToast: string;
    openTrashHint: string;
  };
  backups: {
    sectionTitle: string;
    sectionDesc: string;
    createSnapshot: string;
    restore: string;
    emptyHint: string;
    snapshotSummary: (notes: number, tasks: number) => string;
    snapshotCreatedToast: string;
    snapshotRestoredToast: string;
  };
  dataStorage: {
    sectionTitle: string;
    sectionDesc: string;
    pathLabel: string;
    browserPathLabel: string;
    modeBrowserBadge: string;
    modeDesktopBadge: string;
    openFolder: string;
    changeFolder: string;
    browserModalTitle: string;
    browserModalDesc: string;
    browserModalJsonBtn: string;
    browserModalZipBtn: string;
    browserModalClose: string;
    changeFolderDesktopOnlyToast: string;
    folderOpenedToast: string;
    folderOpenErrorToast: (path: string) => string;
    folderChangedToast: (path: string) => string;
    usageTitle: string;
    usageDesc: string;
    refresh: string;
    refreshing: string;
    categoryNotesTasks: string;
    categoryNotesTasksHint: string;
    categoryAssets: string;
    categoryAssetsHint: (count: number) => string;
    categoryBackups: string;
    categoryBackupsHint: (count: number) => string;
    categoryTotal: string;
    measuredAtLabel: (time: string) => string;
  };
  wiki: {
    tabSettings: string;
    tabWiki: string;
    searchPlaceholder: string;
    noMatches: string;
    sections: {
      id: string;
      title: string;
      summary: string;
      items: { heading: string; body: string }[];
      shortcuts?: { keys: string; desc: string }[];
    }[];
  };
  themes: Record<ThemePresetId, { name: string; description: string }>;
}

function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} ${many}`;
  if (last === 1) return `${n} ${one}`;
  if (last >= 2 && last <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}

export const DICTIONARY: Record<Locale, Translations> = {
  ru: {
    common: {
      cancel: 'Отмена',
      delete: 'Удалить',
      done: 'Готово',
      clear: 'Сбросить',
      save: 'Сохранить',
      confirm: 'Подтвердить',
      loading: 'Загрузка пространства...',
      untitledNote: 'Без названия',
      justNow: 'Только что',
      yesterday: 'Вчера',
      minAgo: (n) => `${n} мин. назад`,
      hourAgo: (n) => `${n} ч. назад`,
      daysAgo: (n) => `${n} дн. назад`,
      zoomIn: 'Увеличить',
      zoomOut: 'Уменьшить',
      fitToView: 'Вместить все карточки',
      resetView: 'Сбросить раскладку и вид',
    },
    sidebar: {
      notes: 'Заметки',
      graphBoard: 'Граф и доска',
      taskPlanner: 'Задачи',
      settings: 'Настройки',
      trash: 'Корзина',
      searchPlaceholder: 'Поиск...',
      library: 'Библиотека',
      allNotes: 'Все заметки',
      pinned: 'Закреплённые',
      tags: 'Теги',
      addTagsHint: 'Нет созданных тегов',
      addTagsSubHint: 'Теги появятся здесь',
      newNote: 'Новая заметка',
      expandSidebar: 'Развернуть панель',
      collapseSidebar: 'Свернуть панель',
      expandTag: (name) => `Развернуть ${name}`,
      collapseTag: (name) => `Свернуть ${name}`,
    },
    notes: {
      allNotesTitle: 'Все заметки',
      pinnedTitle: 'Закреплённые',
      noteCount: (n) => pluralRu(n, 'заметка', 'заметки', 'заметок'),
      filterPlaceholder: 'Фильтр заметок...',
      noNotesMatch: 'Нет заметок, подходящих под текущий фильтр.',
      noNotesYet: 'Заметок пока нет.',
      clearFilter: 'Сбросить фильтр',
      emptyNote: 'Пустая заметка',
      emptyStatePrompt: 'Создайте свою первую заметку, чтобы начать писать.',
      createNote: 'Создать заметку',
      createFirstNote: '+ Создать первую заметку',
      linksCount: (n) => pluralRu(n, 'связь', 'связи', 'связей'),
      doneRatio: (done, total) => `${done}/${total} готово`,
      bold: 'Жирный',
      italic: 'Курсив',
      heading: 'Заголовок',
      checkbox: 'Чекбокс',
      bulletList: 'Список',
      quote: 'Цитата',
      inlineCode: 'Код',
      insertWikiLink: 'Вставить вики-ссылку',
      modeEdit: 'Правка',
      modeSplit: 'Сплит',
      modeRead: 'Чтение',
      pinNote: 'Закрепить заметку',
      unpinNote: 'Открепить заметку',
      toggleHubOn: 'Убрать статус хаба на графе',
      toggleHubOff: 'Отметить как главный хаб на графе',
      graphButton: 'Граф',
      graphButtonTitle: 'Открыть на графе связей',
      exportMd: 'Экспорт в .md',
      focusEnter: 'Режим фокуса (Ctrl+Shift+F)',
      focusExit: 'Выйти из режима фокуса (Ctrl+Shift+F)',
      deleteNote: 'Удалить заметку',
      noteTitlePlaceholder: 'Заголовок заметки',
      updatedLabel: (rel) => `Обновлено: ${rel}`,
      wordsCount: (n) => pluralRu(n, 'слово', 'слова', 'слов'),
      graphHubBadge: 'Хаб графа',
      editorPlaceholder: 'Пишите в Markdown... Используйте #теги/подтеги и [[Название заметки]] для связей.',
      linkToNote: 'Связать с заметкой',
      linkedTasks: (n) => `Связанные задачи (${n})`,
      backlinks: (n) => `Обратные ссылки (${n})`,
      emptyPreviewHint: 'Заметка пуста. Переключитесь в «Правка», чтобы начать писать.',
      openNoteTooltip: (title) => `Открыть «${title}»`,
      createNoteTooltip: (title) => `Создать заметку «${title}»`,
      noteCreatedToast: (title) => `Создана заметка «${title}»`,
      noteExportedToast: (title) => `Экспортировано «${title}.md»`,
      noteDeletedToast: 'Заметка удалена',
      wikiFallback: 'Название заметки',
      boldFallback: 'жирный текст',
      italicFallback: 'курсив',
      codeFallback: 'код',
      heading1: 'Заголовок H1',
      heading2: 'Заголовок H2',
      codeBlock: 'Блок кода',
      insertImage: 'Вставить изображение',
      collapseList: 'Скрыть список заметок',
      expandList: 'Показать список заметок',
      duplicateNote: 'Дублировать заметку',
      noteDuplicatedToast: 'Заметка продублирована',
      moveToTrash: 'Переместить в корзину',
      focusModeShort: 'Фокус',
      codeBlockFallback: 'код здесь',
    },
    graphBoard: {
      networkGraph: 'Граф связей',
      infiniteBoard: 'Бесконечная доска',
      graphStats: (notes, tasks) =>
        `${pluralRu(notes, 'заметка', 'заметки', 'заметок')} · ${pluralRu(tasks, 'задача', 'задачи', 'задач')}`,
      boardStats: (cards, edges) =>
        `${pluralRu(cards, 'карточка', 'карточки', 'карточек')} · ${pluralRu(edges, 'связь', 'связи', 'связей')}`,
      tabGraph: 'Граф связей',
      tabBoard: 'Бесконечная доска',
    },
    graph: {
      legendHub: 'Хаб / Тег',
      legendNote: 'Заметка',
      legendTask: 'Задача / Выбран',
      controls: 'Параметры',
      gravity: 'Притяжение',
      linkDistance: 'Длина связей',
      nodeSize: 'Размер узлов',
      showLabels: 'Показывать подписи',
      showTagHubs: 'Показывать хабы тегов',
      incompleteTasksOnly: 'Только активные задачи',
      drawerHubNote: 'Главный хаб',
      drawerNote: 'Заметка',
      drawerTask: 'Задача',
      drawerTagHub: 'Хаб тега',
      closeDrawer: 'Закрыть панель',
      majorHubNode: 'Главный узел графа',
      openEditor: 'В редактор',
      dueDate: 'Срок выполнения',
      priority: 'Приоритет',
      priorityLow: 'Низкий',
      priorityMedium: 'Средний',
      priorityHigh: 'Высокий',
      openLinkedNote: 'Открыть связанную заметку',
      connectedNotesCount: (n) => pluralRu(n, 'связанная заметка', 'связанные заметки', 'связанных заметок'),
      untitled: 'Без названия',
      emptyTitle: 'Ваш граф связей пока пуст',
      emptySubtitle: 'Создайте свою первую заметку или задачу, чтобы начать связывать идеи.',
      createFirstNote: '+ Создать первую заметку',
      controlsHint: 'Колёсико — зум · Перетаскивание — сдвиг · Клик по узлу — открыть заметку',
      controlsHint3D: '3D: перетаскивание — вращение · Колёсико — зум · Клик по узлу — открыть заметку',
      modeToggleLabel: 'Режим отображения графа 2D / 3D',
      mode2d: '2D',
      mode3d: '3D',
    },
    board: {
      move: 'Перемещение',
      connect: 'Соединить',
      note: 'Заметка',
      checklist: 'Чек-лист',
      sticky: 'Стикер',
      connectHintSource: 'Нажмите на исходную карточку, чтобы начать связь',
      connectHintTarget: 'Нажмите на целевую карточку для создания стрелки',
      newNoteCard: 'Новая карточка',
      newChecklistCard: 'Новый чек-лист',
      newStickyCard: 'Быстрый стикер',
      defaultCardBody: 'Нажмите, чтобы редактировать...',
      firstActionItem: 'Первый пункт',
      addItemPlaceholder: '+ Добавить пункт...',
      noLinkedNote: 'Без связанной заметки',
      openLinkedNote: 'Открыть связанную заметку',
      deleteCard: 'Удалить карточку',
      resizeHint: 'Потяните, чтобы изменить размер',
      removeConnectionTitle: 'Нажмите, чтобы выбрать · Двойной клик — подпись',
      connectionRemovedToast: 'Связь удалена',
      cardsConnectedToast: 'Карточки соединены',
      setTone: (tone) => `Цвет: ${tone}`,
      emptyTitle: 'Ваша доска пока пуста',
      emptySubtitle: 'Добавьте первую карточку, чек-лист, стикер или группу для визуальной организации идей.',
      addFirstCard: '+ Добавить первую карточку',
      frame: 'Группа',
      newFrameTitle: 'Новая группа',
      framePlaceholder: 'Перетащите карточки сюда',
      duplicate: 'Дублировать',
      openAsNote: 'Открыть как заметку',
      openedNoteToast: (title) => `Открыта заметка «${title}»`,
      createdNoteFromCardToast: (title) => `Создана заметка «${title}»`,
      cardDuplicatedToast: 'Карточка продублирована',
      clickToEditHint: 'Нажмите для редактирования...',
      editEdgeLabel: 'Подпись связи (двойной клик)',
      edgeLabelPlaceholder: 'например: зависит от',
      deleteEdge: 'Удалить связь',
      undo: 'Отменить (Ctrl+Z)',
      redo: 'Повторить (Ctrl+Y)',
      snapToGrid: 'Привязка к сетке (24px)',
      colors: {
        default: 'Серый',
        green: 'Зелёный',
        blue: 'Синий',
        amber: 'Янтарный',
        red: 'Красный',
      },
    },
    tasks: {
      title: 'Планировщик задач',
      today: 'Сегодня',
      upcoming: 'Предстоящие',
      allTasks: 'Все задачи',
      hideCompleted: 'Скрыть выполненные',
      filterPriority: 'Фильтр по приоритету',
      priorityAll: 'Все приоритеты',
      addPlaceholder: 'Добавить задачу и привязать к заметке или карточке...',
      addButton: 'Добавить',
      priorityHigh: 'Высокий приоритет',
      priorityMedium: 'Средний приоритет',
      priorityLow: 'Низкий приоритет',
      priorityHighShort: 'Высокий',
      priorityMediumShort: 'Средний',
      priorityLowShort: 'Низкий',
      priorityLabel: (level) => `приоритет: ${level}`,
      linkNoteOptional: 'Связать с заметкой',
      linkCardOptional: 'Связать с карточкой',
      subToday: 'На сегодня и просроченные',
      subUpcoming: 'Запланированы на будущее',
      subAll: 'Все задачи пространства',
      doneSummary: (done, total) => `${done} из ${total} выполнено`,
      emptyState: 'В этом разделе пока нет задач. Добавьте первую выше.',
      emptyTitle: 'Задач пока нет',
      emptySubtitle: 'Добавьте свою первую задачу, чтобы спланировать день и связать её с заметками.',
      addFirstTask: '+ Добавить первую задачу',
      tomorrow: 'Завтра',
      overduePrefix: (date) => `Просрочено · ${date}`,
      editDueDate: 'Изменить дату',
      editPriority: 'Изменить приоритет',
      deleteTask: 'Удалить задачу',
      taskAddedToast: 'Задача добавлена',
    },
    palette: {
      placeholder: 'Поиск заметок, задач, карточек или команд...',
      dialogLabel: 'Быстрый поиск и палитра команд',
      groupActions: 'Действия',
      groupNotes: 'Заметки',
      groupTasks: 'Задачи',
      groupBoardCards: 'Карточки доски',
      groupThemes: 'Темы оформления',
      createNoteNamed: (q) => `Создать заметку «${q}»`,
      createNewNote: 'Создать новую заметку',
      openGraph: 'Открыть граф связей',
      openBoard: 'Открыть бесконечную доску',
      openTasks: 'Открыть планировщик задач',
      toggleFocus: 'Переключить режим фокуса',
      openSettings: 'Открыть настройки и темы',
      switchThemeTo: (name) => `Сменить тему: ${name}`,
      taskDone: 'Готово',
      noResults: 'Ничего не найдено',
    },
    settings: {
      title: 'Настройки и оформление',
      storageBrowser: 'Локальное хранилище браузера (IndexedDB)',
      storageTauri: 'Файлы .md и .json в AppData/nodebook',
      languageTitle: 'Язык интерфейса',
      languageDesc: 'Мгновенно переключает язык всего интерфейса. Ваши заметки не изменяются.',
      languageRu: 'Русский',
      languageEn: 'English',
      languageChangedToast: 'Язык изменён на русский',
      themePresetsTitle: 'Темы оформления',
      themePresetsDesc: 'Меняет палитру всего пространства: редактора, графа связей и бесконечной доски.',
      themeChangedToast: (name) => `Выбрана тема: ${name}`,
      appearanceTitle: 'Внешний вид',
      appearanceDesc: 'Настройка акцентного цвета, плотности интерфейса, размера шрифта и сетки доски.',
      accentColor: 'Акцентный цвет',
      setAccentLabel: (hex) => `Выбрать акцентный цвет ${hex}`,
      uiDensity: 'Плотность интерфейса',
      densityCompact: 'Компактный',
      densitySpacious: 'Свободный',
      editorFontSize: 'Размер шрифта редактора',
      boardBackground: 'Фон доски',
      bgDots: 'Точки',
      bgLines: 'Сетка',
      bgBlank: 'Чистый',
      graphTitle: 'Симуляция графа связей',
      graphDesc: 'Параметры физики, масштаба узлов и фильтрации элементов.',
      showLabels: 'Показывать подписи узлов',
      showTagHubs: 'Показывать хабы тегов',
      incompleteOnly: 'Только невыполненные задачи',
      graphBackground: 'Фон графа',
      graphBackgroundDesc: 'Применяется к обоим режимам графа — 2D и 3D.',
      graphBgSolid: 'Чистый',
      graphBgStarfield: 'Звёздное небо',
      graphBgCodeRain: 'Код / Матрица',
      graphBgGrid: 'Сетка',
      backupTitle: 'Резервные копии, импорт и экспорт',
      backupDesc: 'Все заметки, задачи, карточки и настройки сохраняются локально без облака.',
      backupJson: 'Бэкап пространства (.json)',
      restoreJson: 'Восстановить (.json)',
      exportZip: 'Экспорт всех заметок (.md zip)',
      archiving: 'Архивация...',
      backupDownloadedToast: 'Резервная копия JSON сохранена',
      restoreSuccessToast: 'Пространство восстановлено из бэкапа',
      restoreErrorToast: 'Некорректный файл JSON',
      zipExportedToast: (n) => `Экспортировано ${pluralRu(n, 'заметка', 'заметки', 'заметок')} в ZIP`,
      zipErrorToast: 'Не удалось создать ZIP-архив',
      resetTitle: 'Очистка данных',
      resetDesc: 'Удалит все заметки, задачи и карточки доски, вернув пространство в чистое пустое состояние.',
      resetButton: 'Очистить данные',
      confirmReset: 'Подтвердить очистку',
      resetDoneToast: 'Пространство очищено',
    },
    quickCapture: {
      buttonTitle: 'Быстрый захват (Ctrl+Shift+Space)',
      placeholderTask: 'Новая задача на сегодня... (Enter — сохранить)',
      placeholderNote: 'Быстрая заметка... (Enter — сохранить)',
      modeTask: 'Задача',
      modeNote: 'Заметка',
      submitHint: 'Enter — сохранить · Tab — режим',
      submit: 'Добавить',
      dialogLabel: 'Быстрый захват задачи или заметки',
      capturedTaskToast: 'Задача добавлена в «Сегодня»',
      capturedNoteToast: 'Быстрая заметка сохранена',
    },
    daily: {
      buttonLabel: 'Ежедневная заметка',
      calendarTitle: 'Календарь',
      prevMonth: 'Предыдущий месяц',
      nextMonth: 'Следующий месяц',
      todayLabel: 'Сегодня',
      weekdays: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
      dayHasActivity: (date) => `${date} — есть заметки или задачи`,
      openDayNote: (date) => `Открыть заметку за ${date}`,
      template: (date) =>
        `# ${date}\n#daily\n\n## Задачи на день\n- [ ] \n\n## Мысли и заметки\n`,
    },
    images: {
      pastedNoteToast: 'Изображение вставлено в заметку',
      pastedBoardToast: 'Изображение добавлено на доску',
      imageCardTitle: 'Изображение',
      pasteErrorToast: 'Не удалось сохранить изображение',
      fallbackLabel: 'Изображение недоступно',
    },
    localGraph: {
      buttonLabel: 'Связи',
      buttonTitle: 'Открыть локальный граф (1–2 шага)',
      panelTitle: 'Локальный граф',
      closePanel: 'Закрыть локальный граф',
      emptyHint: 'У этой заметки пока нет связей. Добавьте [[ссылку]], #тег или привяжите задачу.',
      hopsCaption: 'Соседи 1–2 уровня',
    },
    tagColors: {
      sectionTitle: 'Группы цветов тегов',
      sectionDesc: 'Назначьте цвета конкретным #тегам — они автоматически применяются на главном и локальном графах.',
      tagPlaceholder: '#проект',
      addButton: 'Добавить',
      removeLabel: (tag) => `Удалить цвет для #${tag}`,
      emptyHint: 'Пока нет цветовых правил. Например: #проект, #идеи или #личное.',
      duplicateToast: 'Цвет для этого тега обновлён',
    },
    pomodoro: {
      focusLabel: 'Фокус',
      breakLabel: 'Перерыв',
      presetFocus: '25 мин',
      presetBreak: '5 мин',
      start: 'Старт',
      pause: 'Пауза',
      reset: 'Сброс',
      linkTask: 'Связать с задачей',
      noTask: 'Без привязки',
      activeTaskLabel: 'Активная задача',
      focusDoneToast: 'Сессия фокуса завершена — время перерыва',
      breakDoneToast: 'Перерыв окончен — можно вернуться к работе',
      pickTaskTitle: 'Привязать задачу к таймеру',
    },
    codeBlock: {
      copy: 'Копировать',
      copied: 'Скопировано',
      plainText: 'text',
    },
    tabs: {
      closeTab: 'Закрыть вкладку',
      newTab: 'Новая вкладка с заметкой',
    },
    splitView: {
      toggleOpen: 'Разделить экран (Split View)',
      toggleClose: 'Закрыть вторую панель',
      paneNote: 'Заметка',
      paneGraph: 'Граф',
      paneTasks: 'Задачи',
      selectNote: 'Выберите заметку...',
      noNoteSelected: 'Создайте или выберите заметку для правой панели.',
      closePane: 'Скрыть панель',
    },
    trash: {
      title: 'Корзина',
      subtitle: 'Удалённые заметки и задачи хранятся здесь до окончательной очистки.',
      emptyTrash: 'Очистить корзину',
      confirmEmpty: 'Удалить всё навсегда',
      restore: 'Восстановить',
      deleteForever: 'Удалить навсегда',
      kindNote: 'Заметка',
      kindTask: 'Задача',
      deletedAtLabel: (date) => `Удалено: ${date}`,
      emptyTitle: 'Корзина пуста',
      emptySubtitle: 'Здесь появятся заметки и задачи, которые вы удалите.',
      movedToTrashToast: 'Перемещено в корзину',
      restoredToast: 'Элемент восстановлен',
      deletedForeverToast: 'Удалено навсегда',
      emptiedToast: 'Корзина очищена',
      openTrashHint: 'Открыть корзину',
    },
    backups: {
      sectionTitle: 'Автоматические локальные бэкапы',
      sectionDesc: 'Хранятся последние 5 снимков пространства (в браузере или в папке backups/ на ПК). Восстановление в один клик.',
      createSnapshot: 'Создать снимок',
      restore: 'Восстановить',
      emptyHint: 'Автоматические снимки появятся здесь после создания заметок или задач.',
      snapshotSummary: (notes, tasks) =>
        `${pluralRu(notes, 'заметка', 'заметки', 'заметок')} · ${pluralRu(tasks, 'задача', 'задачи', 'задач')}`,
      snapshotCreatedToast: 'Локальный снимок сохранён',
      snapshotRestoredToast: 'Состояние восстановлено из снимка',
    },
    dataStorage: {
      sectionTitle: 'Папка с данными и объём хранилища',
      sectionDesc: 'Просматривайте расположение локальной базы, открывайте её в проводнике и контролируйте размер данных.',
      pathLabel: 'Текущее хранилище',
      browserPathLabel: 'Браузер (IndexedDB)',
      modeBrowserBadge: 'Веб-превью',
      modeDesktopBadge: 'Tauri Desktop',
      openFolder: 'Открыть папку с данными',
      changeFolder: 'Сменить папку',
      browserModalTitle: 'Данные хранятся в браузере (IndexedDB)',
      browserModalDesc: 'В режиме веб-превью у приложения нет прямой папки на диске — все заметки, задачи и вложения безопасно лежат внутри локального IndexedDB. Чтобы забрать копию на диск или переслать её, скачайте бэкап ниже. В скомпилированном .exe эта кнопка откроет папку AppData/nodebook прямо в проводнике Windows.',
      browserModalJsonBtn: 'Скачать JSON-бэкап',
      browserModalZipBtn: 'Скачать ZIP (.md)',
      browserModalClose: 'Понятно',
      changeFolderDesktopOnlyToast: 'Выбор своей папки на диске доступен в десктопной версии (.exe)',
      folderOpenedToast: 'Папка с данными открыта в проводнике',
      folderOpenErrorToast: (path) => `Не удалось открыть папку (${path}). Установите @tauri-apps/plugin-opener в сборке Tauri.`,
      folderChangedToast: (path) => `Путь хранилища обновлён: ${path}`,
      usageTitle: 'Объём данных',
      usageDesc: 'Приблизительный размер локального хранилища по категориям.',
      refresh: 'Обновить',
      refreshing: 'Считаем...',
      categoryNotesTasks: 'Заметки и задачи',
      categoryNotesTasksHint: 'Текст заметок, задачи, граф и бесконечная доска',
      categoryAssets: 'Картинки и вложения',
      categoryAssetsHint: (count) =>
        count === 0 ? 'Папка assets/ пуста' : pluralRu(count, 'файл / изображение', 'файла / изображения', 'файлов / изображений'),
      categoryBackups: 'Авто-бэкапы',
      categoryBackupsHint: (count) =>
        count === 0 ? 'Снимков пока нет' : `Сохранено: ${pluralRu(count, 'снимок', 'снимка', 'снимков')}`,
      categoryTotal: 'Всего',
      measuredAtLabel: (time) => `Обновлено в ${time}`,
    },
    wiki: {
      tabSettings: 'Настройки',
      tabWiki: 'Справка / Вики',
      searchPlaceholder: 'Поиск по справке и горячим клавишам...',
      noMatches: 'По вашему запросу разделы не найдены.',
      sections: [
        {
          id: 'notes',
          title: 'Основы и Заметки',
          summary: 'Markdown-редактор, теги, вики-ссылки, код и ежедневные заметки.',
          items: [
            {
              heading: 'Вложенные #теги',
              body: 'Используйте теги вида #работа/задачи или #идеи прямо в тексте — дерево тегов автоматически строится в левой панели.',
            },
            {
              heading: 'Двусторонние [[вики-ссылки]]',
              body: 'Введите [[ чтобы выбрать существующую заметку или создать новую. Ссылки автоматически образуют связи на графе и блок обратных ссылок.',
            },
            {
              heading: 'Вставка изображений (Ctrl+V)',
              body: 'Вставьте скриншот из буфера обмена прямо в редактор — в браузере он сохранится локально в IndexedDB, а в Tauri — в папку assets/.',
            },
            {
              heading: 'Подсветка кода и кнопка «Копировать»',
              body: 'Оформите код тройными обратными кавычками с языком (js, ts, python, json, yaml, bash, html, css) — в режиме чтения и сплита появится подсветка и копирование в один клик.',
            },
            {
              heading: 'Панель форматирования Markdown и автозаголовок',
              body: 'В режиме правки и сплита доступна тонкая панель инструментов: жирный, курсив, заголовки H1/H2, список, чекбокс задач, блок кода, вики-ссылка и вставка изображения. Если заголовок ещё «Без названия», ввод первой строки или # Заголовка автоматически обновляет название заметки и её вкладки.',
            },
            {
              heading: 'Быстрые действия в списке заметок',
              body: 'При наведении на заметку в левой колонке появляются иконки быстрого закрепления, дублирования и отправки в корзину — без необходимости открывать каждую заметку.',
            },
            {
              heading: 'Ежедневная заметка и мини-календарь',
              body: 'Нажмите «Ежедневная заметка» в боковой панели или любую дату в календаре, чтобы открыть заметку YYYY-MM-DD с тегом #daily. Новая ежедневная заметка создаётся по шаблону с разделами «Задачи на день» и «Мысли и заметки».',
            },
          ],
        },
        {
          id: 'graph-board',
          title: 'Граф и Бесконечная доска',
          summary: 'Главный и локальный графы, цвета тегов и визуальная доска карточек.',
          items: [
            {
              heading: 'Главный и локальный граф (2D и 3D)',
              body: 'Переключатель «2D | 3D» в левом верхнем углу переводит граф в лёгкий 3D-режим с перспективой: вращайте сцену мышью, приближайте колёсиком и кликайте по узлам, чтобы открыть заметку. В «Настройках → Граф связей» можно выбрать фон графа: Чистый, Звёздное небо, Код / Матрица или Сетка. Внутри редактора доступен локальный граф (соседи 1–2 уровня).',
            },
            {
              heading: 'Группы цветов тегов',
              body: 'В Настройках можно назначить свой цвет конкретному #тегу — он автоматически применится к узлам на обоих графах.',
            },
            {
              heading: 'Редактирование карточек и чек-листов',
              body: 'Нажмите или дважды кликните по заголовку или тексту карточки, чтобы редактировать её. Перетаскивайте карточки за верхнюю панель (шапку), а для сохранения нажмите Esc или кликните в свободное место доски. Строки вида - [ ] и - пункт отображаются с интерактивными чекбоксами.',
            },
            {
              heading: 'Группы (фреймы)',
              body: 'Нажмите «Группа» в нижней панели, чтобы создать контейнер. Перетащите карточку внутрь фрейма до появления подсветки — она прикрепится (и фрейм автоматически расширится при необходимости). Перетаскивайте фрейм за шапку, чтобы двигать всю группу вместе, или вытащите карточку наружу, чтобы открепить её.',
            },
            {
              heading: 'Стрелки и связи',
              body: 'Кликните по стрелке, чтобы выделить её и удалить кнопкой крестика или клавишами Delete / Backspace. Дважды кликните по линии, чтобы добавить или изменить подпись (например, «зависит от»).',
            },
            {
              heading: 'Панель инструментов доски',
              body: 'При выборе карточки над ней появляется быстрая панель: 5 приглушённых цветов, дублирование, «Открыть как заметку» и удаление. В нижней панели доступны Отмена / Повтор (Ctrl+Z / Ctrl+Y), привязка к сетке 24px и плавное центрирование (Вместить все карточки).',
            },
          ],
        },
        {
          id: 'tasks-focus',
          title: 'Планировщик и Фокус',
          summary: 'Задачи на сегодня, быстрый захват и таймер Помодоро.',
          items: [
            {
              heading: 'Сегодня / Предстоящие / Все задачи',
              body: 'При создании задачи доступны быстрые кнопки дат «Сегодня» и «Завтра». В шапке есть фильтр по приоритету (Все / Высокий / Средний / Низкий) и переключатель «Скрыть выполненные». Задачи можно привязать к заметке или карточке доски.',
            },
            {
              heading: 'Быстрый захват (Ctrl+Shift+Space)',
              body: 'Нажмите Ctrl+Shift+Space или кнопку «+» в верхней панели, введите текст и нажмите Enter, чтобы мгновенно сохранить задачу на сегодня или быструю заметку.',
            },
            {
              heading: 'Таймер Помодоро',
              body: 'Минималистичный таймер в верхней панели поддерживает режимы 25/5 минут, паузу, сброс и привязку к текущей задаче.',
            },
          ],
        },
        {
          id: 'tabs-split',
          title: 'Вкладки и Split View',
          summary: 'Работа с несколькими заметками и двумя панелями одновременно.',
          items: [
            {
              heading: 'Вкладки заметок',
              body: 'Открытые заметки закрепляются в аккуратной полосе вкладок сверху — переключайтесь мгновенно или закрывайте ненужные крестиком.',
            },
            {
              heading: 'Режим Split View и редактирование двух заметок',
              body: 'Нажмите иконку разделения экрана в верхней панели, чтобы открыть справа вторую заметку, граф или задачи. В правой панели заметок есть переключатель «Правка / Чтение» и панель форматирования, чтобы редактировать две заметки одновременно. При включении Split View список заметок автоматически сворачивается для большего пространства.',
            },
            {
              heading: 'Фокус-режим и сворачивание списка',
              body: 'Нажмите иконку фокуса (Ctrl+Shift+F) или кнопку сворачивания списка в шапке редактора, чтобы скрыть лишние колонки — все кнопки шапки аккуратно адаптируются к узким панелям без обрезки.',
            },
          ],
        },
        {
          id: 'storage-backups',
          title: 'Локальное хранение, Корзина и Бэкапы',
          summary: '100% локально без облака: браузер, папка данных Tauri, объём данных, корзина и 5 автоснимков.',
          items: [
            {
              heading: 'Веб-превью (IndexedDB) и десктопный .exe',
              body: 'Индикатор «Локальное хранилище браузера (IndexedDB)» означает, что приложение запущено в браузере и все данные хранятся внутри базы браузера без прямой папки на диске. В десктопном Tauri .exe-приложении заметки сохраняются как реальные .md и .json файлы в AppData/nodebook/, изображения — в assets/, а автобэкапы — в backups/.',
            },
            {
              heading: 'Открытие и смена папки для бэкапов и синхронизации',
              body: 'В разделе «Настройки → Резервные копии» есть кнопки «Открыть папку с данными» (открывает папку в проводнике Windows в .exe, а в веб-превью предлагает скачать JSON/ZIP-архив) и «Сменить папку» (в десктопной сборке позволяет выбрать свою папку, например синхронизируемую через облачный диск или общую папку для обмена с друзьями).',
            },
            {
              heading: 'Категории в блоке «Объём данных»',
              body: 'Карточка показывает общий размер и разбивку на 3 категории: «Заметки и задачи» (Markdown-текст, задачи, связи графа, карточки доски и настройки), «Картинки и вложения» (файлы из assets/ и вставленные изображения без двойного подсчёта) и «Авто-бэкапы» (все сохранённые снимки состояния). Кнопка «Обновить» пересчитывает размер по требованию.',
            },
            {
              heading: 'Корзина',
              body: 'Удалённые заметки и задачи сначала попадают в «Корзину». Оттуда их можно восстановить или удалить навсегда.',
            },
            {
              heading: '5 автоматических снимков и ручной экспорт',
              body: 'Приложение автоматически хранит последние 5 локальных снимков пространства. В Настройках также доступны ручной JSON-бэкап, восстановление и экспорт всех заметок в ZIP (.md).',
            },
          ],
        },
        {
          id: 'shortcuts',
          title: 'Горячие клавиши',
          summary: 'Быстрые сочетания для работы без мыши.',
          items: [],
          shortcuts: [
            { keys: 'Ctrl + K', desc: 'Быстрый поиск и палитра команд' },
            { keys: 'Ctrl + Shift + Space', desc: 'Открыть быстрый захват задачи или заметки' },
            { keys: 'Ctrl + Shift + F', desc: 'Режим фокуса в редакторе заметок' },
            { keys: 'Ctrl + V', desc: 'Вставить изображение из буфера в заметку или на доску' },
            { keys: 'Ctrl + Z / Ctrl + Y', desc: 'Отменить или повторить действие на бесконечной доске' },
            { keys: 'Delete / Backspace', desc: 'Удалить выбранную стрелку или карточку на доске' },
            { keys: '[[', desc: 'Автодополнение вики-ссылок внутри редактора' },
            { keys: 'Tab', desc: 'Переключить режим Задача / Заметка в быстром захвате' },
            { keys: 'Esc', desc: 'Закрыть всплывающее окно, меню или панель' },
          ],
        },
      ],
    },
    themes: {
      obsidian: {
        name: 'Obsidian Dark',
        description: 'Глубокий графитовый фон, тонкие границы и зелёные акценты.',
      },
      'bear-light': {
        name: 'Bear Light',
        description: 'Тёплая бумажная поверхность в духе классических блокнотов.',
      },
      midnight: {
        name: 'Midnight Blue',
        description: 'Холодная тёмно-синяя палитра для комфортной вечерней работы.',
      },
      cyberpunk: {
        name: 'Cyberpunk Accent',
        description: 'Контрастная угольная база с неоново-бирюзовыми акцентами.',
      },
    },
  },
  en: {
    common: {
      cancel: 'Cancel',
      delete: 'Delete',
      done: 'Done',
      clear: 'Clear',
      save: 'Save',
      confirm: 'Confirm',
      loading: 'Loading workspace...',
      untitledNote: 'Untitled Note',
      justNow: 'Just now',
      yesterday: 'Yesterday',
      minAgo: (n) => `${n}m ago`,
      hourAgo: (n) => `${n}h ago`,
      daysAgo: (n) => `${n}d ago`,
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      fitToView: 'Fit all cards in view',
      resetView: 'Reset graph layout & view',
    },
    sidebar: {
      notes: 'Notes',
      graphBoard: 'Graph & Board',
      taskPlanner: 'Task Planner',
      settings: 'Settings',
      trash: 'Trash',
      searchPlaceholder: 'Search...',
      library: 'Library',
      allNotes: 'All Notes',
      pinned: 'Pinned',
      tags: 'Tags',
      addTagsHint: 'No tags yet',
      addTagsSubHint: 'Tags will appear here',
      newNote: 'New Note',
      expandSidebar: 'Expand sidebar',
      collapseSidebar: 'Collapse sidebar',
      expandTag: (name) => `Expand ${name}`,
      collapseTag: (name) => `Collapse ${name}`,
    },
    notes: {
      allNotesTitle: 'All Notes',
      pinnedTitle: 'Pinned Notes',
      noteCount: (n) => `${n} ${n === 1 ? 'note' : 'notes'}`,
      filterPlaceholder: 'Filter notes...',
      noNotesMatch: 'No notes match your current filter.',
      noNotesYet: 'No notes yet.',
      clearFilter: 'Clear filter',
      emptyNote: 'Empty note',
      emptyStatePrompt: 'Create your first note to start writing.',
      createNote: 'Create Note',
      createFirstNote: '+ Create first note',
      linksCount: (n) => `${n} ${n === 1 ? 'link' : 'links'}`,
      doneRatio: (done, total) => `${done}/${total} done`,
      bold: 'Bold',
      italic: 'Italic',
      heading: 'Heading',
      checkbox: 'Checkbox',
      bulletList: 'Bullet list',
      quote: 'Quote',
      inlineCode: 'Inline code',
      insertWikiLink: 'Insert wiki-link',
      modeEdit: 'Edit',
      modeSplit: 'Split',
      modeRead: 'Read',
      pinNote: 'Pin note',
      unpinNote: 'Unpin note',
      toggleHubOn: 'Remove hub status on graph',
      toggleHubOff: 'Mark as major hub on graph',
      graphButton: 'Graph',
      graphButtonTitle: 'Inspect in Network Graph',
      exportMd: 'Export as .md',
      focusEnter: 'Focus Mode (Ctrl+Shift+F)',
      focusExit: 'Exit Focus Mode (Ctrl+Shift+F)',
      deleteNote: 'Delete note',
      noteTitlePlaceholder: 'Note title',
      updatedLabel: (rel) => `Updated ${rel}`,
      wordsCount: (n) => `${n} ${n === 1 ? 'word' : 'words'}`,
      graphHubBadge: 'Graph hub',
      editorPlaceholder: 'Write in Markdown... Use #tags/nested and [[Note Title]] to connect ideas.',
      linkToNote: 'Link to note',
      linkedTasks: (n) => `Linked tasks (${n})`,
      backlinks: (n) => `Backlinks (${n})`,
      emptyPreviewHint: 'Empty note. Switch to Edit to start writing.',
      openNoteTooltip: (title) => `Open "${title}"`,
      createNoteTooltip: (title) => `Create note "${title}"`,
      noteCreatedToast: (title) => `Created note "${title}"`,
      noteExportedToast: (title) => `Exported "${title}.md"`,
      noteDeletedToast: 'Note deleted',
      wikiFallback: 'Note Title',
      boldFallback: 'bold',
      italicFallback: 'italic',
      codeFallback: 'code',
      heading1: 'Heading H1',
      heading2: 'Heading H2',
      codeBlock: 'Code block',
      insertImage: 'Insert image',
      collapseList: 'Collapse notes list',
      expandList: 'Show notes list',
      duplicateNote: 'Duplicate note',
      noteDuplicatedToast: 'Note duplicated',
      moveToTrash: 'Move to Trash',
      focusModeShort: 'Focus',
      codeBlockFallback: 'code here',
    },
    graphBoard: {
      networkGraph: 'Network Graph',
      infiniteBoard: 'Infinite Grid Board',
      graphStats: (notes, tasks) =>
        `${notes} ${notes === 1 ? 'note' : 'notes'} · ${tasks} ${tasks === 1 ? 'task' : 'tasks'}`,
      boardStats: (cards, edges) =>
        `${cards} ${cards === 1 ? 'card' : 'cards'} · ${edges} ${edges === 1 ? 'connection' : 'connections'}`,
      tabGraph: 'Network Graph',
      tabBoard: 'Infinite Board',
    },
    graph: {
      legendHub: 'Hub / Tag',
      legendNote: 'Note',
      legendTask: 'Task / Selected',
      controls: 'Controls',
      gravity: 'Gravity / Attraction',
      linkDistance: 'Link Distance',
      nodeSize: 'Node Size',
      showLabels: 'Show Labels',
      showTagHubs: 'Show Tag Hubs',
      incompleteTasksOnly: 'Incomplete Tasks Only',
      drawerHubNote: 'Hub Note',
      drawerNote: 'Note',
      drawerTask: 'Task',
      drawerTagHub: 'Tag Hub',
      closeDrawer: 'Close drawer',
      majorHubNode: 'Major hub node',
      openEditor: 'Open Editor',
      dueDate: 'Due date',
      priority: 'Priority',
      priorityLow: 'Low',
      priorityMedium: 'Medium',
      priorityHigh: 'High',
      openLinkedNote: 'Open linked note',
      connectedNotesCount: (n) => `${n} connected ${n === 1 ? 'note' : 'notes'}`,
      untitled: 'Untitled',
      emptyTitle: 'Your knowledge graph is empty',
      emptySubtitle: 'Create your first note or task to start connecting ideas.',
      createFirstNote: '+ Create first note',
      controlsHint: 'Scroll — zoom · Drag — pan · Click node — open note',
      controlsHint3D: '3D: drag — orbit · Scroll — zoom · Click node — open note',
      modeToggleLabel: 'Graph view mode 2D / 3D',
      mode2d: '2D',
      mode3d: '3D',
    },
    board: {
      move: 'Move',
      connect: 'Connect',
      note: 'Note',
      checklist: 'Checklist',
      sticky: 'Sticky',
      connectHintSource: 'Click a source card to start connecting',
      connectHintTarget: 'Click a target card to create a connection',
      newNoteCard: 'New Note Card',
      newChecklistCard: 'Checklist Block',
      newStickyCard: 'Quick Sticky',
      defaultCardBody: 'Click to edit...',
      firstActionItem: 'First action item',
      addItemPlaceholder: '+ Add item...',
      noLinkedNote: 'No linked note',
      openLinkedNote: 'Open linked note',
      deleteCard: 'Delete card',
      resizeHint: 'Drag to resize',
      removeConnectionTitle: 'Click to select · Double-click to label',
      connectionRemovedToast: 'Connection removed',
      cardsConnectedToast: 'Cards connected',
      setTone: (tone) => `Set ${tone} color`,
      emptyTitle: 'Your board is empty',
      emptySubtitle: 'Add your first note card, checklist, sticky note, or frame to organize ideas visually.',
      addFirstCard: '+ Add first card',
      frame: 'Frame',
      newFrameTitle: 'New Frame',
      framePlaceholder: 'Drag cards into this group',
      duplicate: 'Duplicate',
      openAsNote: 'Open as Note',
      openedNoteToast: (title) => `Opened note "${title}"`,
      createdNoteFromCardToast: (title) => `Created note "${title}"`,
      cardDuplicatedToast: 'Card duplicated',
      clickToEditHint: 'Click to edit...',
      editEdgeLabel: 'Edit label (double-click)',
      edgeLabelPlaceholder: 'e.g. depends on',
      deleteEdge: 'Delete connection',
      undo: 'Undo (Ctrl+Z)',
      redo: 'Redo (Ctrl+Y)',
      snapToGrid: 'Snap to grid (24px)',
      colors: {
        default: 'Gray',
        green: 'Green',
        blue: 'Blue',
        amber: 'Amber',
        red: 'Red',
      },
    },
    tasks: {
      title: 'Task Planner',
      today: 'Today',
      upcoming: 'Upcoming',
      allTasks: 'All Tasks',
      hideCompleted: 'Hide completed',
      filterPriority: 'Filter by priority',
      priorityAll: 'All priorities',
      addPlaceholder: 'Add a task and link it to any note or board card...',
      addButton: 'Add Task',
      priorityHigh: 'High priority',
      priorityMedium: 'Medium priority',
      priorityLow: 'Low priority',
      priorityHighShort: 'High',
      priorityMediumShort: 'Medium',
      priorityLowShort: 'Low',
      priorityLabel: (level) => `${level} priority`,
      linkNoteOptional: 'Link note (optional)',
      linkCardOptional: 'Link board card (optional)',
      subToday: 'Due today or earlier',
      subUpcoming: 'Scheduled ahead',
      subAll: 'All workspace tasks',
      doneSummary: (done, total) => `${done} of ${total} done`,
      emptyState: 'No tasks in this view. Add one above to stay on track.',
      emptyTitle: 'No tasks yet',
      emptySubtitle: 'Add your first task to plan your day and link it to any note or board card.',
      addFirstTask: '+ Add first task',
      tomorrow: 'Tomorrow',
      overduePrefix: (date) => `Overdue · ${date}`,
      editDueDate: 'Edit due date',
      editPriority: 'Edit priority',
      deleteTask: 'Delete task',
      taskAddedToast: 'Task added',
    },
    palette: {
      placeholder: 'Search notes, tasks, board cards, or run a command...',
      dialogLabel: 'Quick search and command palette',
      groupActions: 'Actions',
      groupNotes: 'Notes',
      groupTasks: 'Tasks',
      groupBoardCards: 'Board Cards',
      groupThemes: 'Themes',
      createNoteNamed: (q) => `Create note "${q}"`,
      createNewNote: 'Create new note',
      openGraph: 'Open Network Graph',
      openBoard: 'Open Infinite Grid Board',
      openTasks: 'Open Task Planner',
      toggleFocus: 'Toggle Editor Focus Mode',
      openSettings: 'Open Settings & Themes',
      switchThemeTo: (name) => `Switch theme to ${name}`,
      taskDone: 'Done',
      noResults: 'No matching items',
    },
    settings: {
      title: 'Settings & Appearance',
      storageBrowser: 'Saved locally in browser (IndexedDB)',
      storageTauri: 'Saved as .md & .json in AppData/nodebook',
      languageTitle: 'Interface Language',
      languageDesc: 'Instantly switches the interface language. Your notes stay unchanged.',
      languageRu: 'Русский',
      languageEn: 'English',
      languageChangedToast: 'Language switched to English',
      themePresetsTitle: 'Theme Presets',
      themePresetsDesc: 'Switch the entire workspace including editor prose, network graph, and grid board.',
      themeChangedToast: (name) => `Theme set to ${name}`,
      appearanceTitle: 'Workspace Appearance',
      appearanceDesc: 'Fine-tune accent color, spacing density, typography size, and board pattern.',
      accentColor: 'Accent Color',
      setAccentLabel: (hex) => `Set accent color ${hex}`,
      uiDensity: 'UI Density',
      densityCompact: 'Compact',
      densitySpacious: 'Spacious',
      editorFontSize: 'Editor Font Size',
      boardBackground: 'Board Background',
      bgDots: 'Dots',
      bgLines: 'Lines',
      bgBlank: 'Blank',
      graphTitle: 'Network Graph Simulation',
      graphDesc: 'Adjust physics spacing, visual scale, and node visibility.',
      showLabels: 'Show node labels',
      showTagHubs: 'Show tag hubs',
      incompleteOnly: 'Show incomplete tasks only',
      graphBackground: 'Graph Background',
      graphBackgroundDesc: 'Applies to both 2D and 3D Graph modes.',
      graphBgSolid: 'Solid',
      graphBgStarfield: 'Starfield',
      graphBgCodeRain: 'Code Rain',
      graphBgGrid: 'Cyber Grid',
      backupTitle: 'Backup, Import & Export',
      backupDesc: 'All notes, tasks, board cards, and settings are stored locally with zero cloud dependency.',
      backupJson: 'Backup Workspace (.json)',
      restoreJson: 'Restore Backup (.json)',
      exportZip: 'Export All Notes (.md zip)',
      archiving: 'Archiving...',
      backupDownloadedToast: 'Workspace JSON backup downloaded',
      restoreSuccessToast: 'Workspace restored from backup',
      restoreErrorToast: 'Invalid JSON backup file',
      zipExportedToast: (n) => `Exported ${n} notes as .md archive`,
      zipErrorToast: 'Failed to build Markdown archive',
      resetTitle: 'Clear workspace data',
      resetDesc: 'Removes all notes, tasks, and board cards and returns the workspace to a clean empty state.',
      resetButton: 'Clear Data',
      confirmReset: 'Confirm Clear',
      resetDoneToast: 'Workspace cleared',
    },
    quickCapture: {
      buttonTitle: 'Quick Capture (Ctrl+Shift+Space)',
      placeholderTask: 'New task for today... (Enter to save)',
      placeholderNote: 'Quick note... (Enter to save)',
      modeTask: 'Task',
      modeNote: 'Note',
      submitHint: 'Enter to save · Tab to switch',
      submit: 'Add',
      dialogLabel: 'Quick capture task or note',
      capturedTaskToast: 'Task added to Today',
      capturedNoteToast: 'Quick note saved',
    },
    daily: {
      buttonLabel: 'Daily Note',
      calendarTitle: 'Calendar',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      todayLabel: 'Today',
      weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
      dayHasActivity: (date) => `${date} — has notes or tasks`,
      openDayNote: (date) => `Open note for ${date}`,
      template: (date) =>
        `# ${date}\n#daily\n\n## Tasks for Today\n- [ ] \n\n## Thoughts & Notes\n`,
    },
    images: {
      pastedNoteToast: 'Image pasted into note',
      pastedBoardToast: 'Image added to board',
      imageCardTitle: 'Image',
      pasteErrorToast: 'Failed to save image',
      fallbackLabel: 'Image unavailable',
    },
    localGraph: {
      buttonLabel: 'Local',
      buttonTitle: 'Toggle local graph (1–2 hops)',
      panelTitle: 'Local Graph',
      closePanel: 'Close local graph',
      emptyHint: 'No connections yet. Add a [[wiki-link]], #tag, or link a task to build this view.',
      hopsCaption: '1–2 hop neighbors',
    },
    tagColors: {
      sectionTitle: 'Tag Color Groups',
      sectionDesc: 'Assign custom colors to #tags to color matching nodes on both the main and local graphs.',
      tagPlaceholder: '#project',
      addButton: 'Add',
      removeLabel: (tag) => `Remove color for #${tag}`,
      emptyHint: 'No color rules yet. Try adding #project, #ideas, or #personal.',
      duplicateToast: 'Updated color for tag',
    },
    pomodoro: {
      focusLabel: 'Focus',
      breakLabel: 'Break',
      presetFocus: '25m',
      presetBreak: '5m',
      start: 'Start',
      pause: 'Pause',
      reset: 'Reset',
      linkTask: 'Link task',
      noTask: 'None',
      activeTaskLabel: 'Active task',
      focusDoneToast: 'Focus session complete — time for a short break',
      breakDoneToast: 'Break complete — ready for another session',
      pickTaskTitle: 'Link a task to this focus session',
    },
    codeBlock: {
      copy: 'Copy',
      copied: 'Copied',
      plainText: 'text',
    },
    tabs: {
      closeTab: 'Close tab',
      newTab: 'Open new note tab',
    },
    splitView: {
      toggleOpen: 'Toggle Split View',
      toggleClose: 'Close second pane',
      paneNote: 'Note',
      paneGraph: 'Graph',
      paneTasks: 'Tasks',
      selectNote: 'Select a note...',
      noNoteSelected: 'Create or pick a note for the right pane.',
      closePane: 'Close pane',
    },
    trash: {
      title: 'Trash',
      subtitle: 'Deleted notes and tasks remain here until permanently removed.',
      emptyTrash: 'Empty Trash',
      confirmEmpty: 'Delete all permanently',
      restore: 'Restore',
      deleteForever: 'Delete permanently',
      kindNote: 'Note',
      kindTask: 'Task',
      deletedAtLabel: (date) => `Deleted: ${date}`,
      emptyTitle: 'Trash is empty',
      emptySubtitle: 'Notes and tasks you delete will appear here so you can restore them.',
      movedToTrashToast: 'Moved to Trash',
      restoredToast: 'Item restored',
      deletedForeverToast: 'Deleted permanently',
      emptiedToast: 'Trash emptied',
      openTrashHint: 'Open Trash',
    },
    backups: {
      sectionTitle: 'Automatic Local Backups',
      sectionDesc: 'Keeps the last 5 workspace snapshots locally (IndexedDB/localStorage or Tauri backups/). Restore any snapshot in one click.',
      createSnapshot: 'Create Snapshot',
      restore: 'Restore',
      emptyHint: 'Automatic snapshots will appear here once you add notes or tasks.',
      snapshotSummary: (notes, tasks) =>
        `${notes} ${notes === 1 ? 'note' : 'notes'} · ${tasks} ${tasks === 1 ? 'task' : 'tasks'}`,
      snapshotCreatedToast: 'Local snapshot saved',
      snapshotRestoredToast: 'Workspace restored from snapshot',
    },
    dataStorage: {
      sectionTitle: 'Data Folder & Storage Usage',
      sectionDesc: 'Inspect your local database location, open it on disk, and monitor data size by category.',
      pathLabel: 'Current storage',
      browserPathLabel: 'Browser (IndexedDB)',
      modeBrowserBadge: 'Web Preview',
      modeDesktopBadge: 'Tauri Desktop',
      openFolder: 'Open Data Folder',
      changeFolder: 'Change Folder',
      browserModalTitle: 'Data is stored in your browser (IndexedDB)',
      browserModalDesc: 'Web previews do not expose a direct folder on disk — all notes, tasks, and attachments live inside your browser’s local IndexedDB. You can download a full backup archive below. In the compiled desktop .exe build, this button opens AppData/nodebook directly in Windows Explorer.',
      browserModalJsonBtn: 'Download JSON Backup',
      browserModalZipBtn: 'Download ZIP (.md)',
      browserModalClose: 'Got it',
      changeFolderDesktopOnlyToast: 'Picking a custom disk folder is available in the desktop (.exe) build',
      folderOpenedToast: 'Opened data folder in file explorer',
      folderOpenErrorToast: (path) => `Could not open folder (${path}). Install @tauri-apps/plugin-opener in your Tauri build.`,
      folderChangedToast: (path) => `Storage path updated: ${path}`,
      usageTitle: 'Storage Usage',
      usageDesc: 'Approximate local storage footprint broken down by category.',
      refresh: 'Refresh',
      refreshing: 'Calculating...',
      categoryNotesTasks: 'Notes & Tasks',
      categoryNotesTasksHint: 'Note text, tasks, graph links, and board state',
      categoryAssets: 'Images & Attachments',
      categoryAssetsHint: (count) =>
        count === 0 ? 'No assets stored yet' : `${count} ${count === 1 ? 'file / image' : 'files / images'}`,
      categoryBackups: 'Auto-backups',
      categoryBackupsHint: (count) =>
        count === 0 ? 'No snapshots yet' : `${count} ${count === 1 ? 'snapshot' : 'snapshots'} saved`,
      categoryTotal: 'Total',
      measuredAtLabel: (time) => `Updated at ${time}`,
    },
    wiki: {
      tabSettings: 'Settings',
      tabWiki: 'Help / Wiki',
      searchPlaceholder: 'Search help topics and shortcuts...',
      noMatches: 'No matching help sections found.',
      sections: [
        {
          id: 'notes',
          title: 'Basics & Notes',
          summary: 'Markdown editing, nested tags, wiki-links, code blocks, and daily notes.',
          items: [
            {
              heading: 'Nested #tags',
              body: 'Write tags like #work/tasks or #ideas anywhere in a note to automatically populate the collapsible tag tree in the sidebar.',
            },
            {
              heading: 'Bidirectional [[wiki-links]]',
              body: 'Type [[ to link an existing note or create a new one. Links automatically build graph edges and backlinks.',
            },
            {
              heading: 'Clipboard image paste (Ctrl+V)',
              body: 'Paste screenshots directly into the Markdown editor. In the browser preview images persist in IndexedDB; in Tauri they save to assets/.',
            },
            {
              heading: 'Syntax-highlighted code blocks',
              body: 'Wrap code in triple backticks with a language (js, ts, python, json, yaml, bash, html, css) for highlighted rendering and one-click copying.',
            },
            {
              heading: 'Markdown toolbar & auto-titles',
              body: 'In Edit and Split modes, use the slim formatting bar to insert bold, italic, H1/H2 headings, bullet lists, task checkboxes, code blocks, wiki-links, and images. While a note is still "Untitled", typing a # Heading or first line automatically updates the note title and tab label.',
            },
            {
              heading: 'Quick actions in the Notes list',
              body: 'Hover any note card in the left list to reveal quick-action icons to pin/unpin, duplicate, or move it straight to Trash without opening it first.',
            },
            {
              heading: 'Daily Notes & Mini Calendar',
              body: 'Click Daily Note in the sidebar or pick any date in the mini-calendar to open a YYYY-MM-DD note tagged #daily. New daily notes start with a clean template containing Tasks and Thoughts sections.',
            },
          ],
        },
        {
          id: 'graph-board',
          title: 'Graph & Infinite Board',
          summary: 'Main vs Local Graph, tag color groups, and dot-grid board.',
          items: [
            {
              heading: 'Main & Local Graph (2D & 3D)',
              body: 'Use the "2D | 3D" toggle in the top-left bar to switch to the lightweight 3D perspective view: drag to orbit, scroll to zoom, and click nodes to open notes. Pick a Graph Background (Solid, Starfield, Code Rain, or Cyber Grid) under Settings → Network Graph. Toggle Local Graph inside the editor for 1–2 hop neighbors.',
            },
            {
              heading: 'Tag Color Groups',
              body: 'Assign custom colors to specific #tags in Settings to automatically tint nodes on both the main and local graphs.',
            },
            {
              heading: 'Editing cards & checklists',
              body: 'Click or double-click inside the card body or title to edit; drag using the card header bar. Press Esc or click outside to save and exit. Lines starting with - [ ] or - item render as clickable checkboxes and clean bullets.',
            },
            {
              heading: 'Frames / Groups',
              body: 'Click Frame in the bottom toolbar to add a container. Drag a card over a frame until it highlights to attach it (the frame auto-expands if needed). Drag the frame header to move the entire group together, or drag a card outside the frame to detach it.',
            },
            {
              heading: 'Arrows & Connections',
              body: 'Click an arrow to select it and delete it via the floating button or Delete / Backspace. Double-click any arrow to add or edit an inline label (e.g., "depends on").',
            },
            {
              heading: 'Board Toolbar',
              body: 'Selecting a card opens a quick toolbar above it with 5 muted colors, duplicate, Open as Note, and delete. The bottom toolbar includes Undo / Redo (Ctrl+Z / Ctrl+Y), Snap-to-Grid (24px), and smooth Fit to View centering.',
            },
          ],
        },
        {
          id: 'tasks-focus',
          title: 'Planner & Focus',
          summary: 'Task views, Quick Capture, and built-in Pomodoro timer.',
          items: [
            {
              heading: 'Today / Upcoming / All Tasks',
              body: 'Use quick Today and Tomorrow buttons when setting a due date, filter tasks by priority (All / High / Medium / Low) or Hide Completed in the header, and link tasks to notes or board cards.',
            },
            {
              heading: 'Quick Capture (Ctrl+Shift+Space)',
              body: 'Press Ctrl+Shift+Space or click + in the top bar, type your item, and hit Enter to save immediately as a task or quick note.',
            },
            {
              heading: 'Pomodoro Focus Timer',
              body: 'Use the compact header timer pill for 25/5 minute focus and break sessions with optional active task linking.',
            },
          ],
        },
        {
          id: 'tabs-split',
          title: 'Tabs & Split View',
          summary: 'Multi-note tabs and dual-pane workspace.',
          items: [
            {
              heading: 'Multi-note tabs',
              body: 'Open notes appear in the slim tab strip across the top so you can switch between active documents instantly or close tabs with one click.',
            },
            {
              heading: 'Split View & side-by-side editing',
              body: 'Click Split View in the top bar to open a second Note, Graph, or Task Planner alongside your main view. The right Note pane includes an Edit / Read toggle and formatting toolbar so you can edit two notes side by side. The Notes list auto-collapses when Split View opens for extra room.',
            },
            {
              heading: 'Focus Mode & adaptive toolbar',
              body: 'Toggle Focus Mode (Ctrl+Shift+F) or collapse the Notes list column anytime to maximize writing space. Editor header buttons wrap and condense into tooltips on narrow panes so nothing gets clipped.',
            },
          ],
        },
        {
          id: 'storage-backups',
          title: 'Local Storage, Trash & Backups',
          summary: '100% local-first persistence, data folder, storage breakdown, Trash bin, and 5 auto-snapshots.',
          items: [
            {
              heading: 'Browser Preview (IndexedDB) vs Desktop .exe Folder',
              body: 'The "Saved locally in browser (IndexedDB)" indicator means the app is running in web preview mode with no direct disk folder. Compiled Tauri desktop (.exe) builds store real .md and .json files in AppData/nodebook/, images in assets/, and backups in backups/.',
            },
            {
              heading: 'Opening & changing your data folder',
              body: 'Under Settings → Backup, click "Open Data Folder" to reveal the folder in Windows Explorer (in browser preview it opens a quick notice with JSON/ZIP export buttons). "Change Folder" lets desktop users pick a custom directory for backups or syncing with friends.',
            },
            {
              heading: 'Storage Usage breakdown categories',
              body: 'The Storage Usage card shows total size plus three categories: Notes & Tasks (Markdown text, tasks, graph links, board cards, and settings), Images & Attachments (assets/ files and embedded images without double-counting), and Auto-backups (all saved snapshots). Click Refresh to recalculate anytime.',
            },
            {
              heading: 'Trash Bin',
              body: 'Deleted notes and tasks move to Trash first so you can restore them anytime or delete them permanently.',
            },
            {
              heading: '5 auto-snapshots & manual export',
              body: 'The app silently keeps the last 5 local snapshots. Settings also provides manual JSON backup/restore and Markdown ZIP export.',
            },
          ],
        },
        {
          id: 'shortcuts',
          title: 'Keyboard Shortcuts',
          summary: 'Navigate and capture quickly without leaving the keyboard.',
          items: [],
          shortcuts: [
            { keys: 'Ctrl + K', desc: 'Open quick search and command palette' },
            { keys: 'Ctrl + Shift + Space', desc: 'Open Quick Capture bar' },
            { keys: 'Ctrl + Shift + F', desc: 'Toggle editor Focus Mode' },
            { keys: 'Ctrl + V', desc: 'Paste image into note or Infinite Board' },
            { keys: 'Ctrl + Z / Ctrl + Y', desc: 'Undo or redo changes on the Infinite Board' },
            { keys: 'Delete / Backspace', desc: 'Delete selected arrow or card on the board' },
            { keys: '[[', desc: 'Trigger wiki-link autocomplete in editor' },
            { keys: 'Tab', desc: 'Switch Task / Note mode in Quick Capture' },
            { keys: 'Esc', desc: 'Close modal, dropdown, or drawer' },
          ],
        },
      ],
    },
    themes: {
      obsidian: {
        name: 'Obsidian Dark',
        description: 'Deep graphite canvas with subtle borders and crisp green accents.',
      },
      'bear-light': {
        name: 'Bear Light',
        description: 'Warm paper-like writing surface inspired by classic editorial notebooks.',
      },
      midnight: {
        name: 'Midnight Blue',
        description: 'Cool slate-navy workspace balanced for late-night reading and planning.',
      },
      cyberpunk: {
        name: 'Cyberpunk Accent',
        description: 'High-contrast carbon base with electric lime-cyan signal highlights.',
      },
    },
  },
};

interface I18nContextValue {
  locale: Locale;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  t: DICTIONARY[DEFAULT_LOCALE],
});

export const I18nProvider: React.FC<{ locale: Locale; children: React.ReactNode }> = ({
  locale,
  children,
}) => {
  const safeLocale: Locale = locale === 'en' ? 'en' : 'ru';
  return React.createElement(
    I18nContext.Provider,
    { value: { locale: safeLocale, t: DICTIONARY[safeLocale] } },
    children
  );
};

export function useTranslation(): I18nContextValue {
  return useContext(I18nContext);
}
