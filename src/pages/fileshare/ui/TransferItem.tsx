import { useState } from "react";
import type { Transfer, StatusColor } from "../model/types";
import s from "./TransferItem.module.css";

const DOT_CLASS: Record<StatusColor, string> = {
	green: s.green,
	blue: s.blue,
	amber: s.amber,
};

interface Props {
	transfer: Transfer;
	// onCopyLink: () => void;
}

export function TransferItem({ transfer }: Props) {
	const [copied, setCopied] = useState(false);

	// const handleCopy = (e: React.MouseEvent) => {
	// 	e.stopPropagation();
	// 	setCopied(true);
	// 	onCopyLink();
	// 	setTimeout(() => setCopied(false), 2000);
	// };

	return (
		<div className={s.item}>
			<div className={`${s.dot} ${DOT_CLASS[transfer.status]}`} />
			<span className={s.name}>{transfer.name}</span>
			<span className={s.size}>{transfer.size}</span>
			<span className={s.time}>{transfer.time}</span>
			<button
				className={`${s.copyBtn} ${copied ? s.copied : ""}`}
				// onClick={handleCopy}
			>
				{copied ? "Скопировано!" : "Копировать ссылку"}
			</button>
		</div>
	);
}
