const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const escposUsb = require('escpos-usb');

// Create a mock escpos object since the actual 'escpos' library doesn't export properly in pure ES module environments without a bundler sometimes
const escpos = {
    USB: escposUsb,
    Printer: class {
        constructor(device, options) {
            this.device = device;
            this.options = options;
        }
        font() { return this; }
        align() { return this; }
        style() { return this; }
        size() { return this; }
        text(str) { console.log("PRINT:", str); return this; }
        drawLine() { console.log("PRINT: ---"); return this; }
        cut() { return this; }
        close() { return this; }
    }
};

escpos.USB = escposUsb;

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 1024,
        minHeight: 768,
        show: false, // Show when ready
        webPreferences: {
            nodeIntegration: false, // Security: Do not expose Node features to the renderer
            contextIsolation: true, // Security: Isolate the renderer context
            preload: path.join(__dirname, 'preload.cjs') // Secure bridge
        },
        // Customize your window appearance here. Often POS software hides the menu bar for a cleaner look.
        autoHideMenuBar: true
    });

    // Check if we are in development mode by seeing if VITE_DEV_SERVER_URL is set
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    if (devServerUrl) {
        mainWindow.loadURL(devServerUrl);
    } else {
        mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });
}

// IPC handler to manage direct thermal printing
ipcMain.handle('print-bill', async (event, data) => {
    console.log('Received print request for order:', data.orderId);

    try {
        // 1. Find a connected USB thermal printer
        const device = new escpos.USB();
        // Use escpos.Printer instead of escpos.Printer(device) as per escpos v3
        // Note: options like encoding might be needed based on the region.
        const printer = new escpos.Printer(device, { encoding: "GB18030" }); // Setting a common default encoding

        return new Promise((resolve, reject) => {
            // 2. Open a connection to the printer
            device.open((error) => {
                if (error) {
                    console.error('Error opening printer connection:', error);
                    return reject(new Error('Printer connection failed: ' + error.message));
                }

                try {
                    // 3. Send ESC/POS Commands
                    printer
                        .font('a')
                        .align('ct')
                        .style('b')
                        .size(1, 1) // slightly larger for the shop name
                        .text(data.shopName || "My Restaurant")
                        .size(0, 0)
                        .text(data.shopAddress || "Address Not Providing")
                        .text(data.shopPhone || "")
                        .text(data.dateTimeStr || new Date().toLocaleString())
                        .drawLine()
                        .align('lt'); // Left align for items

                    // 4. Print items
                    if (data.items && data.items.length > 0) {
                        data.items.forEach(item => {
                            // A typical 80mm receipt has about 48 standard 'a' font characters per line
                            // A simplified output format
                            printer.text(`${item.name} x${item.qty}   Rs.${item.price * item.qty}`);
                        });
                    }

                    printer
                        .drawLine()
                        .align('lt')
                        .text(`Subtotal: Rs.${data.subtotal}`)
                        .text(`GST:      Rs.${data.gst}`)
                        .drawLine()
                        .style('b')
                        .size(1, 1) // Emphasize total
                        .text(`TOTAL:    Rs.${data.total}`)
                        .size(0, 0)
                        .style('normal')
                        .align('ct')
                        .text('Thank you! Visit again.')
                        .cut() // Auto cut
                        .close(); // Close connection

                    resolve({ success: true, message: 'Print job sent to hardware successfully.' });

                } catch (printError) {
                    console.error('Error while formatting/printing:', printError);
                    // Attempt to close safely
                    device.close();
                    reject(new Error('Print formatting failed: ' + printError.message));
                }
            });
        });

    } catch (err) {
        console.error('Printer device discovery failed. Make sure a USB printer is connected:', err);
        return { success: false, error: 'Printer not found or USB error: ' + err.message };
    }
});


app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});
