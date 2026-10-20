import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import {
	isNotFound,
	readingOrder,
	useWiki,
	useWikiTree,
	type Wiki,
	type WikiNode,
} from "@/entities/wiki";
import { DownloadWikiButton } from "@/features/wiki/download-archive";
import {
	readLastPage,
	useWikiActions,
	WikiActionsProvider,
	WikiManageProvider,
	WikiPageView,
	WikiSwitcher,
	WikiTree,
} from "@/widgets/wiki";
import s from "./WikiPage.module.css";

/**
 * Одна вики: дерево страниц слева, страница справа. /wiki/:wikiId без
 * страницы открывает последнюю прочитанную в этой вики (или первую по
 * порядку).
 */
export function WikiPage() {
	const { wikiId = "", pageId } = useParams();
	return (
		<WikiManageProvider>
			{/* key: другая вики — свежее состояние раскладки и перенаправления */}
			<WikiScreen key={wikiId} wikiId={wikiId} pageId={pageId} />
		</WikiManageProvider>
	);
}

function WikiScreen({ wikiId, pageId }: { wikiId: string; pageId?: string }) {
	const wiki = useWiki(wikiId);
	const tree = useWikiTree(wikiId);
	const id = pageId;
	// Пустая при открытии вики, в которой только что создали первую
	// страницу, не перенаправляет сама: туда — с флагом «сразу в правку» —
	// ведёт создание, а перенаправление без флага его бы перебило.
	const startedEmpty = useRef<boolean | null>(null);
	if (tree.data && startedEmpty.current === null) {
		startedEmpty.current = tree.data.length === 0;
	}

	if (wiki.isError || tree.isError) {
		return (
			<div className={s.state}>
				{isNotFound(wiki.error) || isNotFound(tree.error)
					? "Вики не найдена — возможно, её удалили."
					: "Не удалось загрузить вики"}
				<Link to="/wiki" className={s.stateLink}>
					Все вики
				</Link>
			</div>
		);
	}
	if (wiki.isPending || tree.isPending) {
		return <div className={s.state}>Загрузка…</div>;
	}

	const nodes = tree.data;
	if (!id && nodes.length > 0 && !startedEmpty.current) {
		const last = readLastPage(wikiId);
		const target = nodes.some((n) => n.id === last)
			? last
			: readingOrder(nodes)[0].id;
		return <Navigate to={`/wiki/${wikiId}/${target}`} replace />;
	}

	return (
		<WikiActionsProvider wikiId={wikiId} nodes={nodes} activeId={id}>
			{id ? (
				<WikiLayout wiki={wiki.data} nodes={nodes} pageId={id} />
			) : (
				<WikiEmpty wiki={wiki.data} />
			)}
		</WikiActionsProvider>
	);
}

function WikiLayout({
	wiki,
	nodes,
	pageId,
}: {
	wiki: Wiki;
	nodes: WikiNode[];
	pageId: string;
}) {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const location = useLocation();

	// переход на другую страницу закрывает мобильную панель
	// biome-ignore lint/correctness/useExhaustiveDependencies: только на смену адреса
	useEffect(() => setDrawerOpen(false), [location.pathname]);

	const sidebar = (
		<>
			<WikiSwitcher wiki={wiki} />
			<WikiTree
				nodes={nodes}
				activeId={pageId}
				onNavigate={() => setDrawerOpen(false)}
			/>
			<div className={s.treeFooter}>
				<DownloadWikiButton
					wikiId={wiki.id}
					className={s.downloadBtn}
					title="Вики ZIP-архивом — откроется в Obsidian как хранилище"
				>
					Скачать вики (.zip)
				</DownloadWikiButton>
			</div>
		</>
	);

	return (
		<div className={s.root}>
			<div className={s.layout}>
				<aside className={s.treeColumn}>{sidebar}</aside>

				<div className={s.pageColumn}>
					<div className={s.mobileBar}>
						<button
							type="button"
							className={s.mobileBtn}
							onClick={() => setDrawerOpen(true)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M2.5 4h11M2.5 8h11M2.5 12h7" />
							</svg>
							Страницы
						</button>
					</div>
					<WikiPageView wiki={wiki} pageId={pageId} nodes={nodes} />
				</div>
			</div>

			{drawerOpen && (
				<>
					<button
						type="button"
						className={s.overlay}
						aria-label="Закрыть список страниц"
						onClick={() => setDrawerOpen(false)}
					/>
					<div className={s.drawer} role="dialog" aria-label="Страницы вики">
						{sidebar}
					</div>
				</>
			)}
		</div>
	);
}

function WikiEmpty({ wiki }: { wiki: Wiki }) {
	const actions = useWikiActions();
	return (
		<div className={s.empty}>
			<div className={s.emptySwitcher}>
				<WikiSwitcher wiki={wiki} />
			</div>
			<svg viewBox="0 0 24 24" aria-hidden="true" className={s.emptyIcon}>
				<path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5z" />
				<path d="M20 5.5A1.5 1.5 0 0018.5 4H13v16h5.5a1.5 1.5 0 001.5-1.5z" />
			</svg>
			<h1 className={s.emptyTitle}>В «{wiki.name}» пока пусто</h1>
			<p className={s.emptyText}>
				{wiki.description ||
					"Страницы пишутся в Markdown и складываются деревом. Вики можно скачать архивом и открыть в Obsidian."}
			</p>
			<button
				type="button"
				className={s.primaryBtn}
				onClick={() => actions.createPage(null)}
			>
				Создать первую страницу
			</button>
		</div>
	);
}
