import {
	ExportContactsButton,
	ImportContactsButton,
} from "@/features/contact/contact-exchange";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as s,
} from "../settings/Settings";
import { RemindersRow } from "./RemindersRow";

export function ContactsSettings() {
	return (
		<>
			<SettingsCard label="Перенос">
				<SettingRow
					title="Выгрузка в vCard"
					sub="Вся книга одним файлом .vcf — с фото, метками и напоминаниями; его понимают и телефоны"
				>
					<ExportContactsButton className={s.actionBtn} />
				</SettingRow>
				<SettingRow
					title="Загрузка из vCard"
					sub="Заменяет книгу целиком: останутся ровно контакты из файла, остальные удалятся"
				>
					<ImportContactsButton className={s.actionBtn} />
				</SettingRow>
			</SettingsCard>

			<SettingsCard label="Напоминания">
				<RemindersRow
					title="Дни рождения"
					sub="Напоминание приходит push-уведомлением, если оно задано у контакта."
				/>
			</SettingsCard>
		</>
	);
}
