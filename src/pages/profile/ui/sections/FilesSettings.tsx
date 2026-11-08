import { DownloadArchiveButton } from "@/features/fileshare";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as s,
} from "../settings/Settings";

export function FilesSettings() {
	return (
		<SettingsCard label="Выгрузка">
			<SettingRow
				title="Весь «Диск» архивом"
				sub="Все файлы из всех каталогов одним ZIP-архивом, с папками"
			>
				<DownloadArchiveButton className={s.actionBtn} />
			</SettingRow>
		</SettingsCard>
	);
}
