import {
	anchorFromElement,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useWikis, type Wiki } from "@/entities/wiki";
import { downloadWikiArchive } from "@/features/wiki/download-archive";
import { useWikiManage } from "../../model/WikiManage";
import s from "./WikiSwitcher.module.css";

/**
 * Открытая вики над деревом: по нажатию — переход в другую вики и действия
 * над этой (настройки, архив, удаление).
 */
export function WikiSwitcher({ wiki }: { wiki: Wiki }) {
	const navigate = useNavigate();
	const manage = useWikiManage();
	const wikis = useWikis();
	const [anchor, setAnchor] = useState<ContextMenuAnchor | null>(null);

	const others = (wikis.data ?? []).filter((w) => w.id !== wiki.id);

	return (
		<>
			<button
				type="button"
				className={s.switcher}
				onClick={(e) => setAnchor(anchorFromElement(e.currentTarget))}
				aria-haspopup="menu"
			>
				<span className={s.mark} aria-hidden="true">
					{[...wiki.name][0]?.toUpperCase()}
				</span>
				<span className={s.name}>{wiki.name}</span>
				<svg viewBox="0 0 16 16" className={s.chevron} aria-hidden="true">
					<path d="M4.5 6.5L8 10l3.5-3.5" />
				</svg>
			</button>

			<ContextMenu.Root
				open={anchor !== null}
				anchor={anchor}
				onOpenChange={(open) => !open && setAnchor(null)}
				label={`Вики «${wiki.name}»`}
			>
				{others.map((w) => (
					<ContextMenu.Item
						key={w.id}
						onSelect={() => navigate(`/wiki/${w.id}`)}
					>
						{w.name}
					</ContextMenu.Item>
				))}
				<ContextMenu.Item onSelect={() => navigate("/wiki")}>
					Все вики
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={manage.createWiki}>
					Новая вики…
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={manage.importWiki}>
					Загрузить архив…
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={() => manage.editWiki(wiki)}>
					Настройки вики
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={() => manage.openAttachments(wiki)}>
					Картинки…
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={() => downloadWikiArchive(wiki.id)}>
					Скачать архив
				</ContextMenu.Item>
				<ContextMenu.Item danger onSelect={() => manage.deleteWiki(wiki)}>
					Удалить вики
				</ContextMenu.Item>
			</ContextMenu.Root>
		</>
	);
}
