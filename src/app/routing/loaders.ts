import { redirect } from "react-router";
import { isAuth, loadSession } from "@/core/auth";

export const authLoader = async () => {
	if (!isAuth()) await loadSession();
	if (!isAuth()) return redirect("/login");

	return null;
};

export const guestLoader = async () => {
	if (!isAuth()) await loadSession();
	if (isAuth()) return redirect("/");

	return null;
};
