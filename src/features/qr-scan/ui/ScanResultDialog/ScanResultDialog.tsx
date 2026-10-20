import { Dialog } from "@roman-cpp/nexus-ui-kit";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { clipboardKeys, createClipboardApi } from "@/entities/clipboard";
import { copyToClipboard } from "@/shared/lib";
import type { ScanResult } from "../../lib/classifyScan";
import s from "./ScanResultDialog.module.css";

type ShownResult = Exclude<ScanResult, { kind: "internal" }>;

interface Props {
	result: ShownResult | null;
	/** Сохранение в закладки — форма закладки живёт в другой фиче. */
	onSaveBookmark: (url: string) => void;
	onScanAgain: () => void;
	onClose: () => void;
}

/**
 * Что нашлось в QR-коде. Чужая ссылка не открывается сама: сначала адрес и
 * домен на экране, переход — только по кнопке. Иначе любой наклеенный QR
 * уводил бы на фишинговую страницу одним наведением камеры.
 */
export function ScanResultDialog({ result, ...rest }: Props) {
	if (!result) return null;
	// key: новый результат — новое состояние кнопки «В буфере».
	return <ResultDialog key={resultValue(result)} result={result} {...rest} />;
}

function ResultDialog({
	result,
	onSaveBookmark,
	onScanAgain,
	onClose,
}: Omit<Props, "result"> & { result: ShownResult }) {
	const queryClient = useQueryClient();
	const value = resultValue(result);

	// Через API, а не useClipboardStore: тот при монтировании ещё и читает
	// весь буфер, а здесь нужна одна запись.
	const saveToClipboard = useMutation({
		mutationFn: () => createClipboardApi({ text: value }),
		onSuccess: () => {
			toast({ title: "Сохранено в буфер обмена", variant: "success" });
			queryClient.invalidateQueries({ queryKey: clipboardKeys.lists() });
		},
		onError: () => toast({ title: "Ошибка сохранения", variant: "error" }),
	});

	async function copy() {
		const ok = await copyToClipboard(value);
		toast(
			ok
				? { title: "Скопировано", variant: "success" }
				: { title: "Не удалось скопировать", variant: "error" },
		);
	}

	const isLink = result.kind === "external";

	return (
		<Dialog.Root open onOpenChange={onClose} width={440}>
			<Dialog.Header>
				<Dialog.Title>
					{isLink ? "Ссылка из QR-кода" : "Текст из QR-кода"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{isLink && (
					<p className={s.domain}>
						Ведёт на <strong>{new URL(result.url).hostname}</strong>
					</p>
				)}
				<div className={s.value}>{value}</div>

				{isLink && (
					<a
						className={s.open}
						href={result.url}
						target="_blank"
						rel="noopener noreferrer"
						onClick={onClose}
					>
						Открыть ссылку
					</a>
				)}

				<div className={s.actions}>
					<button type="button" className={s.action} onClick={copy}>
						Копировать
					</button>
					<button
						type="button"
						className={s.action}
						onClick={() => saveToClipboard.mutate()}
						disabled={saveToClipboard.isPending || saveToClipboard.isSuccess}
					>
						{saveToClipboard.isSuccess ? "В буфере" : "В буфер обмена"}
					</button>
					{isLink && (
						<button
							type="button"
							className={s.action}
							onClick={() => onSaveBookmark(result.url)}
						>
							В закладки
						</button>
					)}
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onScanAgain}>
					Сканировать ещё
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={onClose}>Готово</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function resultValue(result: ShownResult): string {
	return result.kind === "external" ? result.url : result.text;
}
