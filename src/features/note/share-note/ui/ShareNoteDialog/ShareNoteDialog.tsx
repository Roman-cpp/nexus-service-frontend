import { useState } from "react";
import { toast } from "@/core/toast";
import { getNoteShareUrl } from "@/entities/note";
import { copyToClipboard } from "@/shared/lib";
import { ConfirmDialog, Dialog } from "@/shared/ui-kit/overlays";
import s from "./ShareNoteDialog.module.css";

interface Props {
	open: boolean;
	/** Токен уже выданной ссылки; null — заметка ещё не расшарена. */
	shareToken: string | null;
	/** true, пока идёт запрос на выдачу ссылки. */
	isSharing: boolean;
	onShare: () => void;
	onUnshare: () => void;
	onClose: () => void;
}

function LinkIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-.8.8" />
			<path d="M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l.8-.8" />
		</svg>
	);
}

/**
 * Окно управления публичной ссылкой на заметку.
 *
 * Два состояния вместо одного тумблера: пока ссылки нет, показывать нечего,
 * а когда она есть — главное действие «скопировать», а не «выключить».
 */
export function ShareNoteDialog({
	open,
	shareToken,
	isSharing,
	onShare,
	onUnshare,
	onClose,
}: Props) {
	const [isRevokeConfirmOpen, setIsRevokeConfirmOpen] = useState(false);

	const url = shareToken ? getNoteShareUrl(shareToken) : "";

	const handleCopy = async () => {
		if (!(await copyToClipboard(url))) {
			// показываем саму ссылку: скопировать её руками — единственное,
			// что остаётся, если буфер недоступен
			toast({
				title: "Не удалось скопировать",
				description: url,
				variant: "error",
			});
			return;
		}

		toast({
			title: "Ссылка скопирована",
			description: "Заметку прочитает любой, у кого есть эта ссылка.",
			variant: "success",
		});
	};

	const handleConfirmRevoke = () => {
		setIsRevokeConfirmOpen(false);
		onUnshare();
		onClose();
	};

	return (
		<>
			<Dialog.Root
				open={open && !isRevokeConfirmOpen}
				onOpenChange={onClose}
				width={360}
			>
				<Dialog.Header>
					<Dialog.Title>Поделиться заметкой</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>

				<Dialog.Body>
					{shareToken ? (
						<>
							<p className={s.hint}>
								Заметку прочитает любой, у кого есть ссылка — аккаунт для этого
								не нужен. Правки видны по ссылке сразу.
							</p>
							{/* readOnly, а не disabled: из отключённого поля нельзя
							    выделить текст, а руками ссылку копируют именно так */}
							<input
								className={s.linkInput}
								type="text"
								value={url}
								readOnly
								onFocus={(e) => e.currentTarget.select()}
							/>
						</>
					) : (
						<div className={s.empty}>
							<span className={s.emptyIcon}>
								<LinkIcon />
							</span>
							<p className={s.hint}>
								Ссылка откроет страницу только с содержимым этой заметки.
								Остальные заметки и разделы получателю не видны.
							</p>
						</div>
					)}
				</Dialog.Body>

				<Dialog.Footer>
					{shareToken ? (
						<>
							<button
								type="button"
								className={s.revokeBtn}
								onClick={() => setIsRevokeConfirmOpen(true)}
							>
								Отозвать доступ
							</button>
							<button
								type="button"
								className={s.primaryBtn}
								onClick={handleCopy}
							>
								Копировать ссылку
							</button>
						</>
					) : (
						<button
							type="button"
							className={s.primaryBtn}
							onClick={onShare}
							disabled={isSharing}
						>
							{isSharing ? "Создаём…" : "Создать ссылку"}
						</button>
					)}
				</Dialog.Footer>
			</Dialog.Root>

			<ConfirmDialog
				open={isRevokeConfirmOpen}
				title="Отозвать доступ?"
				description="Ссылка перестанет работать у всех, кому вы её уже отправили. Новая ссылка будет другой."
				confirmLabel="Отозвать"
				onConfirm={handleConfirmRevoke}
				onCancel={() => setIsRevokeConfirmOpen(false)}
			/>
		</>
	);
}
