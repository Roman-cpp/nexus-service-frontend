import type { ReactNode } from "react";

/*
 * Единый список разделов приложения. Раскладок у него две — боковая панель
 * (все пункты сразу) и нижняя панель на телефоне (три пункта + «Ещё»), —
 * поэтому список живёт отдельно от обеих, а не внутри одной из них.
 */

export interface NavItem {
	path: string;
	label: string;
	icon: ReactNode;
	/** Активна только на самом пути, а не на вложенных — как у NavLink. */
	end?: boolean;
}

const ITEMS = {
	files: {
		path: "/files",
		label: "Диск",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="2" width="5" height="5" rx="1" />
				<rect x="9" y="2" width="5" height="5" rx="1" />
				<rect x="2" y="9" width="5" height="5" rx="1" />
				<rect x="9" y="9" width="5" height="5" rx="1" />
			</svg>
		),
	},
	clipboard: {
		// Кириллическая «с» в пути — так же, как в роутере: путь исторический,
		// менять его здесь в одиночку нельзя.
		path: "/сlipboard",
		label: "Буфер обмена",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="8" cy="8" r="6" />
				<path d="M8 5v3l2 2" />
			</svg>
		),
	},
	bookmarks: {
		path: "/bookmarks",
		label: "Закладки",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M4 2h8v12l-4-3-4 3V2z" />
			</svg>
		),
	},
	calendar: {
		path: "/calendar",
		label: "Календарь",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="3" width="12" height="11" rx="1" />
				<path d="M2 6.5h12M5.5 2v2.5M10.5 2v2.5" />
			</svg>
		),
	},
	notes: {
		path: "/notes",
		label: "Заметки",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M3.5 2.5h6L12.5 5.5v8h-9z" />
				<path d="M9.5 2.5v3h3" />
				<path d="M5.5 8.5h5M5.5 11h3" />
			</svg>
		),
	},
	wiki: {
		path: "/wiki",
		label: "Вики",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2 3.5A1 1 0 013 2.5h4v11H3a1 1 0 01-1-1z" />
				<path d="M14 3.5a1 1 0 00-1-1H9v11h4a1 1 0 001-1z" />
				<path d="M7 13.5h2" />
			</svg>
		),
	},
	library: {
		path: "/library",
		label: "Библиотека",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2.5 2.5h2.5v11H2.5zM6 2.5h2.5v11H6z" />
				<path d="M9.8 3.3l2.4-.6 2.3 10.1-2.4.6z" />
			</svg>
		),
	},
	music: {
		path: "/music",
		label: "Музыка",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M6 12V3.5l7-1.5V10.5" />
				<circle cx="4.5" cy="12" r="1.8" />
				<circle cx="11.5" cy="10.5" r="1.8" />
			</svg>
		),
	},
	movies: {
		path: "/movies",
		label: "Фильмы",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="3.5" width="12" height="9" rx="1.5" />
				<path d="M6.5 6.2v3.6L9.6 8z" />
			</svg>
		),
	},
	tasks: {
		path: "/tasks",
		label: "Задачи",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
				<path d="M5.5 8l1.8 1.8L11 6" />
			</svg>
		),
	},
	projects: {
		path: "/projects",
		label: "Проекты",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2 4.5a1 1 0 011-1h3.5l1.5 1.5h5a1 1 0 011 1V12.5a1 1 0 01-1 1H3a1 1 0 01-1-1z" />
				<path d="M5.5 9.5l1.5 1.5 3-3" />
			</svg>
		),
	},
	// chat: {
	// 	path: "/chat",
	// 	label: "Чаты",
	// 	icon: (
	// 		<svg viewBox="0 0 16 16">
	// 			<path d="M2.5 3.5h11a1 1 0 011 1v6a1 1 0 01-1 1H6l-3.5 2.5v-2.5h-.5a1 1 0 01-1-1v-6a1 1 0 011-1z" />
	// 		</svg>
	// 	),
	// },
	voiceRooms: {
		path: "/voice-rooms",
		label: "Голосовые комнаты",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M8 2.5a2.5 2.5 0 00-2.5 2.5v3a2.5 2.5 0 005 0v-3A2.5 2.5 0 008 2.5z" />
				<path d="M3.5 8v.5a4.5 4.5 0 009 0V8M8 12.5v1.5M6 14h4" />
			</svg>
		),
	},
	events: {
		path: "/events",
		label: "Мероприятия",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="3" width="12" height="11" rx="1" />
				<path d="M2 6.5h12M5.5 2v2.5M10.5 2v2.5" />
				<path d="M8 8.5l.8 1.6 1.7.2-1.2 1.2.3 1.7L8 12.4l-1.6.8.3-1.7-1.2-1.2 1.7-.2z" />
			</svg>
		),
	},
	contacts: {
		path: "/contacts",
		label: "Контакты",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2.5" y="2" width="11" height="12" rx="1.5" />
				<circle cx="8" cy="6.5" r="2" />
				<path d="M4.8 11.5c.5-1.5 1.7-2.3 3.2-2.3s2.7.8 3.2 2.3" />
			</svg>
		),
	},
	companies: {
		path: "/companies",
		label: "Компании",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2.5 14V3.5a1 1 0 011-1h5a1 1 0 011 1V14" />
				<path d="M9.5 6.5h3a1 1 0 011 1V14M1.5 14h13" />
				<path d="M4.5 5h2M4.5 7.5h2M4.5 10h2M11 9h.5M11 11.5h.5" />
			</svg>
		),
	},
} satisfies Record<string, NavItem>;

