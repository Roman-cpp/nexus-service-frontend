import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "../../shared/ui-kit/layout/Layout";
import { FilesharePage } from "../../pages/fileshare/ui/FilesharePage";
import { CipboardPage } from "../../pages/clipboard/ui/CipboardPage";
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
];

export const router = createBrowserRouter(routeConfig);
