import { redirect } from "react-router";
import {
	clearSession,
	fetchToken,
	getMeApi,
	getUser,
	isAuth,
	setUser,
} from "@/core/auth";

export const authLoader = async () => {
	if (!isAuth()) await fetchToken();
	if (!isAuth()) return redirect("/login");

	if (!getUser()) {
		try {
			const res = await getMeApi();
			setUser(res.data.user);
		} catch {
			// isAuth важно сбросить здесь: иначе guestLoader увидит isAuth=true
			// и тут же отредиректит обратно на "/", получится вечный пинг-понг
			clearSession();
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
