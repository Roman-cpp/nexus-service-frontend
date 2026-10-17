import {
	PUSH_STATE_HINTS,
	usePushNotifications,
} from "../../model/usePushNotifications";
import s from "./PushSettings.module.css";

interface Props {
	/** Классы под строку профиля: обёртка, текст и кнопка задаются снаружи. */
	rowClassName: string;
	textClassName: string;
	titleClassName: string;
	subClassName: string;
	buttonClassName: string;
}

/** Строка профиля «Уведомления на этом устройстве». */
export function PushSettings({
	rowClassName,
	textClassName,
	titleClassName,
	subClassName,
	buttonClassName,
}: Props) {
	const { state, busy, enable, disable, test } = usePushNotifications();

	const sub =
		state === "loading"
			? "Проверяем…"
			: state === "on"
				? "Включены: сюда придут напоминания о мероприятиях"
				: PUSH_STATE_HINTS[state];

	return (
		<div className={rowClassName}>
			<div className={textClassName}>
				<div className={titleClassName}>Уведомления на этом устройстве</div>
				<div className={subClassName}>{sub}</div>
			</div>
			<div className={s.actions}>
				{state === "on" && (
					<>
						<button
							type="button"
							className={buttonClassName}
							onClick={test}
							disabled={busy}
						>
							Проверить
						</button>
						<button
							type="button"
							className={buttonClassName}
							onClick={disable}
							disabled={busy}
						>
							Выключить
						</button>
					</>
				)}
				{state === "off" && (
					<button
						type="button"
						className={buttonClassName}
						onClick={enable}
						disabled={busy}
					>
						Включить
					</button>
				)}
			</div>
		</div>
	);
}
