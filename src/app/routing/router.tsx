import { createBrowserRouter, Navigate } from "react-router";
import { NotFoundPage } from "@/pages/not-found";
import { PageLoader } from "@/shared/ui-kit/feedback";
import { AccountLayout, Layout } from "@/widgets/layout";
import {
	authLoader,
	guestLoader,
	moderatorLoader,
	optionalSessionLoader,
	qrConfirmLoader,
} from "./loaders";
import { RootShell } from "./RootShell";

const routeConfig = [
	{
		path: "/",
		loader: authLoader,
		// Страницы разделов — ленивые: каждая в своём чанке, пока он грузится,
		// в RootShell горит полоса прогресса, а раскладка остаётся на месте.
		// При первом заходе ждём authLoader и чанк за PageLoader'ом.
		HydrateFallback: PageLoader,
		children: [
			{
				// Разделы приложения — с боковой и нижней панелями.
				element: <Layout />,
				children: [
					{ index: true, element: <Navigate to="/сlipboard" replace /> },
					{
						path: "files",
						lazy: async () => ({
							Component: (await import("@/pages/fileshare")).FilesharePage,
						}),
					},
					{
						path: "сlipboard",
						lazy: async () => ({
							Component: (await import("@/pages/clipboard")).CipboardPage,
						}),
					},
					{
						path: "bookmarks",
						lazy: async () => ({
							Component: (await import("@/pages/bookmarks")).BookmarksPage,
						}),
					},
					{
						path: "calendar",
						lazy: async () => ({
							Component: (await import("@/pages/calendar")).CalendarPage,
						}),
					},
					{
						path: "tasks",
						lazy: async () => ({
							Component: (await import("@/pages/tasks")).TasksPage,
						}),
					},
					{
						path: "tasks/:id",
						lazy: async () => ({
							Component: (await import("@/pages/task")).TaskPage,
						}),
					},
					{
						path: "projects",
						lazy: async () => ({
							Component: (await import("@/pages/projects")).ProjectsPage,
						}),
					},
					{
						path: "projects/:id",
						lazy: async () => ({
							Component: (await import("@/pages/project")).ProjectPage,
						}),
					},
					{
						path: "projects/:id/tasks/:taskId",
						lazy: async () => ({
							Component: (await import("@/pages/project-task")).ProjectTaskPage,
						}),
					},
					{
						path: "library",
						lazy: async () => ({
							Component: (await import("@/pages/library")).LibraryPage,
						}),
					},
					{
						path: "library/:id",
						lazy: async () => ({
							Component: (await import("@/pages/book")).BookPage,
						}),
					},
					{
						path: "movies",
						lazy: async () => ({
							Component: (await import("@/pages/movies")).MoviesPage,
						}),
					},
					{
						// Раскладка с плеером: переходы внутри раздела музыку не
						// прерывают, а уход из раздела снимает плеер и останавливает её.
						path: "music",
						lazy: async () => ({
							Component: (await import("@/pages/music")).MusicLayout,
						}),
						children: [
							{
								index: true,
								lazy: async () => ({
									Component: (await import("@/pages/music")).MusicPage,
								}),
							},
							{
								path: "playlists/:id",
								lazy: async () => ({
									Component: (await import("@/pages/music-playlist"))
										.PlaylistPage,
								}),
							},
							{
								path: "tracks/:id",
								lazy: async () => ({
									Component: (await import("@/pages/music-track")).TrackPage,
								}),
							},
						],
					},
					{
						path: "notes",
						lazy: async () => ({
							Component: (await import("@/pages/notes")).NotesPage,
						}),
					},
					{
						path: "wiki",
						lazy: async () => ({
							Component: (await import("@/pages/wiki")).WikiListPage,
						}),
					},
					{
						path: "wiki/:wikiId",
						lazy: async () => ({
							Component: (await import("@/pages/wiki")).WikiPage,
						}),
					},
					{
						path: "wiki/:wikiId/:pageId",
						lazy: async () => ({
							Component: (await import("@/pages/wiki")).WikiPage,
						}),
					},
					{
						path: "chat",
						lazy: async () => ({
							Component: (await import("@/pages/chat")).ChatPage,
						}),
					},
					{
						path: "events",
						lazy: async () => ({
							Component: (await import("@/pages/events")).EventsPage,
						}),
					},
					{
						path: "events/:id",
						lazy: async () => ({
							Component: (await import("@/pages/event")).EventPage,
						}),
					},
					{
						path: "contacts",
						lazy: async () => ({
							Component: (await import("@/pages/contacts")).ContactsPage,
						}),
					},
					{
						path: "contacts/:id",
						lazy: async () => ({
							Component: (await import("@/pages/contact")).ContactPage,
						}),
					},
					{
						path: "companies",
						lazy: async () => ({
							Component: (await import("@/pages/companies")).CompaniesPage,
						}),
					},
					{
						path: "companies/:id",
						lazy: async () => ({
							Component: (await import("@/pages/company")).CompanyPage,
						}),
					},
					{
						path: "voice-rooms",
						lazy: async () => ({
							Component: (await import("@/pages/voice-rooms")).VoiceRoomsPage,
						}),
					},
				],
			},
			{
				// Читалка книги — во весь экран, без боковой и нижней панелей:
				// им не место над страницей книги. Лениво: тянет pdf.js.
				path: "library/:id/read",
				lazy: async () => ({
					Component: (await import("@/pages/book-reader")).BookReaderPage,
				}),
			},
			{
				// Профиль — своя раскладка без разделов приложения. Админка
				// открывается только отсюда: в навигации разделов её нет.
				path: "profile",
				element: <AccountLayout />,
				children: [
					{
						index: true,
						lazy: async () => ({
							Component: (await import("@/pages/profile")).ProfilePage,
						}),
					},
					{
						// Настройки раздела: /profile/library, /profile/wiki…
						// Статический admin/users React Router предпочтёт параметру.
						path: ":section",
						lazy: async () => ({
							Component: (await import("@/pages/profile")).SectionSettingsPage,
						}),
					},
					{
						// Только модераторам: остальных moderatorLoader уводит в профиль.
						path: "admin/users",
						loader: moderatorLoader,
						lazy: async () => ({
							Component: (await import("@/pages/admin-users")).AdminUsersPage,
						}),
					},
				],
			},
		],
	},
	{
		HydrateFallback: PageLoader,
		path: "login",
		loader: guestLoader,
		lazy: async () => ({
			Component: (await import("@/pages/login")).LoginPage,
		}),
	},
	// Регистрация и восстановление пароля временно отключены: оба адреса
	// ведут на заглушку. Страницы @/pages/register и @/pages/forgot-password
	// остались — чтобы включить обратно, верните сюда их lazy-маршруты
	// с guestLoader.
	{ path: "register", element: <Navigate to="/unavailable" replace /> },
	{ path: "forgot-password", element: <Navigate to="/unavailable" replace /> },
	{
		// Без loader'а: заглушку видит кто угодно, сессия не важна.
		HydrateFallback: PageLoader,
		path: "unavailable",
		lazy: async () => ({
			Component: (await import("@/pages/feature-disabled")).FeatureDisabledPage,
		}),
	},
	{
		// Заметка по публичной ссылке. Сосед корневого роута, а не его ребёнок:
		// внутри он унаследовал бы authLoader и выкидывал получателя без
		// аккаунта на /login. Своего loader'а нет намеренно — сессия тут не
		// проверяется вовсе.
		// Лениво: страница тянет за собой react-markdown и Shiki.
		path: "n/:token",
		HydrateFallback: PageLoader,
		lazy: async () => ({
			Component: (await import("@/pages/shared-note")).SharedNotePage,
		}),
	},
	{
		// Голосовая комната по ссылке-приглашению. Сосед корневого роута, а не
		// его ребёнок — по тем же причинам, что и n/:token: сюда заходит гость
		// без аккаунта, и authLoader выкинул бы его на /login до входа в лобби.
		// optionalSessionLoader не выкидывает гостя, но вошедшему даёт зайти
		// под своим аккаунтом, а не гостем.
		// Лениво: страница тянет за собой livekit-client и @livekit/components-react.
		path: "r/:id",
		loader: optionalSessionLoader,
		HydrateFallback: PageLoader,
		lazy: async () => ({
			Component: (await import("@/pages/room")).RoomPage,
		}),
	},
	{
		// Подтверждение входа по QR — открывается на телефоне по ссылке из
		// QR-кода. Сосед корневого роута: внутри он получил бы раскладку
		// разделов, а экрану подтверждения нужна карточка, как у входа.
		path: "qr/:id",
		loader: qrConfirmLoader,
		HydrateFallback: PageLoader,
		lazy: async () => ({
			Component: (await import("@/pages/qr-confirm")).QrConfirmPage,
		}),
	},
	{
		path: "*",
		element: <NotFoundPage />,
	},
];

export const router = createBrowserRouter([
	// Без path и loader'а: RootShell рисуется сразу, в том числе пока дети
	// показывают HydrateFallback.
	{ element: <RootShell />, children: routeConfig },
]);
