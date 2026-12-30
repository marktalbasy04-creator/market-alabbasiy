const { app, BrowserWindow, shell, dialog } = require("electron");

const MARKET_URL = "https://market-alabbasiy.vercel.app/";

function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 820, minWidth: 360, minHeight: 560,
    show: false, autoHideMenuBar: true, backgroundColor: "#f4f7fc",
    title: "العباسي ماركت",
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL(MARKET_URL).catch(() => dialog.showMessageBox(win, {
    type: "warning", title: "تعذر الاتصال",
    message: "تعذر فتح العباسي ماركت. تأكد من اتصال الإنترنت ثم أعد المحاولة."
  }));
}
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
