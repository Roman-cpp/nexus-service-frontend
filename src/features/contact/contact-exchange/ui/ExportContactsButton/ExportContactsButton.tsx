import { toast } from "@/core/toast";
import { useContactMutations } from "@/entities/contact";

interface Props {
	className?: string;
}

/** Вся книга контактов одним файлом vCard — с фото, метками и напоминаниями. */
export function ExportContactsButton({ className }: Props) {
	const { exportContacts } = useContactMutations();

	return (
		<button
			type="button"
			className={className}
			disabled={exportContacts.isPending}
			onClick={() =>
				exportContacts.mutate(undefined, {
					onError: () =>
						toast({ title: "Не удалось выгрузить контакты", variant: "error" }),
				})
			}
		>
			{exportContacts.isPending ? "Выгрузка…" : "Выгрузить"}
		</button>
	);
}
