import { redirect } from "react-router";
import { isAuth, loadSession } from "@/core/auth";

export const authLoader = async () => {
	if (!isAuth()) await loadSession();
	if (!isAuth()) return redirect("/login");

	return null;
};

/**
 * Для страниц, открытых и гостю, и пользователю: сессию подтягивает, но
 * никуда не редиректит. Без него прямой заход по ссылке оставлял isAuth
 * в false, и вошедший пользователь попадал на страницу как гость.
 */
export const optionalSessionLoader = async () => {
	if (!isAuth()) await loadSession();

	return null;
};

export const guestLoader = async () => {
	if (!isAuth()) await loadSession();
	if (isAuth()) return redirect("/");

	return null;
};
