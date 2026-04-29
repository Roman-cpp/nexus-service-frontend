import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "../../shared/ui-kit/layout/Layout";
import { FilesharePage } from "../../pages/fileshare/ui/FilesharePage";
import { CipboardPage } from "../../pages/clipboard/ui/CipboardPage";
import { NotFoundPage } from "../../pages/NotFound/ui/NotFoundPage";
import { ProfilePage } from "../../pages/Profile/ui/ProfilePage";
import { authLoader, guestLoader } from "./loaders";

const routeConfig = [
	{
		path: "/",
		element: <Layout />,
    loader: authLoader,
		children: [
			{ index: true, element: <Navigate to="/сlipboard" replace /> },
			{ path: "files", element: <FilesharePage /> },
			{ path: "сlipboard", element: <CipboardPage /> },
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
