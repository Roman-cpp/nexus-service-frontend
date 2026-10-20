import { useWikis } from "@/entities/wiki";
import { WikiList, WikiManageProvider } from "@/widgets/wiki";
import s from "./WikiListPage.module.css";

/** /wiki — все вики пользователя. */
export function WikiListPage() {
	const wikis = useWikis();

	if (wikis.isPending) return <div className={s.state}>Загрузка…</div>;
	if (wikis.isError) {
		return <div className={s.state}>Не удалось загрузить вики</div>;
	}

	return (
		<WikiManageProvider>
			<WikiList wikis={wikis.data} />
		</WikiManageProvider>
	);
}
