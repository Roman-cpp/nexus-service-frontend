import { useState } from "react";
import s from "./../../fileshare/ui/FilesharePage.module.css";
import { useClipboardPaste, useClipboardStore } from "@/entities/clipboard";
import { toast } from "@/core/toast";

export function CipboardPage() {
	const [inputText, setInputText] = useState("");

	const {
		clipboardItems: clipboards,
		createClipboard,
		deleteClipboard,
		isCreating,
	} = useClipboardStore();

	useClipboardPaste();

	const handleDelete = (id: string) => {
		deleteClipboard(id);
	};

	const handleSend = () => {
		const text = inputText.trim();
		if (!text) return;

		createClipboard(
			{ text },
			{
				onSuccess: () => setInputText(""),
			},
		);
	};

	return (
		<>
			<div className={s.inputRow}>
				<input
					className={s.textInput}
					type="text"
					placeholder="Введите текст..."
					value={inputText}
					onChange={(e) => setInputText(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleSend()}
				/>
				<button
					type="button"
					className={s.sendBtn}
					onClick={handleSend}
					disabled={isCreating}
				>
					Отправить
				</button>
			</div>
			<div className={s.sectionLabel}>Сообщения</div>
			<table className={s.msgTable}>
				<tbody>
					{clipboards.map((msg) => (
						<tr key={msg.id} className={s.msgRow}>
							<td className={s.msgCell}>{msg.message}</td>
							<td className={s.msgAction}>
								<button
									type="button"
									className={s.copyBtn}
									onClick={() => {
										navigator.clipboard.writeText(msg.message);
										toast({ title: "Скопировано", variant: "success" });
									}}
								>
									Копировать
								</button>
								<button
									type="button"
									className={s.deleteBtn}
									onClick={() => handleDelete(msg.id)}
								>
									Удалить
								</button>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</>
	);
}
