import {
	anchorFromElement,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { Link } from "react-router";
import type { Wiki } from "@/entities/wiki";
import {
	DownloadWikiButton,
	downloadWikiArchive,
} from "@/features/wiki/download-archive";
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

/** Все вики пользователя карточками. */
export function WikiList({ wikis }: { wikis: Wiki[] }) {
	const manage = useWikiManage();
	const [menu, setMenu] = useState<{
		wiki: Wiki;
		anchor: ContextMenuAnchor;
	} | null>(null);

	return (
		<section className={s.section}>
			<header className={s.header}>
				<div>
					<h1 className={s.title}>Вики</h1>
					<p className={s.subtitle}>
						У каждой вики своё дерево страниц и свой архив — в Obsidian она
						откроется отдельным хранилищем.
					</p>
				</div>
				<div className={s.headerActions}>
					{wikis.length > 1 && (
						<DownloadWikiButton
							className={s.btn}
							title="Все вики одним ZIP, папка на каждую"
						>
							Скачать все
						</DownloadWikiButton>
					)}
					<button type="button" className={s.btn} onClick={manage.importWiki}>
						Загрузить архив
					</button>
					<button
						type="button"
						className={`${s.btn} ${s.btnPrimary}`}
						onClick={manage.createWiki}
					>
						Новая вики
					</button>
				</div>
			</header>

			{wikis.length === 0 ? (
				<div className={s.empty}>
					<p>
						Вики пока нет. Заведите первую — например, «Работа» или «Дом», — или
						загрузите архив хранилища Obsidian.
					</p>
					<div className={s.emptyActions}>
						<button type="button" className={s.btn} onClick={manage.importWiki}>
							Загрузить архив
						</button>
						<button
							type="button"
							className={`${s.btn} ${s.btnPrimary}`}
							onClick={manage.createWiki}
						>
							Создать вики
						</button>
					</div>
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
		</section>
	);
}
