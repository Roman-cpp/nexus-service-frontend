import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "../../shared/ui-kit/layout/Layout";
import { FilesharePage } from "../../pages/fileshare/ui/FilesharePage";
import { CipboardPage } from "../../pages/Clipboard/ui/CipboardPage";
import { BookmarksPage } from "../../pages/Bookmarks/ui/BookmarksPage";
import { NotFoundPage } from "../../pages/NotFound/ui/NotFoundPage";
import { ProfilePage } from "../../pages/Profile/ui/ProfilePage";
import { authLoader, guestLoader } from "./loaders";
import { FileshareTestPage } from "@/pages/fileshare";

const routeConfig = [
	{
		path: "/",
		element: <Layout />,
		loader: authLoader,
		children: [
			{ index: true, element: <Navigate to="/сlipboard" replace /> },
			{ path: "files", element: <FilesharePage /> },
			{ path: "сlipboard", element: <CipboardPage /> },
      { path: "files-test", element: <FileshareTestPage /> },
			{ path: "bookmarks", element: <BookmarksPage /> },
			{ path: "profile", element: <ProfilePage /> },
		],
	},
	{
		HydrateFallback: () => <>Loader ...</>,
		path: "login",
		loader: guestLoader,
		lazy: async () => ({
			Component: (await import("@/pages/Login")).LoginPage,
		}),
	},
	{
		path: "*",
		element: <NotFoundPage />,
	},
];

export const router = createBrowserRouter(routeConfig);
