import {
	anchorFromElement,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ancestorsOf, childrenMap, type WikiNode } from "@/entities/wiki";
import { readCollapsed, writeCollapsed } from "../../lib/storage";
import { useWikiActions } from "../../model/WikiActions";
import s from "./WikiTree.module.css";

interface Props {
	nodes: WikiNode[];
	activeId?: string;
	/** Переход по странице — мобильная панель по нему закрывается. */
	onNavigate?: () => void;
}

/**
 * Дерево страниц. Свёрнутые ветки помнятся между заходами; ветка с открытой
 * страницей раскрывается сама, а строка открытой страницы прокручивается в
 * поле зрения.
 */
export function WikiTree({ nodes, activeId, onNavigate }: Props) {
	const actions = useWikiActions();
	const children = useMemo(() => childrenMap(nodes), [nodes]);
	const [collapsed, setCollapsed] = useState<Set<string>>(readCollapsed);
	const [menu, setMenu] = useState<{
		node: WikiNode;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const activeRef = useRef<HTMLAnchorElement>(null);

	const updateCollapsed = (next: Set<string>) => {
		setCollapsed(next);
		writeCollapsed(next);
	};

	// Открыли страницу внутри свёрнутой ветки (по ссылке, из крошек) — её
	// предки раскрываются, иначе строку открытой страницы не найти. Только
	// при смене страницы: свернуть ветку с открытой страницей руками можно.
	// biome-ignore lint/correctness/useExhaustiveDependencies: намеренно только на смену страницы
	useEffect(() => {
		if (!activeId) return;
		setCollapsed((prev) => {
			const hidden = ancestorsOf(nodes, activeId).filter((n) => prev.has(n.id));
			if (hidden.length === 0) return prev;
			const next = new Set(prev);
			for (const n of hidden) next.delete(n.id);
			writeCollapsed(next);
			return next;
		});
	}, [activeId]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: прокрутка — на смену открытой страницы
	useEffect(() => {
		activeRef.current?.scrollIntoView({ block: "nearest" });
	}, [activeId]);

	const toggle = (id: string) => {
		const next = new Set(collapsed);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		updateCollapsed(next);
	};

	const withChildren = nodes.filter((n) => children.has(n.id));
	const allCollapsed =
		withChildren.length > 0 && withChildren.every((n) => collapsed.has(n.id));

	const renderLevel = (parent: string | null, depth: number) => (
		<ul className={s.list}>
			{(children.get(parent) ?? []).map((node) => {
				const kids = children.has(node.id);
				const open = kids && !collapsed.has(node.id);
				const active = node.id === activeId;
				return (
					<li key={node.id}>
						<div
							className={`${s.row} ${active ? s.rowActive : ""}`}
							style={{ paddingLeft: 4 + depth * 14 }}
						>
							{kids ? (
								<button
									type="button"
									className={s.toggle}
									onClick={() => toggle(node.id)}
									aria-expanded={open}
									aria-label={`${open ? "Свернуть" : "Развернуть"}: ${node.title}`}
								>
									<svg
										viewBox="0 0 16 16"
										className={open ? s.chevronOpen : undefined}
										aria-hidden="true"
									>
										<path d="M6 4l4 4-4 4" />
									</svg>
								</button>
							) : (
								<span className={s.toggleSpacer} />
							)}
							<Link
								ref={active ? activeRef : undefined}
								to={`/wiki/${actions.wikiId}/${node.id}`}
								className={s.link}
								onClick={onNavigate}
								aria-current={active ? "page" : undefined}
							>
								{node.title}
							</Link>
							<button
								type="button"
								className={s.more}
								aria-label={`Действия: ${node.title}`}
								onClick={(e) =>
									setMenu({ node, anchor: anchorFromElement(e.currentTarget) })
								}
							>
								<svg viewBox="0 0 16 16" aria-hidden="true">
									<circle cx="3.5" cy="8" r="1.2" />
									<circle cx="8" cy="8" r="1.2" />
									<circle cx="12.5" cy="8" r="1.2" />
								</svg>
							</button>
						</div>
						{open && renderLevel(node.id, depth + 1)}
					</li>
				);
			})}
		</ul>
	);

	return (
		<nav className={s.tree} aria-label="Страницы вики">
			<div className={s.header}>
				<span className={s.heading}>Страницы</span>
				{withChildren.length > 0 && (
					<button
						type="button"
						className={s.headerBtn}
						onClick={() =>
							updateCollapsed(
								allCollapsed
									? new Set()
									: new Set(withChildren.map((n) => n.id)),
							)
						}
						title={allCollapsed ? "Развернуть всё" : "Свернуть всё"}
						aria-label={allCollapsed ? "Развернуть всё" : "Свернуть всё"}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							{allCollapsed ? (
								<path d="M5 6l3-3 3 3M5 10l3 3 3-3" />
							) : (
								<path d="M5 3l3 3 3-3M5 13l3-3 3 3" />
							)}
						</svg>
					</button>
				)}
				<button
					type="button"
					className={s.headerBtn}
					onClick={() => actions.createPage(null)}
					title="Новая страница в корне"
					aria-label="Новая страница в корне"
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M8 3.5v9M3.5 8h9" />
					</svg>
				</button>
			</div>

			{nodes.length > 0 ? (
				renderLevel(null, 0)
			) : (
				<p className={s.empty}>Страниц пока нет</p>
			)}

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={(open) => !open && setMenu(null)}
				label={menu?.node.title}
			>
				{menu && (
					<>
						<ContextMenu.Item onSelect={() => actions.createPage(menu.node.id)}>
							Новая вложенная
						</ContextMenu.Item>
						<ContextMenu.Item onSelect={() => actions.renamePage(menu.node)}>
							Переименовать
						</ContextMenu.Item>
						<ContextMenu.Item onSelect={() => actions.movePage(menu.node)}>
							Перенести…
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() => actions.shiftPage(menu.node, -1)}
							disabled={!actions.canShift(menu.node, -1)}
						>
							Выше
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() => actions.shiftPage(menu.node, 1)}
							disabled={!actions.canShift(menu.node, 1)}
						>
							Ниже
						</ContextMenu.Item>
						<ContextMenu.Item
							danger
							onSelect={() => actions.deletePage(menu.node)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>
		</nav>
	);
}
