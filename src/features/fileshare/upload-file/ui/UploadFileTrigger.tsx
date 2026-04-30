import { forwardRef, useState } from "react";
import { uploadFileshareApi } from "@/entities/fileshare";
import { toast } from "@/core/toast";

export const UploadFileTrigger = forwardRef<HTMLInputElement>((_, ref) => {
	const [uploading, setUploading] = useState(false);

	const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		setUploading(true);
		try {
			await uploadFileshareApi({ file });
			toast({
				title: "Файл загружен",
				description: file.name,
				variant: "success",
			});
		} catch {
			toast({
				title: "Ошибка загрузки",
				description: file.name,
				variant: "error",
			});
		} finally {
			setUploading(false);
			e.target.value = "";
		}
	};

	return (
		<input
			ref={ref}
			type="file"
			hidden
			disabled={uploading}
			onChange={handleChange}
		/>
	);
});

UploadFileTrigger.displayName = "UploadFileTrigger";
