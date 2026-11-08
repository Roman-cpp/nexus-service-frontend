import { Link } from "react-router";
import { PushHint } from "@/features/push-notifications";
import { SettingRow, settingsStyles as s } from "../settings/Settings";

/**
 * Напоминания раздела приходят push-уведомлениями. Сами уведомления —
 * настройка устройства, а не раздела, поэтому включаются в профиле; здесь —
 * пояснение и подсказка, если на этом устройстве они выключены.
 */
export function RemindersRow({ title, sub }: { title: string; sub: string }) {
	return (
		<SettingRow
			title={title}
			sub={
				<>
					{sub} Уведомления на устройстве включаются во вкладке{" "}
					<Link to="/profile" className={s.link}>
						«Профиль»
					</Link>
					.
				</>
			}
			extra={<PushHint />}
		/>
	);
}
