export async function uploadFileToServer(file) {
    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error("Сервер вернул ошибку " + response.status);
        }

        const filePath = await response.text();
        return filePath;

    } catch (error) {
        console.error("Ошибка загрузки:", error);
        throw error;
    }
}