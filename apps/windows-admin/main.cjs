const { app, BrowserWindow, shell, dialog } = require("electron");

const ADMIN_URL = "https://market-alabbasiy.vercel.app/admin/";

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 900, minWidth: 380, minHeight: 600,
    show: false, autoHideMenuBar: true, backgroundColor: "#f4f7fc",
    title: "إدارة العباسي",
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL(ADMIN_URL).catch(() => dialog.showMessageBox(win, {
    type: "warning", title: "تعذر الاتصال",
    message: "تعذر فتح لوحة إدارة العباسي. تأكد من اتصال الإنترنت ثم أعد المحاولة."
  }));
}
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
