import { ConfirmDialog, Dialog } from "@roman-cpp/nexus-ui-kit";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "@/core/toast";
import { companyKeys } from "@/entities/company";
import { useContactMutations } from "@/entities/contact";
import { fieldViolations } from "@/shared/lib";
import s from "./ImportContactsButton.module.css";

interface Props {
	className?: string;
}

/**
 * Загрузка книги из файла vCard. Книга заменяется целиком — поэтому перед
 * загрузкой подтверждение, а ошибки файла показываются списком: сервер
 * проверяет файл до первой правки, и при ошибке книга остаётся как была.
 */
export function ImportContactsButton({ className }: Props) {
	const inputRef = useRef<HTMLInputElement>(null);
	const queryClient = useQueryClient();
	const { importContacts } = useContactMutations();
	const [pendingFile, setPendingFile] = useState<File | null>(null);
	const [problems, setProblems] = useState<string[]>([]);

	const handleConfirm = () => {
		if (!pendingFile) return;
		const file = pendingFile;
		setPendingFile(null);
		importContacts.mutate(file, {
			onSuccess: (stats) => {
				// компании из файла могли только что завестись
				queryClient.invalidateQueries({ queryKey: companyKeys.all });
				toast({
					title: "Контакты загружены",
					description: `Добавлено ${stats.created}, обновлено ${stats.updated}, удалено ${stats.deleted}`,
					variant: "success",
				});
			},
			onError: (err) => {
				const found = Object.values(fieldViolations(err));
				if (found.length > 0) setProblems(found);
				else
					toast({ title: "Не удалось загрузить контакты", variant: "error" });
			},
		});
	};

	return (
		<>
			<button
				type="button"
				className={className}
				disabled={importContacts.isPending}
				onClick={() => inputRef.current?.click()}
			>
				{importContacts.isPending ? "Загрузка…" : "Загрузить"}
			</button>

			<input
				ref={inputRef}
				type="file"
				accept=".vcf,.vcard,text/vcard,text/x-vcard"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					// тот же файл можно выбрать снова — например, после правки
					e.target.value = "";
					if (file) setPendingFile(file);
				}}
			/>

			<ConfirmDialog
				open={pendingFile !== null}
				title="Заменить все контакты?"
				description={
					pendingFile
						? `Книга станет ровно такой, как в «${pendingFile.name}»: контакты, которых нет в файле, удалятся вместе с фото. Если текущая книга может понадобиться — сначала выгрузите её.`
						: undefined
				}
				confirmLabel="Заменить"
				onConfirm={handleConfirm}
				onCancel={() => setPendingFile(null)}
			/>

			<Dialog.Root
				open={problems.length > 0}
				onOpenChange={(open) => !open && setProblems([])}
				width={520}
			>
				<Dialog.Header>
					<Dialog.Title>Файл не загружен</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>
				<Dialog.Body>
					<p className={s.lead}>
						Контакты остались как были. Исправьте файл и загрузите снова:
					</p>
					<ul className={s.problems}>
						{problems.map((p) => (
							<li key={p}>{p}</li>
						))}
					</ul>
				</Dialog.Body>
				<Dialog.Footer>
					<Dialog.BtnPrimary onClick={() => setProblems([])}>
						Понятно
					</Dialog.BtnPrimary>
				</Dialog.Footer>
			</Dialog.Root>
		</>
	);
}
