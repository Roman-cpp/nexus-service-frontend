import s from "./PageLoader.module.css";

/**
 * Полноэкранный лоадер: пока роутер ждёт loader'ы и ленивые чанки при первом
 * заходе (HydrateFallback). Появляется с задержкой — быстрая загрузка
 * проскакивает без мигания.
 */
export function PageLoader() {
	return (
		<div className={s.root} role="status" aria-live="polite">
			<span className={s.spinner} aria-hidden="true" />
			<span className={s.label}>Загрузка…</span>
		</div>
	);
}
