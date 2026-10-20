import { useEffect, useState } from "react";
import type { WikiHeading } from "@/entities/wiki";
import s from "./WikiToc.module.css";

interface Props {
	headings: WikiHeading[];
	/** Переход по пункту — мобильное оглавление по нему сворачивается. */
	onNavigate?: () => void;
}

/**
 * Оглавление страницы. Текущий — последний заголовок, ушедший выше верхней
 * трети экрана: так подсветка меняется, когда раздел начинают читать, а не
 * когда его заголовок уже уехал за край.
 */
export function WikiToc({ headings, onNavigate }: Props) {
	const [activeId, setActiveId] = useState<string | null>(null);

	useEffect(() => {
		if (headings.length === 0) return;
		const elements = headings
			.map((h) => document.getElementById(h.id))
			.filter((el): el is HTMLElement => el !== null);

		// Прокручивается не окно, а колонка раскладки, поэтому смотрим на
		// положение заголовков, а не на scrollY: IntersectionObserver с
		// корнем-вьюпортом видит их и внутри прокручиваемого предка.
		const update = () => {
			const line = window.innerHeight / 3;
			let current: string | null = elements[0]?.id ?? null;
			for (const el of elements) {
				if (el.getBoundingClientRect().top <= line) current = el.id;
				else break;
			}
			setActiveId(current);
		};

		const observer = new IntersectionObserver(update, {
			rootMargin: "0px 0px -66% 0px",
		});
		for (const el of elements) observer.observe(el);
		update();
		return () => observer.disconnect();
	}, [headings]);

	if (headings.length === 0) return null;

	// уровни считаются от самого крупного заголовка статьи: если в тексте
	// нет h1, первый уровень — h2, а не отступ на пустом месте
	const top = Math.min(...headings.map((h) => h.level));

	return (
		<nav className={s.toc} aria-label="Содержание страницы">
			<div className={s.heading}>Содержание</div>
			<ul className={s.list}>
				{headings.map((h) => (
					<li key={h.id}>
						<a
							href={`#${h.id}`}
							className={`${s.link} ${h.id === activeId ? s.linkActive : ""}`}
							style={{ paddingLeft: 10 + (h.level - top) * 12 }}
							aria-current={h.id === activeId ? "location" : undefined}
							onClick={(e) => {
								e.preventDefault();
								document
									.getElementById(h.id)
									?.scrollIntoView({ behavior: "smooth", block: "start" });
								// якорь — в адрес, чтобы ссылкой на раздел можно было поделиться
								history.replaceState(history.state, "", `#${h.id}`);
								setActiveId(h.id);
								onNavigate?.();
							}}
						>
							{h.text}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
