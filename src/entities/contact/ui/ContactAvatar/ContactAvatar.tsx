import { useState } from "react";
import {
	contactColor,
	contactInitials,
	contactName,
	contactPhotoUrl,
} from "../../lib/display";
import s from "./ContactAvatar.module.css";

interface Props {
	contact: {
		id: string;
		firstName: string;
		lastName: string;
		company: string;
		photoVersion: number;
	};
	/** Сторона в px. */
	size?: number;
	className?: string;
}

/**
 * Фото контакта, а без него — инициалы на цветном круге. Фото, которое не
 * загрузилось (протухла сессия, нет сети), тоже уступает инициалам, а не
 * показывает битую картинку.
 */
export function ContactAvatar({ contact, size = 36, className }: Props) {
	const url = contactPhotoUrl(contact.id, contact.photoVersion);
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const name = contactName(contact);

	return (
		<span
			className={`${s.avatar} ${className ?? ""}`}
			style={{
				width: size,
				height: size,
				fontSize: Math.round(size * 0.38),
				background: contactColor(name),
			}}
			aria-hidden="true"
		>
			{url && failedUrl !== url ? (
				<img
					src={url}
					alt=""
					className={s.photo}
					loading="lazy"
					onError={() => setFailedUrl(url)}
				/>
			) : (
				contactInitials(contact)
			)}
		</span>
	);
}
