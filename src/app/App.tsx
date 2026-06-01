import { RouterProvider } from "react-router";
import { router } from "./routing";
import { Toaster } from "@/core/toast";
import { QueryProvider } from "@/core/query";

function App() {
	return (
		<QueryProvider>
			<RouterProvider router={router} />
			<Toaster />
		</QueryProvider>
	);
}

export default App;
