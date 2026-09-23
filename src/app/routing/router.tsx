import { createBrowserRouter, Navigate } from "react-router";
import { BookmarksPage } from "@/pages/bookmarks";
import { CalendarPage } from "@/pages/calendar";
import { ChatPage } from "@/pages/chat";
import { CipboardPage } from "@/pages/clipboard";
import { FilesharePage } from "@/pages/fileshare";
import { NotFoundPage } from "@/pages/not-found";
import { NotesPage } from "@/pages/notes";
import { ProfilePage } from "@/pages/profile";
import { TasksPage } from "@/pages/tasks";
import { VoiceRoomsPage } from "@/pages/voice-rooms";
import { Layout } from "@/widgets/layout";
import { authLoader, guestLoader, optionalSessionLoader } from "./loaders";

const routeConfig = [
	{
		path: "/",
		element: <Layout />,
		loader: authLoader,
		children: [
			{ index: true, element: <Navigate to="/сlipboard" replace /> },
			{ path: "files", element: <FilesharePage /> },
			{ path: "сlipboard", element: <CipboardPage /> },
			{ path: "bookmarks", element: <BookmarksPage /> },
			{ path: "calendar", element: <CalendarPage /> },
			{ path: "tasks", element: <TasksPage /> },
			{ path: "notes", element: <NotesPage /> },
			{ path: "chat", element: <ChatPage /> },
			{ path: "voice-rooms", element: <VoiceRoomsPage /> },
			{ path: "profile", element: <ProfilePage /> },
		],
	},
	{
		HydrateFallback: () => <>Loader ...</>,
		path: "login",
		loader: guestLoader,
		lazy: async () => ({
			Component: (await import("@/pages/login")).LoginPage,
		}),
	},
	{
		// guestLoader тот же, что у входа: авторизованному регистрация
		// не нужна, он уедет на главную.
		HydrateFallback: () => <>Loader ...</>,
		path: "register",
		loader: guestLoader,
		lazy: async () => ({
			Component: (await import("@/pages/register")).RegisterPage,
		}),
	},
	{
		// Сброс пароля нужен как раз тому, кто войти не может, — поэтому
		// guestLoader, как у входа и регистрации.
		HydrateFallback: () => <>Loader ...</>,
		path: "forgot-password",
		loader: guestLoader,
		lazy: async () => ({
			Component: (await import("@/pages/forgot-password")).ForgotPasswordPage,
		}),
	},
	{
		// Заметка по публичной ссылке. Сосед корневого роута, а не его ребёнок:
		// внутри он унаследовал бы authLoader и выкидывал получателя без
		// аккаунта на /login. Своего loader'а нет намеренно — сессия тут не
		// проверяется вовсе.
		// Лениво: страница тянет за собой react-markdown и Shiki.
		path: "n/:token",
		HydrateFallback: () => <>Loader ...</>,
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
		HydrateFallback: () => <>Loader ...</>,
		lazy: async () => ({
			Component: (await import("@/pages/room")).RoomPage,
		}),
	},
	{
		path: "*",
		element: <NotFoundPage />,
	},
];

export const router = createBrowserRouter(routeConfig);
