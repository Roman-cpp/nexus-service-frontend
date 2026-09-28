import { Outlet, useNavigation } from "react-router";
import { TopProgress } from "@/shared/ui-kit/feedback";

/**
 * Общий корень всех маршрутов. Ничего не рисует, кроме полосы прогресса:
 * она горит, пока роутер ждёт loader'ы и ленивые чанки следующей страницы.
 */
export function RootShell() {
	const navigation = useNavigation();

	return (
		<>
			<TopProgress active={navigation.state !== "idle"} />
			<Outlet />
		</>
	);
}
