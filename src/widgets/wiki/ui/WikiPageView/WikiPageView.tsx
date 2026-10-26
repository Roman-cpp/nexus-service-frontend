import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import type { MarkdownEditorHandle } from "@roman-cpp/nexus-ui-kit/markdown";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useLocation, useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	ancestorsOf,
	attachmentEmbed,
	findAttachment,
	formatFileSize,
	isNotFound,
	isVersionConflict,
	MAX_WIKI_ATTACHMENT_SIZE,
	pastedFileName,
	readingOrder,
	useWikiAttachmentMutations,
	useWikiAttachments,
	useWikiMutations,
	useWikiPage,
	WIKI_ATTACHMENT_ACCEPT,
	type Wiki,
	WikiArticle,
	type WikiHeading,
	type WikiNode,
	type WikiPage,
	wikiAttachmentUrl,
} from "@/entities/wiki";
import {
	uploadErrorText,
	WikiAttachmentsDialog,
} from "@/features/wiki/attachments";
import { WikiEditor } from "@/features/wiki/edit-page";
import { copyToClipboard, fieldViolations } from "@/shared/lib";
import { writeLastPage } from "../../lib/storage";
import { useWikiActions } from "../../model/WikiActions";
import { WikiToc } from "../WikiToc";
import s from "./WikiPageView.module.css";

interface Props {
	wiki: Wiki;
	pageId: string;
	nodes: WikiNode[];
}

/** Страница вики: чтение по умолчанию, правка — по кнопке. */
export function WikiPageView({ wiki, pageId, nodes }: Props) {
	const page = useWikiPage(wiki.id, pageId);

	if (page.isPending) return <div className={s.state}>Загрузка…</div>;
	if (page.isError) {
		return (
			<div className={s.state}>
				{isNotFound(page.error)
					? "Страница не найдена — возможно, её удалили."
					: "Не удалось загрузить страницу"}
				<Link to={`/wiki/${wiki.id}`} className={s.stateLink}>
					К вики «{wiki.name}»
				</Link>
			</div>
		);
	}
	// key: другая страница — свежий черновик и оглавление
	return (
		<PageContent
			key={page.data.id}
			wiki={wiki}
			page={page.data}
			nodes={nodes}
			refetch={async () => (await page.refetch()).data}
		/>
	);
}

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
});

