import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "@/widgets/layout";
import { CipboardPage } from "@/pages/clipboard";
import { BookmarksPage } from "@/pages/bookmarks";
import { CalendarPage } from "@/pages/calendar";
import { ChatPage } from "@/pages/chat";
import { NotesPage } from "@/pages/notes";
import { NotFoundPage } from "@/pages/not-found";
import { ProfilePage } from "@/pages/profile";
import { TasksPage } from "@/pages/tasks";
import { authLoader, guestLoader } from "./loaders";
import { FilesharePage } from "@/pages/fileshare";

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
		path: "*",
		element: <NotFoundPage />,
	},
];

export const router = createBrowserRouter(routeConfig);
