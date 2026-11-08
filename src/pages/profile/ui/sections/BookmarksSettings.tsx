import { ExportBookmarksButton } from "@/features/bookmark/export-bookmarks";
import { ImportBookmarksButton } from "@/features/bookmark/import-bookmarks";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as s,
} from "../settings/Settings";

export function BookmarksSettings() {
	return (
		<SettingsCard label="Перенос">
			<SettingRow
				title="Выгрузка в JSON"
				sub="Все закладки и группы одним файлом — его можно загрузить обратно"
			>
				<ExportBookmarksButton className={s.actionBtn} />
			</SettingRow>
			<SettingRow
				title="Загрузка из JSON"
				sub="Закладки из ранее выгруженного файла"
			>
				<ImportBookmarksButton className={s.actionBtn} />
			</SettingRow>
		</SettingsCard>
	);
}
