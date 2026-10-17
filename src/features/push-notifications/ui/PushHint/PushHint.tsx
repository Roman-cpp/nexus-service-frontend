import {
	PUSH_STATE_HINTS,
	usePushNotifications,
} from "../../model/usePushNotifications";
import s from "./PushHint.module.css";

/**
 * Подсказка рядом с напоминаниями: они заданы, а уведомления на этом
 * устройстве не включены — напоминание никуда не придёт. Когда всё
 * включено, подсказки нет.
 */
export function PushHint() {
	const { state, busy, enable } = usePushNotifications();
	if (state === "loading" || state === "on") return null;

	return (
		<div className={s.hint} role="status">
			<span>
				{state === "off"
					? "Чтобы напоминания приходили, включите уведомления на этом устройстве."
					: PUSH_STATE_HINTS[state]}
			</span>
			{state === "off" && (
				<button
					type="button"
					className={s.btn}
					onClick={enable}
					disabled={busy}
				>
					Включить
				</button>
			)}
		</div>
	);
}
