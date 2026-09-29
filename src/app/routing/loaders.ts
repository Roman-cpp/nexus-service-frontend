import { type LoaderFunctionArgs, redirect } from "react-router";
import { isAuth, loadSession, useSessionStore } from "@/core/auth";
import { safeNextPath } from "@/shared/lib";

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

/**
 * Подтверждение входа по QR. Как authLoader, но без сессии отправляет на
 * вход с ?next=: телефон, у которого сессия истекла, после входа должен
 * вернуться к подтверждению, а не на главную.
 */
export const qrConfirmLoader = async ({ request }: LoaderFunctionArgs) => {
	if (!isAuth()) await loadSession();
	if (!isAuth()) {
		const { pathname } = new URL(request.url);
		return redirect(`/login?next=${encodeURIComponent(pathname)}`);
	}

	return null;
};

export const guestLoader = async ({ request }: LoaderFunctionArgs) => {
	if (!isAuth()) await loadSession();
	if (isAuth()) {
		const next = new URL(request.url).searchParams.get("next");
		return redirect(safeNextPath(next) ?? "/");
	}

	return null;
};
