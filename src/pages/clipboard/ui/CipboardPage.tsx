// import { useLayoutContext } from "./Layout";
import { useLayoutContext } from "../../../shared/ui-kit/layout/Layout";
import s from "./../../fileshare/ui/FilesharePage.module.css";

const MESSAGES = [
	{ id: "1", text: "https://nexus.app/share/f3a9b2c1d0e8" },
	{ id: "2", text: "https://nexus.app/share/a1b2c3d4e5f6" },
	{ id: "3", text: "Доступ открыт до 30.04.2026. Пароль: nexus2026" },
	{ id: "4", text: "Файл доступен для скачивания без авторизации." },
];

export function CipboardPage() {
	const { showToast } = useLayoutContext();

	return (
		<>
			<div className={s.sectionLabel}>Сообщения</div>
			<table className={s.msgTable}>
				<tbody>
					{MESSAGES.map((msg) => (
						<tr key={msg.id} className={s.msgRow}>
							<td className={s.msgCell}>{msg.text}</td>
							<td className={s.msgAction}>
								<button
									className={s.copyBtn}
									onClick={() => {
										navigator.clipboard.writeText(msg.text);
										showToast("Скопировано");
									}}
								>
									Копировать
								</button>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</>
	);
}
