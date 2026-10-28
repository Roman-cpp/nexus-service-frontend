import { SwitchField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { formatBytes, useLibraryUsage, useShelves } from "@/entities/library";
import { ShelvesDialog } from "@/features/library/manage-shelves";
import { loadDarkPages, saveDarkPages } from "@/widgets/pdf-reader";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as s,
	UsageMeter,
} from "../settings/Settings";

export function LibrarySettings() {
	const usage = useLibraryUsage();
	const shelves = useShelves();
	const [shelvesOpen, setShelvesOpen] = useState(false);
	const [dark, setDark] = useState(loadDarkPages);
	const shelfCount = shelves.data?.length ?? 0;

	return (
		<>
			<SettingsCard label="Место">
				<SettingRow
					title="PDF и обложки"
					sub="Своё место, отдельно от «Диска». Один PDF — до 100 МБ"
				>
					{usage.data ? (
						<UsageMeter
							used={usage.data.used}
							limit={usage.data.limit}
							format={formatBytes}
						/>
					) : (
						<span className={s.rowSub}>
							{usage.isError ? "Не загрузилось" : "…"}
						</span>
					)}
				</SettingRow>
			</SettingsCard>

			<SettingsCard label="Полки">
				<SettingRow
					title="Полки"
					sub={
						shelfCount
							? `${shelfCount} ${plural(shelfCount, "полка", "полки", "полок")}: добавить, переименовать, сменить цвет, удалить`
							: "Полок пока нет. Книга может стоять на нескольких сразу"
					}
				>
					<button
						type="button"
						className={s.actionBtn}
						onClick={() => setShelvesOpen(true)}
					>
						Настроить
					</button>
				</SettingRow>
			</SettingsCard>

			<SettingsCard label="Читалка">
				<SettingRow
					title="Тёмные страницы"
					sub="Белый лист PDF становится тёмным. Действует на этом устройстве; в читалке переключается кнопкой с луной"
				>
					<SwitchField
						label={dark ? "Включены" : "Выключены"}
						checked={dark}
						onChange={(e) => {
							saveDarkPages(e.target.checked);
							setDark(e.target.checked);
						}}
					/>
				</SettingRow>
			</SettingsCard>

			<ShelvesDialog open={shelvesOpen} onClose={() => setShelvesOpen(false)} />
		</>
	);
}

function plural(n: number, one: string, few: string, many: string): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	if (mod10 === 1 && mod100 !== 11) return one;
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
	return many;
}
