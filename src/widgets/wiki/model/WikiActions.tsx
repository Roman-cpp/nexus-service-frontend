import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import { useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	childrenMap,
	descendantsCount,
	isInside,
	pathLabel,
	useWikiMutations,
	type WikiNode,
} from "@/entities/wiki";
import { DeletePageDialog } from "@/features/wiki/delete-page";
import { MovePageDialog } from "@/features/wiki/move-page";
import { PageTitleDialog } from "@/features/wiki/name-page";
import { fieldViolations } from "@/shared/lib";

/**
 * Действия над страницами — из меню дерева и из шапки страницы. Окна живут
 * в одном месте, а не у каждого вызывающего: иначе два одинаковых окна
 * переименования разъехались бы в поведении.
 */
interface WikiActions {
	/** Вики, в которой открыты страницы: из неё строятся адреса. */
	wikiId: string;
	createPage: (parentId: string | null) => void;
	renamePage: (node: WikiNode) => void;
	movePage: (node: WikiNode) => void;
	deletePage: (node: WikiNode) => void;
	/** Сдвиг на одно место среди соседей: -1 — выше, 1 — ниже. */
	shiftPage: (node: WikiNode, delta: -1 | 1) => void;
	/** Можно ли сдвинуть — для доступности пунктов меню. */
	canShift: (node: WikiNode, delta: -1 | 1) => boolean;
}

const WikiActionsContext = createContext<WikiActions | null>(null);

export function useWikiActions(): WikiActions {
	const ctx = useContext(WikiActionsContext);
	if (!ctx) throw new Error("useWikiActions: нет WikiActionsProvider выше");
	return ctx;
}

type Dialog =
	| { kind: "create"; parentId: string | null }
	| { kind: "rename"; node: WikiNode }
	| { kind: "move"; node: WikiNode }
	| { kind: "delete"; node: WikiNode }
	| null;

interface Props {
	wikiId: string;
	nodes: WikiNode[];
	/** Открытая страница: если её удалили или убрали с веткой, уходим в корень. */
	activeId?: string;
	children: ReactNode;
}

export function WikiActionsProvider({
	wikiId,
	nodes,
	activeId,
	children,
}: Props) {
	const navigate = useNavigate();
	const mutations = useWikiMutations(wikiId);
	const [dialog, setDialog] = useState<Dialog>(null);
	const [titleError, setTitleError] = useState<string | undefined>();

	const close = () => {
		setDialog(null);
		setTitleError(undefined);
	};

	const siblingsOf = useCallback(
		(node: WikiNode) => childrenMap(nodes).get(node.parentId) ?? [],
		[nodes],
	);

	const actions = useMemo<WikiActions>(
		() => ({
			wikiId,
			createPage: (parentId) => setDialog({ kind: "create", parentId }),
			renamePage: (node) => setDialog({ kind: "rename", node }),
			movePage: (node) => setDialog({ kind: "move", node }),
			deletePage: (node) => setDialog({ kind: "delete", node }),
			canShift: (node, delta) => {
				const siblings = siblingsOf(node);
				const index = siblings.findIndex((n) => n.id === node.id);
				return index + delta >= 0 && index + delta < siblings.length;
			},
			shiftPage: (node, delta) => {
				const index = siblingsOf(node).findIndex((n) => n.id === node.id);
				mutations.movePage.mutate({
					id: node.id,
					dto: { parentId: node.parentId, position: index + delta },
				});
			},
		}),
		[wikiId, siblingsOf, mutations.movePage],
	);

	// Ошибку названия показываем у поля; прочие — тостом.
	const onTitleError = (err: unknown, fallback: string) => {
		const message = fieldViolations(err).title;
		if (message) setTitleError(message);
		else toast({ title: fallback, variant: "error" });
	};

	function submitTitle(title: string) {
		if (dialog?.kind === "create") {
			mutations.createPage.mutate(
				{ parentId: dialog.parentId, title },
				{
					onSuccess: (page) => {
						close();
						// новая страница пустая — сразу в правку
						navigate(`/wiki/${wikiId}/${page.id}`, { state: { edit: true } });
					},
					onError: (err) => onTitleError(err, "Не удалось создать страницу"),
				},
			);
		}
		if (dialog?.kind === "rename") {
			mutations.renamePage.mutate(
				{ id: dialog.node.id, title },
				{
					onSuccess: close,
					onError: (err) =>
						onTitleError(err, "Не удалось переименовать страницу"),
				},
			);
		}
	}

	const deleting = dialog?.kind === "delete" ? dialog.node : null;
	const moving = dialog?.kind === "move" ? dialog.node : null;

	return (
		<WikiActionsContext.Provider value={actions}>
			{children}

			<PageTitleDialog
				open={dialog?.kind === "create" || dialog?.kind === "rename"}
				mode={dialog?.kind === "rename" ? "rename" : "create"}
				initialTitle={dialog?.kind === "rename" ? dialog.node.title : ""}
				parentLabel={
					dialog?.kind === "create" && dialog.parentId
						? pathLabel(nodes, dialog.parentId)
						: undefined
				}
				isPending={
					mutations.createPage.isPending || mutations.renamePage.isPending
				}
				serverError={titleError}
				onSubmit={submitTitle}
				onClose={close}
			/>

			<MovePageDialog
				page={moving}
				nodes={nodes}
				isPending={mutations.movePage.isPending}
				onSubmit={(parentId, position) =>
					moving &&
					mutations.movePage.mutate(
						{ id: moving.id, dto: { parentId, position } },
						{ onSuccess: close },
					)
				}
				onClose={close}
			/>

			<DeletePageDialog
				page={deleting}
				descendants={deleting ? descendantsCount(nodes, deleting.id) : 0}
				isPending={mutations.deletePage.isPending}
				onConfirm={() =>
					deleting &&
					mutations.deletePage.mutate(
						{ id: deleting.id, recursive: true },
						{
							onSuccess: () => {
								close();
								if (activeId && isInside(nodes, activeId, deleting.id)) {
									navigate(`/wiki/${wikiId}`, { replace: true });
								}
							},
						},
					)
				}
				onClose={close}
			/>
		</WikiActionsContext.Provider>
	);
}
