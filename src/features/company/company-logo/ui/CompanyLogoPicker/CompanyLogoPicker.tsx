import { useRef } from "react";
import { toast } from "@/core/toast";
import {
	type Company,
	CompanyLogo,
	useCompanyMutations,
} from "@/entities/company";
import { squareImage } from "@/shared/lib";
import s from "./CompanyLogoPicker.module.css";

/** Логотип с кнопкой смены: картинка обрезается в квадрат и уходит на сервер. */
export function CompanyLogoPicker({
	company,
	size = 88,
}: {
	company: Company;
	size?: number;
}) {
	const inputRef = useRef<HTMLInputElement>(null);
	const { setLogo, deleteLogo } = useCompanyMutations();
	const busy = setLogo.isPending || deleteLogo.isPending;
	const title = company.logoVersion ? "Сменить логотип" : "Добавить логотип";

	async function handleFile(file: File) {
		let logo: Blob;
		try {
			logo = await squareImage(file);
		} catch {
			toast({
				title: "Не удалось открыть изображение",
				description: "Выберите картинку в JPEG или PNG.",
				variant: "error",
			});
			return;
		}
		setLogo.mutate(
			{ id: company.id, logo },
			{
				onError: () =>
					toast({ title: "Не удалось загрузить логотип", variant: "error" }),
			},
		);
	}

	return (
		<div className={s.wrap}>
			<button
				type="button"
				className={s.btn}
				onClick={() => inputRef.current?.click()}
				disabled={busy}
				aria-label={title}
				title={title}
			>
				<CompanyLogo company={company} size={size} />
				<span
					className={`${s.overlay} ${busy ? s.overlayBusy : ""}`}
					aria-hidden="true"
				>
					{busy ? "…" : "＋"}
				</span>
			</button>
			{company.logoVersion > 0 && (
				<button
					type="button"
					className={s.remove}
					disabled={busy}
					onClick={() =>
						deleteLogo.mutate(company.id, {
							onError: () =>
								toast({ title: "Не удалось убрать логотип", variant: "error" }),
						})
					}
				>
					Убрать логотип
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