function PageContent({
	wiki,
	page,
	nodes,
	refetch,
}: {
	wiki: Wiki;
	page: WikiPage;
	nodes: WikiNode[];
	refetch: () => Promise<WikiPage | undefined>;
}) {
	const location = useLocation();
	const navigate = useNavigate();
	const actions = useWikiActions();
	const { updatePage } = useWikiMutations(wiki.id);
	const attachments = useWikiAttachments(wiki.id);
	const { uploadAttachment } = useWikiAttachmentMutations(wiki.id);
	const editorRef = useRef<MarkdownEditorHandle>(null);
	const [attachmentsOpen, setAttachmentsOpen] = useState(false);

	// ![[схема.png]] и ![](_attachments/схема.png) — картинка этой вики
	const resolveImage = useCallback(
		(target: string) => {
			const found = findAttachment(attachments.data, target);
			return found ? wikiAttachmentUrl(wiki.id, found.id) : null;
		},
		[attachments.data, wiki.id],
	);

	// [[Страница]] и [[Раздел/Страница]] — по названию, без учёта регистра,
	// как в Obsidian; путь сверяется по последнему сегменту
	const resolvePage = useCallback(
		(target: string) => {
			const title = target.split("/").pop()?.trim().toLowerCase();
			const found = nodes.find((n) => n.title.toLowerCase() === title);
			return found ? `/wiki/${wiki.id}/${found.id}` : null;
		},
		[nodes, wiki.id],
	);

	const uploadFile = async (file: File) => {
		const saved = await uploadAttachment.mutateAsync(pastedFileName(file));
		return attachmentEmbed(saved.name);
	};

	const embedSuggestions = (query: string) => {
		const q = query.trim().toLowerCase();
		return (attachments.data ?? [])
			.filter((a) => a.name.toLowerCase().includes(q))
			.slice(0, 50)
			.map((a) => ({
				label: a.name,
				insert: a.name,
				detail: formatFileSize(a.size),
			}));
	};

	// Новую страницу открывают сразу в правке: она пустая, читать нечего.
	const [editing, setEditing] = useState<boolean>(
		() => (location.state as { edit?: boolean } | null)?.edit === true,
	);
	// Текст, с которого начали правку: по нему видно, менял ли страницу кто-то
	// ещё, пока её правили здесь.
	const [base, setBase] = useState(page.content);
	const [draft, setDraft] = useState(page.content);
	const [conflict, setConflict] = useState(false);
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [headings, setHeadings] = useState<WikiHeading[]>([]);
	const [menu, setMenu] = useState<ContextMenuAnchor | null>(null);
	const [tocOpen, setTocOpen] = useState(false);

	const dirty = editing && draft !== base;

	const node = nodes.find((n) => n.id === page.id) ?? page;
	const crumbs = useMemo(() => ancestorsOf(nodes, page.id), [nodes, page.id]);
	const order = useMemo(() => readingOrder(nodes), [nodes]);
	const index = order.findIndex((n) => n.id === page.id);
	const prev = index > 0 ? order[index - 1] : null;
	const next = index >= 0 && index < order.length - 1 ? order[index + 1] : null;

	useEffect(() => writeLastPage(wiki.id, page.id), [wiki.id, page.id]);

	// флаг «сразу в правку» — одноразовый: после обновления страницы или
	// возврата назад она должна открыться на чтение
	useEffect(() => {
		if ((location.state as { edit?: boolean } | null)?.edit) {
			navigate(location.pathname, { replace: true, state: null });
		}
	}, [location, navigate]);

	// к якорю из адреса — когда статья уже нарисована и заголовки есть
	useEffect(() => {
		if (!location.hash || headings.length === 0) return;
		document
			.getElementById(decodeURIComponent(location.hash.slice(1)))
			?.scrollIntoView({ block: "start" });
	}, [headings, location.hash]);

	const startEditing = () => {
		setBase(page.content);
		setDraft(page.content);
		setConflict(false);
		setEditing(true);
	};

	const stopEditing = () => {
		setEditing(false);
		setConflict(false);
		setConfirmCancel(false);
	};

	const save = () => {
		if (!dirty) {
			stopEditing();
			return;
		}
		// Кеш страницы мог обновиться, пока её правили (вернулись во вкладку —
		// запрос перечитал её). Другой текст в кеше — значит, её изменили
		// где-то ещё, и сохранять поверх нельзя. Другое название — нет:
		// переименование текст не трогает, и версия берётся свежая.
		if (page.content !== base) {
			setConflict(true);
			return;
		}
		const send = (version: number, retried: boolean) =>
			updatePage.mutate(
				{ id: page.id, dto: { version, content: draft } },
				{
					onSuccess: (saved) => {
						setBase(saved.content);
						stopEditing();
					},
					onError: async (err) => {
						if (!isVersionConflict(err)) {
							toast({
								title: fieldViolations(err).content ?? "Не удалось сохранить",
								variant: "error",
							});
							return;
						}
						// Версия ушла вперёд. Если текст на сервере тот же, с которого
						// начали, — меняли только название, и правку можно отправить
						// заново со свежей версией. Иначе это настоящий конфликт.
						const fresh = retried ? undefined : await refetch();
						if (fresh && fresh.content === base) send(fresh.version, true);
						else setConflict(true);
					},
				},
			);
		send(page.version, false);
	};

	// Ctrl/Cmd+S — сохранить, как в любом редакторе. Слушатель один на время
	// правки, а save берётся свежий через ref: иначе он видел бы черновик на
	// момент подписки.
	const saveRef = useRef(save);
	saveRef.current = save;
	useEffect(() => {
		if (!editing) return;
		const onKey = (e: KeyboardEvent) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
				e.preventDefault();
				saveRef.current();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [editing]);

	// Несохранённый текст не теряется молча: ни при уходе со страницы внутри
	// приложения, ни при закрытии вкладки.
	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			dirty && currentLocation.pathname !== nextLocation.pathname,
	);
	useEffect(() => {
		if (!dirty) return;
		const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", onUnload);
		return () => window.removeEventListener("beforeunload", onUnload);
	}, [dirty]);

	// После 409 кеш ещё старый — свежую версию нужно перечитать.
	const takeFresh = async () => {
		const fresh = await refetch();
		if (!fresh) {
			toast({ title: "Не удалось загрузить страницу", variant: "error" });
			return;
		}
		setBase(fresh.content);
		setDraft(fresh.content);
		setConflict(false);
	};

	const copyDraft = async () => {
		const ok = await copyToClipboard(draft);
		toast({
			title: ok ? "Текст скопирован" : "Не удалось скопировать",
			variant: ok ? "success" : "error",
		});
	};

	// у пустой страницы статьи нет — и оглавлению брать заголовки неоткуда
	useEffect(() => {
		if (!page.content.trim()) setHeadings([]);
	}, [page.content]);

	const updatedAt = dateFormat.format(new Date(page.updatedAt));

	return (
		// data-wiki-editing: по нему раскладка страницы (WikiPage) растягивает
		// колонку до низа окна
		<div
			className={`${s.root} ${editing ? s.rootEditing : ""}`}
			data-wiki-editing={editing || undefined}
		>
			<div className={`${s.columns} ${editing ? s.columnsEditing : ""}`}>
				<article className={s.main}>
					<nav className={s.crumbs} aria-label="Путь к странице">
						<Link to={`/wiki/${wiki.id}`}>{wiki.name}</Link>
						{crumbs.map((c) => (
							<span key={c.id} className={s.crumb}>
								<span className={s.crumbSep} aria-hidden="true">
									/
								</span>
								<Link to={`/wiki/${wiki.id}/${c.id}`}>{c.title}</Link>
							</span>
						))}
					</nav>

					<header className={s.header}>
						<h1 className={s.title}>{page.title}</h1>
						<div className={s.actions}>
							{editing ? (
								<>
									<button
										type="button"
										className={s.btn}
										onClick={() => setAttachmentsOpen(true)}
										title="Загрузить картинку или вставить уже загруженную"
									>
										Картинки
									</button>
									<button
										type="button"
										className={s.btn}
										onClick={() =>
											dirty ? setConfirmCancel(true) : stopEditing()
										}
										disabled={updatePage.isPending}
									>
										Отмена
									</button>
									<button
										type="button"
										className={`${s.btn} ${s.btnPrimary}`}
										onClick={save}
										disabled={updatePage.isPending}
										title="Ctrl+S"
									>
										{updatePage.isPending ? "Сохраняем…" : "Сохранить"}
									</button>
								</>
							) : (
								<>
									<button
										type="button"
										className={s.btn}
										onClick={startEditing}
									>
										Редактировать
									</button>
									<button
										type="button"
										className={s.iconBtn}
										aria-label="Действия со страницей"
										onClick={(e) => setMenu(anchorFromElement(e.currentTarget))}
									>
										<svg viewBox="0 0 16 16" aria-hidden="true">
											<circle cx="3.5" cy="8" r="1.2" />
											<circle cx="8" cy="8" r="1.2" />
											<circle cx="12.5" cy="8" r="1.2" />
										</svg>
									</button>
								</>
							)}
						</div>
					</header>
					<p className={s.meta}>Изменена {updatedAt}</p>

					{conflict && (
						<div className={s.conflict} role="alert">
							<p>
								Страницу изменили в другом месте, пока вы её правили. Ваш текст
								не сохранён — скопируйте его, чтобы не потерять, и возьмите
								свежую версию.
							</p>
							<div className={s.conflictActions}>
								<button type="button" className={s.btn} onClick={copyDraft}>
									Скопировать мой текст
								</button>
								<button type="button" className={s.btn} onClick={takeFresh}>
									Взять свежую версию
								</button>
							</div>
						</div>
					)}

					{!editing && headings.length > 0 && (
						<details
							className={s.tocInline}
							open={tocOpen}
							onToggle={(e) => setTocOpen(e.currentTarget.open)}
						>
							<summary>Содержание</summary>
							<WikiToc
								headings={headings}
								onNavigate={() => setTocOpen(false)}
							/>
						</details>
					)}

					{editing ? (
						<div className={s.editorBox}>
							<WikiEditor
								ref={editorRef}
								value={draft}
								onChange={setDraft}
								height="fill"
								onUploadFile={uploadFile}
								onUploadError={(_, err) =>
									toast({ title: uploadErrorText(err), variant: "error" })
								}
								acceptFiles={WIKI_ATTACHMENT_ACCEPT}
								maxFileSize={MAX_WIKI_ATTACHMENT_SIZE}
								embedSuggestions={embedSuggestions}
								resolveImage={resolveImage}
							/>
						</div>
					) : page.content.trim() ? (
						<WikiArticle
							content={page.content}
							onHeadings={setHeadings}
							resolveImage={resolveImage}
							resolvePage={resolvePage}
						/>
					) : (
						<div className={s.empty}>
							<p>Страница пока пустая.</p>
							<button
								type="button"
								className={`${s.btn} ${s.btnPrimary}`}
								onClick={startEditing}
							>
								Начать писать
							</button>
						</div>
					)}

					{!editing && (prev || next) && (
						<nav className={s.pager} aria-label="Соседние страницы">
							{prev ? (
								<Link
									to={`/wiki/${wiki.id}/${prev.id}`}
									className={s.pagerLink}
								>
									<span className={s.pagerHint}>← Назад</span>
									{prev.title}
								</Link>
							) : (
								<span />
							)}
							{next && (
								<Link
									to={`/wiki/${wiki.id}/${next.id}`}
									className={`${s.pagerLink} ${s.pagerNext}`}
								>
									<span className={s.pagerHint}>Дальше →</span>
									{next.title}
								</Link>
							)}
						</nav>
					)}
				</article>

				{!editing && headings.length > 0 && (
					<aside className={s.tocColumn}>
						<WikiToc headings={headings} />
					</aside>
				)}
			</div>

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu}
				onOpenChange={(open) => !open && setMenu(null)}
				label={page.title}
			>
				<ContextMenu.Item onSelect={() => actions.createPage(page.id)}>
					Новая вложенная
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={() => actions.renamePage(node)}>
					Переименовать
				</ContextMenu.Item>
				<ContextMenu.Item onSelect={() => actions.movePage(node)}>
					Перенести…
				</ContextMenu.Item>
				<ContextMenu.Item danger onSelect={() => actions.deletePage(node)}>
					Удалить
				</ContextMenu.Item>
			</ContextMenu.Root>

			<WikiAttachmentsDialog
				wiki={attachmentsOpen ? wiki : null}
				onInsert={(text) => {
					editorRef.current?.insertText(text);
					editorRef.current?.focus();
				}}
				onClose={() => setAttachmentsOpen(false)}
			/>

			<ConfirmDialog
				open={confirmCancel}
				title="Выйти без сохранения?"
				description="Изменения в тексте страницы пропадут."
				confirmLabel="Выйти"
				cancelLabel="Остаться"
				onConfirm={stopEditing}
				onCancel={() => setConfirmCancel(false)}
			/>

			<ConfirmDialog
				open={blocker.state === "blocked"}
				title="Уйти без сохранения?"
				description="Изменения в тексте страницы пропадут."
				confirmLabel="Уйти"
				cancelLabel="Остаться"
				onConfirm={() => blocker.proceed?.()}
				onCancel={() => blocker.reset?.()}
			/>
		</div>
	);
}