/** Разделы, которыми уже можно пользоваться. */
export const NAV_READY: NavItem[] = [
	ITEMS.files,
	ITEMS.clipboard,
	ITEMS.bookmarks,
	ITEMS.notes,
	ITEMS.wiki,
	ITEMS.events,
	ITEMS.contacts,
	ITEMS.companies,
];

/**
 * Разделы в разработке: открываются, но могут работать не полностью.
 * В боковой панели — отдельной группой под готовыми.
 */
export const NAV_IN_PROGRESS: NavItem[] = [
	ITEMS.calendar,
	ITEMS.tasks,
	ITEMS.projects,
	ITEMS.library,
	ITEMS.music,
	ITEMS.movies,
	ITEMS.voiceRooms,
];

/** Полный список — порядок боковой панели: сначала готовые, потом в работе. */
export const NAV_MAIN: NavItem[] = [...NAV_READY, ...NAV_IN_PROGRESS];

/** Слоты нижней панели, слева направо. Четвёртый и пятый — «Ещё» и профиль. */
export const NAV_BOTTOM_BAR: NavItem[] = [
	ITEMS.files,
	ITEMS.notes,
	ITEMS.clipboard,
];

/*
 * Всё, что в нижнюю панель не поместилось, — шторка «Ещё». Считается из
 * списков, а не перечисляется руками: новый раздел, добавленный в NAV_READY
 * или NAV_IN_PROGRESS, сам появится под кнопкой «Ещё», а не потеряется
 * на телефоне. Группы те же, что в боковой панели.
 */
const notInBottomBar = (item: NavItem) => !NAV_BOTTOM_BAR.includes(item);

export const NAV_MORE_READY: NavItem[] = NAV_READY.filter(notInBottomBar);
export const NAV_MORE_IN_PROGRESS: NavItem[] =
	NAV_IN_PROGRESS.filter(notInBottomBar);
export const NAV_MORE: NavItem[] = [...NAV_MORE_READY, ...NAV_MORE_IN_PROGRESS];

/**
 * Вкладки профиля «Настройки разделов»: те же иконки, что в меню, но адреса
 * свои — /profile/<slug>. Только разделы, у которых есть что настраивать;
 * появится настройка у нового — добавьте его сюда и в SectionSettingsPage.
 * Slug задан явно, а не выведен из пути раздела: у буфера обмена в пути
 * кириллическая «с», и в адрес настроек ей переезжать незачем.
 */
const settingsItem = (item: NavItem, slug: string): NavItem => ({
	...item,
	path: `/profile/${slug}`,
});

export const NAV_SETTINGS: NavItem[] = [
	settingsItem(ITEMS.files, "files"),
	settingsItem(ITEMS.bookmarks, "bookmarks"),
	settingsItem(ITEMS.wiki, "wiki"),
	settingsItem(ITEMS.events, "events"),
	settingsItem(ITEMS.contacts, "contacts"),
	settingsItem(ITEMS.library, "library"),
];

/**
 * Админка — только для модератора и только из профиля: в разделах
 * приложения её нет. Показывается по роли; решает это раскладка профиля,
 * а не список.
 */
export const NAV_ADMIN: NavItem[] = [
	{
		path: "/profile/admin/users",
		label: "Пользователи",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="6" cy="5.5" r="2.3" />
				<path d="M1.8 13.5c0-2.5 1.9-4.3 4.2-4.3s4.2 1.8 4.2 4.3" />
				<path d="M10.5 3.4a2.3 2.3 0 010 4.2M12 9.5c1.3.6 2.2 2 2.2 4" />
			</svg>
		),
	},
];

/**
 * Профиль — отдельный слот панели, в списке разделов его нет. end: под
 * /profile живёт и админка, и пункт профиля не должен гореть на ней.
 */
export const NAV_PROFILE: NavItem = {
	path: "/profile",
	end: true,
	label: "Профиль",
	icon: (
		<svg viewBox="0 0 16 16">
			<circle cx="8" cy="5.5" r="2.6" />
			<path d="M2.6 14c0-2.9 2.4-5 5.4-5s5.4 2.1 5.4 5" />
		</svg>
	),
};
