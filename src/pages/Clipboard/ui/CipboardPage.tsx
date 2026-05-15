import { useEffect, useState } from "react";
import s from "./../../fileshare/ui/FilesharePage.module.css";
import {
	listClipboardsApi,
	createClipboardApi,
	deleteClipboardApi,
	useClipboardPaste,
} from "@/entities/clipboard";
import type { Clipboard } from "@/entities/clipboard";
import { toast } from "@/core/toast";

export function CipboardPage() {
	const [clipboards, setClipboards] = useState<Clipboard[]>([]);
	const [inputText, setInputText] = useState("");
	const [sending, setSending] = useState(false);

	useClipboardPaste();

	useEffect(() => {
		const data = async () => {
			const res = await listClipboardsApi();
			setClipboards(res.data);
		};

		data();
	}, []);

	const handleDelete = async (id: string) => {
		try {
			await deleteClipboardApi(id);
			setClipboards((prev) => prev.filter((c) => c.id !== id));
			toast({ title: "Удалено", variant: "success" });
		} catch {
			toast({ title: "Ошибка удаления", variant: "error" });
		}
	};

	const handleSend = async () => {
		const text = inputText.trim();
		if (!text) return;
		setSending(true);
		try {
			const res = await createClipboardApi({ text });
			setClipboards((prev) => [res.data, ...prev]);
			setInputText("");
			toast({ title: "Сохранено", variant: "success" });
		} catch {
			toast({ title: "Ошибка сохранения", variant: "error" });
		} finally {
			setSending(false);
		}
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
				<button className={s.sendBtn} onClick={handleSend} disabled={sending}>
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
									className={s.copyBtn}
									onClick={() => {
										navigator.clipboard.writeText(msg.message);
										toast({ title: "Скопировано", variant: "success" });
									}}
								>
									Копировать
								</button>
								<button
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
