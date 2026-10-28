import type { ComponentType } from "react";
import { Navigate, useParams } from "react-router";
import { NAV_SETTINGS } from "@/widgets/layout";
import { settingsStyles as s } from "../settings/Settings";
import { BookmarksSettings } from "../sections/BookmarksSettings";
import { ContactsSettings } from "../sections/ContactsSettings";
import { EventsSettings } from "../sections/EventsSettings";
import { FilesSettings } from "../sections/FilesSettings";
import { LibrarySettings } from "../sections/LibrarySettings";
import { WikiSettings } from "../sections/WikiSettings";

interface SectionSettings {
	/** Одна строка о том, что настраивается во вкладке. */
	lead: string;
	Panel: ComponentType;
}

/**
 * Ключ — slug из NAV_SETTINGS (адрес /profile/<slug>). Разделов без
 * настроек здесь нет — и вкладок у них тоже.
 */
const SECTIONS: Record<string, SectionSettings> = {
	files: { lead: "Выгрузка всех файлов.", Panel: FilesSettings },
	bookmarks: {
		lead: "Перенос закладок в файл и обратно.",
		Panel: BookmarksSettings,
	},
	wiki: { lead: "Место под картинки и выгрузка вики.", Panel: WikiSettings },
	events: { lead: "Напоминания о мероприятиях.", Panel: EventsSettings },
	contacts: {
		lead: "Перенос контактов и напоминания о днях рождения.",
		Panel: ContactsSettings,
	},
	library: {
		lead: "Место под книги, полки и читалка.",
		Panel: LibrarySettings,
	},
};

/** /profile/:section — настройки одного раздела. */
export function SectionSettingsPage() {
	const { section = "" } = useParams();
	const item = NAV_SETTINGS.find((i) => i.path === `/profile/${section}`);
	const settings = SECTIONS[section];
	if (!item || !settings) return <Navigate to="/profile" replace />;

	const { Panel } = settings;
	return (
		<>
			<div className={s.header}>
				{item.icon}
				<h1 className={s.title}>{item.label}</h1>
			</div>
			<p className={s.lead}>{settings.lead}</p>
			<Panel />
		</>
	);
}
