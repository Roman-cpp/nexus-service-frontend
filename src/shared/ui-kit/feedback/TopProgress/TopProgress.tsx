import { useEffect, useRef, useState } from "react";
import s from "./TopProgress.module.css";

/** Короче этого загрузка полосу не показывает — чтобы не мигала. */
const SHOW_DELAY = 150;
/** Пока грузится, полоса ползёт к этой отметке, но не доходит до конца. */
const TRICKLE_LIMIT = 0.9;

type TopProgressProps = {
	active: boolean;
};

/**
 * Тонкая полоса прогресса у верхнего края окна. Реального процента загрузки
 * нет, поэтому она асимптотически ползёт к TRICKLE_LIMIT, а по окончании
 * добегает до конца и гаснет.
 */
export function TopProgress({ active }: TopProgressProps) {
	// null — полосы нет в DOM
	const [value, setValue] = useState<number | null>(null);
	const shownRef = useRef(false);

	useEffect(() => {
		if (active) {
			let current = 0.08;
			let trickle: number | undefined;
			const start = window.setTimeout(() => {
				shownRef.current = true;
				setValue(current);
				trickle = window.setInterval(() => {
					current += (TRICKLE_LIMIT - current) * 0.12;
					setValue(current);
				}, 300);
			}, SHOW_DELAY);

			return () => {
				window.clearTimeout(start);
				window.clearInterval(trickle);
			};
		}

		// Загрузка кончилась раньше, чем полоса успела показаться.
		if (!shownRef.current) return;
		shownRef.current = false;

		const finish = window.setTimeout(() => setValue(1));
		const hide = window.setTimeout(() => setValue(null), 500);

		return () => {
			window.clearTimeout(finish);
			window.clearTimeout(hide);
		};
	}, [active]);

	if (value === null) return null;

	return (
		<div
			className={`${s.root} ${value === 1 ? s.done : ""}`}
			role="progressbar"
			aria-label="Загрузка страницы"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(value * 100)}
		>
			<div className={s.bar} style={{ transform: `scaleX(${value})` }} />
		</div>
	);
}
