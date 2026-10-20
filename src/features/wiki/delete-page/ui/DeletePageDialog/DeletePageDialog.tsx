import { Dialog } from "@roman-cpp/nexus-ui-kit";
import s from "./DeletePageDialog.module.css";

interface Props {
	/** null — окно закрыто */
	page: { title: string } | null;
	/** Сколько страниц во всей ветке под удаляемой. */
	descendants: number;
	isPending?: boolean;
	onConfirm: () => void;
	onClose: () => void;
}

function pagesWord(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	if (mod10 === 1 && mod100 !== 11) return "страница";
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return "страницы";
	}
	return "страниц";
}

/**
 * Подтверждение удаления. Вложенные удаляются вместе со страницей — и окно
 * говорит, сколько их: ветку целиком не должно стирать незаметно.
 */
export function DeletePageDialog({
	page,
	descendants,
	isPending = false,
	onConfirm,
	onClose,
}: Props) {
	if (!page) return null;

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>Удалить страницу?</Dialog.Title>
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<p className={s.text}>
					«{page.title}» будет удалена
					{descendants > 0 && (
						<>
							{" "}
							вместе с вложенными:{" "}
							<strong>
								ещё {descendants} {pagesWord(descendants)}
							</strong>
						</>
					)}
					. Отменить это нельзя.
				</p>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnDanger onClick={onConfirm} disabled={isPending}>
					{isPending ? "Удаляем…" : "Удалить"}
				</Dialog.BtnDanger>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
