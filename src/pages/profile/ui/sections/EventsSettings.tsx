import { SettingsCard } from "../settings/Settings";
import { RemindersRow } from "./RemindersRow";

export function EventsSettings() {
	return (
		<SettingsCard label="Напоминания">
			<RemindersRow
				title="Напоминания о мероприятиях"
				sub="Приходят push-уведомлением в выбранное у мероприятия время."
			/>
		</SettingsCard>
	);
}
