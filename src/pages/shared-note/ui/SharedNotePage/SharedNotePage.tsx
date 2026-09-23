import { Markdown } from "@roman-cpp/nexus-ui-kit/markdown";
import { Suspense, useEffect } from "react";
import { useParams } from "react-router";
import { usePublicNote } from "@/entities/note";
import s from "./SharedNotePage.module.css";

const UNTITLED = "Без названия";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

function NoteGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3.5 2.5h6L12.5 5.5v8h-9z" />
			<path d="M9.5 2.5v3h3" />
			<path d="M5.5 8.5h5M5.5 11h3" />
		</svg>
	);
}

/**
 * Заметка, открытая по публичной ссылке.
 *
 * Живёт вне Layout и без authLoader: сюда приходит получатель, у которого
 * аккаунта может не быть вовсе. Отсюда же отсутствие навигации внутрь
 * приложения — показывать гостю сайдбар с чужими разделами незачем.
 */
export function SharedNotePage() {
	const { token = "" } = useParams();
	const { note, isLoading, isError } = usePublicNote(token);

	useEffect(() => {
		// Ссылку держат открытой во вкладке — по заголовку её и находят.
		if (note) document.title = note.title.trim() || UNTITLED;
	}, [note]);

	useEffect(() => {
		// Страницу рассылают в мессенджерах, оттуда её подхватывают краулеры.
		// «Публичная» тут значит «доступна по ссылке», а не «ищется в поиске»;
		// тот же заголовок сервис ставит и на сам API-ответ.
		const meta = document.createElement("meta");
		meta.name = "robots";
		meta.content = "noindex, nofollow";
		document.head.appendChild(meta);

		return () => meta.remove();
	}, []);

	if (isLoading) {
		return (
			<div className={s.root}>
				<div className={s.state}>Загрузка…</div>
			</div>
		);
	}

	// Несуществующий токен, отозванный доступ и удалённая заметка приходят
	// одинаковым 404 — различать их тут нечем, да и незачем.
	if (isError || !note) {
		return (
			<div className={s.root}>
				<div className={s.state}>
					<span className={s.stateIcon}>
						<NoteGlyph />
					</span>
					<h1 className={s.stateTitle}>Ссылка недействительна</h1>
					<p className={s.stateText}>
						Заметки по этой ссылке нет: автор мог отозвать доступ или удалить
						её.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className={s.root}>
			<article className={s.page}>
				<header className={s.header}>
					<h1 className={s.title}>{note.title.trim() || UNTITLED}</h1>
					<time className={s.date} dateTime={note.updatedAt}>
						Изменена {dateFormatter.format(new Date(note.updatedAt))}
					</time>
				</header>

				{note.content.trim() ? (
					/* Markdown приостанавливается на первом рендере: подсветка кода
					   грузит Shiki через use(). Без своей границы падение уходило бы
					   в ближайшую вверх по дереву, а над публичной страницей её нет. */
					<div className={s.content}>
						<Suspense fallback={<p className={s.empty}>Загрузка…</p>}>
							<Markdown content={note.content} />
						</Suspense>
					</div>
				) : (
					<p className={s.empty}>Заметка пустая.</p>
				)}
			</article>
		</div>
	);
}
