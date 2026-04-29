import { useEffect, useState } from "react";
import s from "./../../fileshare/ui/FilesharePage.module.css";
import { listClipboardsApi, useClipboardPaste } from "@/entities/clipboard";
import type { Clipboard } from "@/entities/clipboard";
import { toast } from "@/core/toast";

export function CipboardPage() {

  const [clipboards, setClipboards] = useState<Clipboard[]>([]);

  useClipboardPaste()

  useEffect(() => {
    const data = async () => {
      const res = await listClipboardsApi()
      setClipboards(res.data)
    }

    data();
  }, [])
	return (
		<>
			<div className={s.sectionLabel}>Сообщения</div>
			<table className={s.msgTable}>
				<tbody>
					{clipboards.map((msg) => (
						<tr key={msg.id} className={s.msgRow}>
							<td className={s.msgCell}>{msg.text}</td>
							<td className={s.msgAction}>
								<button
									className={s.copyBtn}
									onClick={() => {
										navigator.clipboard.writeText(msg.text);
										toast({ title: "Скопировано", variant: "success" });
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
