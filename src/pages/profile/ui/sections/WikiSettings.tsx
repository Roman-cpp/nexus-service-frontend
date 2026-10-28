import { formatBytes } from "@/entities/library";
import { useWikiAttachmentsQuota } from "@/entities/wiki";
import { DownloadWikiButton } from "@/features/wiki/download-archive";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as s,
	UsageMeter,
} from "../settings/Settings";

export function WikiSettings() {
	const quota = useWikiAttachmentsQuota();
	return (
		<>
			<SettingsCard label="Место">
				<SettingRow
					title="Картинки вики"
					sub="Общее место на все вики, отдельно от «Диска»"
				>
					{quota.data ? (
						<UsageMeter
							used={quota.data.used}
							limit={quota.data.limit}
							format={formatBytes}
						/>
					) : (
						<span className={s.rowSub}>
							{quota.isError ? "Не загрузилось" : "…"}
						</span>
					)}
				</SettingRow>
			</SettingsCard>

			<SettingsCard label="Выгрузка">
				<SettingRow
					title="Все вики архивом"
					sub="Одним ZIP, папка на каждую вики — любую можно открыть в Obsidian как хранилище"
				>
					<DownloadWikiButton className={s.actionBtn} />
				</SettingRow>
			</SettingsCard>
		</>
	);
}
