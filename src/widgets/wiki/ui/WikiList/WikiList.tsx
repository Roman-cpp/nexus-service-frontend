import {
	anchorFromElement,
	anchorFromPointer,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { type MouseEvent, useRef, useState } from "react";
import { Link } from "react-router";
import type { Wiki } from "@/entities/wiki";
import { downloadWikiArchive } from "@/features/wiki/download-archive";
import { useWikiManage } from "../../model/WikiManage";
import s from "./WikiList.module.css";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

function pagesLabel(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	if (n === 0) return "Пока пусто";
	if (mod10 === 1 && mod100 !== 11) return `${n} страница`;
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${n} страницы`;
	}
	return `${n} страниц`;
}

// клик по этому — не «свободное место»: у карточек и кнопок свои действия
const INTERACTIVE = "a, button, li, input, textarea, select, [role='menu']";

/**
 * Все вики пользователя карточками. Создание, загрузка архива и «скачать
 * все» — в меню по клику (левому или правому) по свободному месту страницы.
 */
export function WikiList({ wikis }: { wikis: Wiki[] }) {
	const manage = useWikiManage();
	const [menu, setMenu] = useState<{
		wiki: Wiki;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [areaMenu, setAreaMenu] = useState<ContextMenuAnchor | null>(null);
	// меню закрывается на pointerdown, до click: левый клик, который его
	// закрыл, не должен тут же открыть его снова
	const menuWasOpen = useRef(false);

	function openAreaMenu(e: MouseEvent) {
		if (e.defaultPrevented) return;
		if ((e.target as Element).closest(INTERACTIVE)) return;
		if (e.type === "click") {
			if (menuWasOpen.current) return;
			// конец выделения текста мышью — тоже click
			if (window.getSelection()?.toString()) return;
		}
		e.preventDefault();
		setAreaMenu(anchorFromPointer(e));
	}

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: клик по свободному месту — то же меню, что и правый клик; своих действий у секции нет
		// biome-ignore lint/a11y/useKeyWithClickEvents: клавиатурного «свободного места» нет — фокус всегда на карточке или кнопке
		<section
			className={s.section}
			onPointerDownCapture={() => {
				menuWasOpen.current = areaMenu !== null || menu !== null;
			}}
			onClick={openAreaMenu}
			onContextMenu={openAreaMenu}
		>
			<header className={s.header}>
				<h1 className={s.title}>Вики</h1>
				<p className={s.subtitle}>
					У каждой вики своё дерево страниц и свой архив — в Obsidian она
					откроется отдельным хранилищем.
				</p>
			</header>

			{wikis.length === 0 ? (
				<div className={s.empty}>
					<p>
						Вики пока нет. Нажмите на свободное место, чтобы завести первую —
						например, «Работа» или «Дом», — или загрузить архив хранилища
						Obsidian.
					</p>
				</div>
			) : (
				<ul className={s.grid}>
					{wikis.map((wiki) => (
						<li key={wiki.id} className={s.card}>
							<Link to={`/wiki/${wiki.id}`} className={s.cardLink}>
								<span className={s.mark} aria-hidden="true">
									{[...wiki.name][0]?.toUpperCase()}
								</span>
								<span className={s.cardName}>{wiki.name}</span>
								{wiki.description && (
									<span className={s.cardDescription}>{wiki.description}</span>
								)}
								<span className={s.cardMeta}>
									{pagesLabel(wiki.pagesCount)} · с{" "}
									{dateFormat.format(new Date(wiki.createdAt))}
								</span>
							</Link>
							<button
								type="button"
								className={s.more}
								aria-label={`Действия: ${wiki.name}`}
								onClick={(e) =>
									setMenu({ wiki, anchor: anchorFromElement(e.currentTarget) })
								}
							>
								<svg viewBox="0 0 16 16" aria-hidden="true">
									<circle cx="3.5" cy="8" r="1.2" />
									<circle cx="8" cy="8" r="1.2" />
									<circle cx="12.5" cy="8" r="1.2" />
								</svg>
							</button>
						</li>
					))}
				</ul>
			)}

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={(open) => !open && setMenu(null)}
				label={menu?.wiki.name}
			>
				{menu && (
					<>
						<ContextMenu.Item onSelect={() => manage.editWiki(menu.wiki)}>
							Настройки
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() => manage.openAttachments(menu.wiki)}
						>
							Картинки…
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() => downloadWikiArchive(menu.wiki.id)}
						>
							Скачать архив
						</ContextMenu.Item>
						<ContextMenu.Item
							danger
							onSelect={() => manage.deleteWiki(menu.wiki)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<ContextMenu.Root
				open={areaMenu !== null}
				anchor={areaMenu}
				onOpenChange={(open) => !open && setAreaMenu(null)}
				label="Вики"
			>
				<ContextMenu.Item onSelect={manage.createWiki}>
					Новая вики
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={manage.importWiki}>
					Загрузить архив…
				</ContextMenu.Item>
				{wikis.length > 1 && (
					<ContextMenu.Item onSelect={() => downloadWikiArchive()}>
						Скачать все
					</ContextMenu.Item>
				)}
			</ContextMenu.Root>
		</section>
	);
}
