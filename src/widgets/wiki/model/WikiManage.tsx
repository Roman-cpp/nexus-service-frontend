import { isAxiosError } from "axios";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	useWikiListMutations,
	type Wiki,
	type WikiImportResult,
} from "@/entities/wiki";
import { WikiAttachmentsDialog } from "@/features/wiki/attachments";
import { DeleteWikiDialog } from "@/features/wiki/delete-wiki";
import { ImportWikiDialog } from "@/features/wiki/import-archive";
import { WikiFormDialog, type WikiFormValues } from "@/features/wiki/wiki-form";
import { fieldViolations } from "@/shared/lib";

/**
 * Действия над вики целиком — из списка вики и из переключателя внутри
 * вики. Окна живут в одном месте, как и у страниц (см. WikiActions).
 */
interface WikiManage {
	createWiki: () => void;
	editWiki: (wiki: Wiki) => void;
	deleteWiki: (wiki: Wiki) => void;
	/** Загрузка ZIP — новые вики из архива. */
	importWiki: () => void;
	/** Картинки вики: загрузить, переименовать, удалить. */
	openAttachments: (wiki: Wiki) => void;
}

const WikiManageContext = createContext<WikiManage | null>(null);

export function useWikiManage(): WikiManage {
	const ctx = useContext(WikiManageContext);
	if (!ctx) throw new Error("useWikiManage: нет WikiManageProvider выше");
	return ctx;
}

type Dialog =
	| { kind: "create" }
	| { kind: "edit"; wiki: Wiki }
	| { kind: "delete"; wiki: Wiki }
	| { kind: "import" }
	| { kind: "attachments"; wiki: Wiki }
	| null;

export function WikiManageProvider({ children }: { children: ReactNode }) {
	const navigate = useNavigate();
	const location = useLocation();
	const { createWiki, updateWiki, deleteWiki, importWiki } =
		useWikiListMutations();
	const [dialog, setDialog] = useState<Dialog>(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [imported, setImported] = useState<WikiImportResult | null>(null);

	const close = () => {
		setDialog(null);
		setErrors({});
		setImported(null);
	};

	const actions = useMemo<WikiManage>(
		() => ({
			createWiki: () => setDialog({ kind: "create" }),
			editWiki: (wiki) => setDialog({ kind: "edit", wiki }),
			deleteWiki: (wiki) => setDialog({ kind: "delete", wiki }),
			importWiki: () => setDialog({ kind: "import" }),
			openAttachments: (wiki) => setDialog({ kind: "attachments", wiki }),
		}),
		[],
	);

	const onFormError = (err: unknown) => {
		const fields = fieldViolations(err);
		setErrors(fields);
		if (Object.keys(fields).length === 0) {
			toast({ title: "Не удалось сохранить вики", variant: "error" });
		}
	};

	function submit(values: WikiFormValues) {
		if (dialog?.kind === "create") {
			createWiki.mutate(values, {
				onSuccess: (wiki) => {
					close();
					navigate(`/wiki/${wiki.id}`);
				},
				onError: onFormError,
			});
		}
		if (dialog?.kind === "edit") {
			updateWiki.mutate(
				{ id: dialog.wiki.id, dto: values },
				{ onSuccess: close, onError: onFormError },
			);
		}
	}

	function submitImport(file: File, name: string) {
		setErrors({});
		importWiki.mutate(
			{ file, name: name || undefined },
			{
				onSuccess: setImported,
				onError: (err) => {
					const fields = fieldViolations(err);
					if (isAxiosError(err) && err.response?.status === 413) {
						fields.file = "Архив больше 64 МБ";
					}
					setErrors(fields);
					if (Object.keys(fields).length === 0) {
						toast({ title: "Не удалось загрузить архив", variant: "error" });
					}
				},
			},
		);
	}

	const deleting = dialog?.kind === "delete" ? dialog.wiki : null;

	return (
		<WikiManageContext.Provider value={actions}>
			{children}

			<WikiFormDialog
				open={dialog?.kind === "create" || dialog?.kind === "edit"}
				wiki={dialog?.kind === "edit" ? dialog.wiki : null}
				isPending={createWiki.isPending || updateWiki.isPending}
				serverErrors={errors}
				onSubmit={submit}
				onClose={close}
			/>

			<ImportWikiDialog
				open={dialog?.kind === "import"}
				isPending={importWiki.isPending}
				result={imported}
				serverErrors={errors}
				onSubmit={submitImport}
				onOpenWiki={(wikiId) => {
					close();
					navigate(`/wiki/${wikiId}`);
				}}
				onClose={close}
			/>

			<WikiAttachmentsDialog
				wiki={dialog?.kind === "attachments" ? dialog.wiki : null}
				onClose={close}
			/>

			<DeleteWikiDialog
				wiki={deleting}
				isPending={deleteWiki.isPending}
				onConfirm={() =>
					deleting &&
					deleteWiki.mutate(deleting.id, {
						onSuccess: () => {
							close();
							toast({ title: "Вики удалена", variant: "success" });
							// удалили ту, что открыта, — уходим к списку
							if (location.pathname.startsWith(`/wiki/${deleting.id}`)) {
								navigate("/wiki", { replace: true });
							}
						},
					})
				}
				onClose={close}
			/>
		</WikiManageContext.Provider>
	);
}
