import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { type DragEvent, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "@/core/toast";
import {
	attachmentEmbed,
	formatFileSize,
	getWikiAttachmentUsageApi,
	MAX_WIKI_ATTACHMENT_SIZE,
	useWikiAttachmentMutations,
	useWikiAttachments,
	useWikiAttachmentsQuota,
	WIKI_ATTACHMENT_ACCEPT,
	type Wiki,
	type WikiAttachment,
	type WikiPageRef,
	wikiAttachmentUrl,
} from "@/entities/wiki";
import { copyToClipboard, fieldViolations } from "@/shared/lib";
import { uploadErrorText } from "../../lib/uploadError";
import s from "./WikiAttachmentsDialog.module.css";

interface Props {
	/** null — окно закрыто */
	wiki: Wiki | null;
	/**
	 * Вставить ссылку на картинку в открытый редактор. Без него у картинок
	 * нет кнопки «Вставить» — только «Скопировать ссылку».
	 */
	onInsert?: (text: string) => void;
	onClose: () => void;
}

/**
 * Картинки одной вики: загрузка, ссылка для страницы, переименование и
 * удаление. Перед переименованием и удалением окно спрашивает сервер, какие
 * страницы ссылаются на картинку, и предупреждает: ссылки по старому имени
 * перестанут показывать её, а переписывать их сервер не станет.
 */
export function WikiAttachmentsDialog({ wiki, ...rest }: Props) {
	if (!wiki) return null;
	return <AttachmentsDialog key={wiki.id} wiki={wiki} {...rest} />;
}

/** Ожидающее подтверждения действие и страницы, которые оно заденет. */
type Pending =
	| {
			kind: "rename";
			attachment: WikiAttachment;
			name: string;
			refs: WikiPageRef[];
	  }
	| { kind: "delete"; attachment: WikiAttachment; refs: WikiPageRef[] };

function AttachmentsDialog({
	wiki,
	onInsert,
	onClose,
}: Omit<Props, "wiki"> & { wiki: Wiki }) {
	const attachments = useWikiAttachments(wiki.id);
	const quota = useWikiAttachmentsQuota();
	const { uploadAttachment, renameAttachment, deleteAttachment } =
		useWikiAttachmentMutations(wiki.id);

	const inputRef = useRef<HTMLInputElement>(null);
	const [dragOver, setDragOver] = useState(false);
	const [uploading, setUploading] = useState(0);
	const [editing, setEditing] = useState<{ id: string; name: string } | null>(
		null,
	);
	const [renameError, setRenameError] = useState<string | null>(null);
	const [pending, setPending] = useState<Pending | null>(null);
	const [checking, setChecking] = useState(false);

	const busy =
		checking || renameAttachment.isPending || deleteAttachment.isPending;

	async function upload(files: readonly File[]) {
		for (const file of files) {
			if (file.size > MAX_WIKI_ATTACHMENT_SIZE) {
				toast({ title: `«${file.name}» больше 10 МБ`, variant: "error" });
				continue;
			}
			setUploading((n) => n + 1);
			try {
				const saved = await uploadAttachment.mutateAsync(file);
				if (saved.name !== file.name) {
					toast({
						title: `Загружено как «${saved.name}»`,
						description: "Имя было занято или с недопустимыми символами",
						variant: "info",
					});
				}
			} catch (err) {
				toast({ title: uploadErrorText(err), variant: "error" });
			} finally {
				setUploading((n) => n - 1);
			}
		}
	}

	const onDrop = (e: DragEvent) => {
		e.preventDefault();
		setDragOver(false);
		upload([...e.dataTransfer.files]);
	};

	/** Страницы, которые ссылаются на картинку, — перед правкой и удалением. */
	async function usage(
		attachment: WikiAttachment,
	): Promise<WikiPageRef[] | null> {
		setChecking(true);
		try {
			return await getWikiAttachmentUsageApi(wiki.id, attachment.id);
		} catch {
			toast({
				title: "Не удалось проверить, где используется картинка",
				variant: "error",
			});
			return null;
		} finally {
			setChecking(false);
		}
	}

	async function askRename(attachment: WikiAttachment, name: string) {
		const next = name.trim();
		if (!next || next === attachment.name) {
			setEditing(null);
			return;
		}
		const refs = await usage(attachment);
		if (!refs) return;
		if (refs.length === 0) {
			doRename(attachment, next);
			return;
		}
		setPending({ kind: "rename", attachment, name: next, refs });
	}

	function doRename(attachment: WikiAttachment, name: string) {
		setRenameError(null);
		renameAttachment.mutate(
			{ id: attachment.id, name },
			{
				onSuccess: () => {
					setEditing(null);
					setPending(null);
				},
				onError: (err) => {
					setPending(null);
					const field = fieldViolations(err).name;
					setRenameError(field ?? "Не удалось переименовать");
				},
			},
		);
	}

	async function askDelete(attachment: WikiAttachment) {
		const refs = await usage(attachment);
		if (refs) setPending({ kind: "delete", attachment, refs });
	}

	function doDelete(attachment: WikiAttachment) {
		deleteAttachment.mutate(attachment.id, {
			onSuccess: () => setPending(null),
		});
	}

	async function copyLink(attachment: WikiAttachment) {
		const ok = await copyToClipboard(attachmentEmbed(attachment.name));
		toast({
			title: ok
				? "Ссылка скопирована — вставьте её в текст страницы"
				: "Не удалось скопировать",
			variant: ok ? "success" : "error",
		});
	}

	if (pending) {
		return (
			<ConfirmPending
				wiki={wiki}
				pending={pending}
				isPending={busy}
				onConfirm={() =>
					pending.kind === "rename"
						? doRename(pending.attachment, pending.name)
						: doDelete(pending.attachment)
				}
				onCancel={() => setPending(null)}
				onOpenPage={onClose}
			/>
		);
	}

	const list = attachments.data ?? [];

	return (
		<Dialog.Root open onOpenChange={onClose} width={620}>
			<Dialog.Header>
				<Dialog.Title>Картинки вики</Dialog.Title>
				<Dialog.Subtitle>
					«{wiki.name}» — на картинку можно сослаться с любой страницы этой вики
				</Dialog.Subtitle>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<button
					type="button"
					className={`${s.drop} ${dragOver ? s.dropActive : ""}`}
					onClick={() => inputRef.current?.click()}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver(true);
					}}
					onDragLeave={() => setDragOver(false)}
					onDrop={onDrop}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
					</svg>
					<span>
						{uploading > 0 ? (
							`Загружаем… (${uploading})`
						) : (
							<>
								Перетащите картинки сюда или <u>выберите файлы</u>
							</>
						)}
					</span>
					<span className={s.dropHint}>
						PNG, JPEG, GIF, WebP, BMP, SVG — до 10 МБ
					</span>
				</button>
				<input
					ref={inputRef}
					type="file"
					accept={WIKI_ATTACHMENT_ACCEPT}
					multiple
					hidden
					onChange={(e) => {
						upload([...(e.target.files ?? [])]);
						e.target.value = "";
					}}
				/>

				{quota.data && (
					<div className={s.quota}>
						<div className={s.quotaBar} aria-hidden="true">
							<span
								style={{
									width: `${Math.min(100, (quota.data.used / quota.data.limit) * 100)}%`,
								}}
							/>
						</div>
						<span>
							Занято {formatFileSize(quota.data.used)} из{" "}
							{formatFileSize(quota.data.limit)} — на все вики
						</span>
					</div>
				)}

				{attachments.isPending ? (
					<p className={s.state}>Загрузка…</p>
				) : attachments.isError ? (
					<p className={s.state}>Не удалось загрузить список картинок</p>
				) : list.length === 0 ? (
					<p className={s.state}>
						Картинок пока нет. Их можно и просто вставить в текст страницы при
						правке — из буфера обмена или перетаскиванием.
					</p>
				) : (
					<ul className={s.list}>
						{list.map((a) => (
							<li key={a.id} className={s.item}>
								<a
									href={wikiAttachmentUrl(wiki.id, a.id)}
									target="_blank"
									rel="noopener noreferrer"
									className={s.thumb}
									title="Открыть в новой вкладке"
								>
									<img
										src={wikiAttachmentUrl(wiki.id, a.id)}
										alt=""
										loading="lazy"
									/>
								</a>

								{editing?.id === a.id ? (
									<form
										className={s.rename}
										onSubmit={(e) => {
											e.preventDefault();
											askRename(a, editing.name);
										}}
									>
										<TextField
											label="Новое имя"
											value={editing.name}
											onChange={(e) => {
												setEditing({ id: a.id, name: e.target.value });
												setRenameError(null);
											}}
											aria-invalid={Boolean(renameError)}
											autoFocus
											onKeyDown={(e) => {
												if (e.key === "Escape") {
													e.stopPropagation();
													setEditing(null);
												}
											}}
										/>
										{renameError && <p className={s.error}>{renameError}</p>}
										<div className={s.renameActions}>
											<button
												type="button"
												className={s.btn}
												onClick={() => setEditing(null)}
											>
												Отмена
											</button>
											<button
												type="submit"
												className={`${s.btn} ${s.btnPrimary}`}
												disabled={busy}
											>
												{busy ? "Проверяем…" : "Сохранить"}
											</button>
										</div>
									</form>
								) : (
									<div className={s.info}>
										<span className={s.name}>{a.name}</span>
										<code className={s.embed}>{attachmentEmbed(a.name)}</code>
										<span className={s.size}>{formatFileSize(a.size)}</span>
									</div>
								)}

								{editing?.id !== a.id && (
									<div className={s.actions}>
										{onInsert && (
											<button
												type="button"
												className={`${s.btn} ${s.btnPrimary}`}
												onClick={() => {
													onInsert(attachmentEmbed(a.name));
													onClose();
												}}
											>
												Вставить
											</button>
										)}
										<button
											type="button"
											className={s.btn}
											onClick={() => copyLink(a)}
										>
											Ссылка
										</button>
										<button
											type="button"
											className={s.btn}
											onClick={() => {
												setRenameError(null);
												setEditing({ id: a.id, name: a.name });
											}}
										>
											Переименовать
										</button>
										<button
											type="button"
											className={`${s.btn} ${s.btnDanger}`}
											onClick={() => askDelete(a)}
											disabled={busy}
										>
											Удалить
										</button>
									</div>
								)}
							</li>
						))}
					</ul>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnPrimary onClick={onClose}>Готово</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function pagesWord(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	if (mod10 === 1 && mod100 !== 11) return "странице";
	return "страницах";
}

/** Подтверждение с предупреждением, если картинку используют страницы. */
function ConfirmPending({
	wiki,
	pending,
	isPending,
	onConfirm,
	onCancel,
	onOpenPage,
}: {
	wiki: Wiki;
	pending: Pending;
	isPending: boolean;
	onConfirm: () => void;
	onCancel: () => void;
	onOpenPage: () => void;
}) {
	const { attachment, refs } = pending;
	const rename = pending.kind === "rename";
	const used = refs.length > 0;

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onCancel()}
			width={480}
		>
			<Dialog.Header>
				<Dialog.Title>
					{rename ? "Переименовать картинку?" : "Удалить картинку?"}
				</Dialog.Title>
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{used ? (
					<>
						<p className={s.warning}>
							«{attachment.name}» используется на {refs.length}{" "}
							{pagesWord(refs.length)}.{" "}
							{rename ? (
								<>
									Ссылки <code>{attachmentEmbed(attachment.name)}</code> там не
									поменяются и перестанут показывать картинку — их нужно будет
									исправить на <code>{attachmentEmbed(pending.name)}</code>.
								</>
							) : (
								<>На этих страницах вместо картинки останется текст ссылки.</>
							)}
						</p>
						<ul className={s.refs}>
							{refs.map((r) => (
								<li key={r.id}>
									<Link to={`/wiki/${wiki.id}/${r.id}`} onClick={onOpenPage}>
										{r.title}
									</Link>
								</li>
							))}
						</ul>
					</>
				) : (
					<p className={s.text}>
						«{attachment.name}» не используется ни на одной странице.
						{!rename && " Отменить удаление нельзя."}
					</p>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onCancel} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				{rename ? (
					<Dialog.BtnPrimary onClick={onConfirm} disabled={isPending}>
						{isPending ? "Переименовываем…" : "Переименовать"}
					</Dialog.BtnPrimary>
				) : (
					<Dialog.BtnDanger onClick={onConfirm} disabled={isPending}>
						{isPending ? "Удаляем…" : used ? "Удалить всё равно" : "Удалить"}
					</Dialog.BtnDanger>
				)}
			</Dialog.Footer>
		</Dialog.Root>
	);
}
