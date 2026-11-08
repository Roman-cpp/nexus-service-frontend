import type { ImportItem } from "../../model/useImportAudioFiles";
import s from "./ImportPanel.module.css";

interface Props {
	items: ImportItem[];
	running: boolean;
	onClear: () => void;
}

const STATUS: Record<ImportItem["status"], string> = {
	queued: "в очереди",
	uploading: "загружается",
	done: "готово",
	error: "ошибка",
};

/** Ход массовой загрузки: файл за файлом, с прогрессом и ошибками. */
export function ImportPanel({ items, running, onClear }: Props) {
	if (items.length === 0) return null;
	const done = items.filter((it) => it.status === "done").length;
	return (
		<section
			className={s.panel}
			aria-live="polite"
			aria-label="Загрузка файлов"
		>
			<header className={s.header}>
				<span>
					{running
						? `Загружаем файлы: ${done} из ${items.length}`
						: `Загружено ${done} из ${items.length}`}
				</span>
				{!running && (
					<button type="button" className={s.clear} onClick={onClear}>
						Скрыть
					</button>
				)}
			</header>
			<ul className={s.list}>
				{items.map((it) => (
					<li key={it.key} className={`${s.item} ${s[it.status] ?? ""}`}>
						<span className={s.name}>{it.name}</span>
						<span className={s.status}>
							{it.status === "uploading"
								? `${Math.round(it.progress * 100)}%`
								: it.status === "error"
									? it.error
									: STATUS[it.status]}
						</span>
						{it.status === "uploading" && (
							<span className={s.bar} aria-hidden="true">
								<span
									className={s.barFill}
									style={{ width: `${it.progress * 100}%` }}
								/>
							</span>
						)}
					</li>
				))}
			</ul>
		</section>
	);
}
