import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import type { Wiki } from "@/entities/wiki";
import s from "./DeleteWikiDialog.module.css";

interface Props {
	/** null — окно закрыто */
	wiki: Wiki | null;
	isPending?: boolean;
	onConfirm: () => void;
	onClose: () => void;
}

/**
 * Удаление вики целиком. Если в ней есть страницы, подтверждается вводом
 * названия: стереть всю вики одним промахом по кнопке не должно получаться.
 */
export function DeleteWikiDialog({ wiki, ...rest }: Props) {
	if (!wiki) return null;
	return <Confirm key={wiki.id} wiki={wiki} {...rest} />;
}

function Confirm({
	wiki,
	isPending = false,
	onConfirm,
	onClose,
}: Omit<Props, "wiki"> & { wiki: Wiki }) {
	const [typed, setTyped] = useState("");
	const needsTyping = wiki.pagesCount > 0;
	const confirmed = !needsTyping || typed.trim() === wiki.name;

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onClose()}
			width={460}
		>
			<Dialog.Header>
				<Dialog.Title>Удалить вики?</Dialog.Title>
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<p className={s.text}>
					«{wiki.name}» будет удалена
					{needsTyping && (
						<>
							{" "}
							со всеми страницами: <strong>{wiki.pagesCount}</strong>
						</>
					)}
					. Отменить это нельзя — если страницы ещё нужны, сначала скачайте
					архив.
				</p>
				{needsTyping && (
					<TextField
						label={`Для подтверждения введите «${wiki.name}»`}
						value={typed}
						onChange={(e) => setTyped(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter" && confirmed && !isPending) onConfirm();
						}}
					/>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnDanger
					onClick={onConfirm}
					disabled={isPending || !confirmed}
				>
					{isPending ? "Удаляем…" : "Удалить вики"}
				</Dialog.BtnDanger>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
