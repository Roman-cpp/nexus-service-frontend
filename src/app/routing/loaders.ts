import { redirect } from "react-router";
import { isAuth, loadSession, useSessionStore } from "@/core/auth";

export const authLoader = async () => {
	if (!isAuth()) await loadSession();
	if (!isAuth()) return redirect("/login");

	return null;
};

/**
 * Разделы админки. Ставится на дочерний маршрут профиля — authLoader родителя
 * к этому моменту уже подтянул сессию. Роль здесь только для навигации:
 * настоящая проверка — на бэкенде, который ответит 403 без роли модератора.
 */
export const moderatorLoader = async () => {
	if (!isAuth()) await loadSession();
	if (!isAuth()) return redirect("/login");
	if (useSessionStore.getState().user?.role !== "moderator")
		return redirect("/profile");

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
