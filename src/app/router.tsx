import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "../shared/ui-kit/layout/Layout";
import { FilesharePage } from "../pages/fileshare/ui/FilesharePage";
import { CipboardPage } from "../pages/clipboard/ui/CipboardPage";

export const routeConfig = [
	{
		path: "/",
		element: <Layout />,
		children: [
			{ index: true, element: <Navigate to="/files" replace /> },
			{ path: "files", element: <FilesharePage /> },
			{ path: "recent", element: <CipboardPage /> },
		],
	},
];

export const router = createBrowserRouter(routeConfig);
