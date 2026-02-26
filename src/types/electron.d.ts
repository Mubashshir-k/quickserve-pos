export { };

declare global {
    interface Window {
        electronAPI: {
            printBill: (data: any) => Promise<{ success: boolean; message?: string; error?: string }>;
        };
    }
}
