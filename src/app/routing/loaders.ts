import { redirect } from "react-router";
import { fetchToken, getMeApi, getUser, isAuth, setUser } from "@/core/auth";

export const authLoader = async () => {
	if (!isAuth()) await fetchToken();
	if (!isAuth()) return redirect("/login");

	if (!getUser()) {
		try {
			const res = await getMeApi();
			setUser(res.data.user);
		} catch {
			return redirect("/login");
		}
	}

	return null;
};

export const guestLoader = async () => {
	if (!isAuth()) await fetchToken();
	if (isAuth()) return redirect("/");
	return null;
};
