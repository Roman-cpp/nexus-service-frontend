import { RouterProvider } from "react-router";
import { router } from "./routing";
import { Toaster } from "@/core/toast";

function App() {
	return (
    <>
    <RouterProvider router={router} />
    <Toaster/>
    </>
  );
}

export default App;
