import { useRef } from "react";
import { toast } from "@/core/toast";
import {
	type Contact,
	ContactAvatar,
	useContactMutations,
} from "@/entities/contact";
import { squareImage } from "@/shared/lib";
import s from "./ContactPhotoPicker.module.css";

interface Props {
	contact: Contact;
	size?: number;
}

/**
 * Аватар с кнопкой смены фото: клик открывает выбор файла (на телефоне —
 * и камеру), картинка обрезается в квадрат и уходит на сервер.
 */
export function ContactPhotoPicker({ contact, size = 96 }: Props) {
	const inputRef = useRef<HTMLInputElement>(null);
	const { setPhoto, deletePhoto } = useContactMutations();
	const busy = setPhoto.isPending || deletePhoto.isPending;

	async function handleFile(file: File) {
		let photo: Blob;
		try {
			photo = await squareImage(file);
		} catch {
			// HEIC в Chrome, битый файл: браузер не смог его прочитать
			toast({
				title: "Не удалось открыть изображение",
				description: "Выберите фото в JPEG или PNG.",
				variant: "error",
			});
			return;
		}
		setPhoto.mutate(
			{ id: contact.id, photo },
			{
				onError: () =>
					toast({ title: "Не удалось загрузить фото", variant: "error" }),
			},
		);
	}

	return (
		<div className={s.wrap}>
			<button
				type="button"
				className={s.avatarBtn}
				onClick={() => inputRef.current?.click()}
				disabled={busy}
				aria-label={contact.photoVersion ? "Сменить фото" : "Добавить фото"}
				title={contact.photoVersion ? "Сменить фото" : "Добавить фото"}
			>
				<ContactAvatar contact={contact} size={size} />
				<span
					className={`${s.overlay} ${busy ? s.overlayBusy : ""}`}
					aria-hidden="true"
				>
					{busy ? (
						"…"
					) : (
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M2.5 5.5A1.5 1.5 0 014 4h1.5l1-1.5h3l1 1.5H12a1.5 1.5 0 011.5 1.5v6A1.5 1.5 0 0112 13H4a1.5 1.5 0 01-1.5-1.5z" />
							<circle cx="8" cy="8.5" r="2.3" />
						</svg>
					)}
				</span>
			</button>
			{contact.photoVersion > 0 && (
				<button
					type="button"
					className={s.removeBtn}
					onClick={() =>
						deletePhoto.mutate(contact.id, {
							onError: () =>
								toast({ title: "Не удалось убрать фото", variant: "error" }),
						})
					}
					disabled={busy}
				>
					Убрать фото
				</button>
			)}
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) void handleFile(file);
				}}
			/>
		</div>
	);
}
