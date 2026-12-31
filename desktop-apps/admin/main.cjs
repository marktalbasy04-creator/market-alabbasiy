const { app, BrowserWindow, shell, dialog } = require("electron");

const SITE_URL = "https://market-alabbasiy.vercel.app/admin/?panel=1";
const SITE_ORIGIN = new URL(SITE_URL).origin;

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 860,
    minWidth: 760,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f2f6fc",
    title: "إدارة العباسي ماركت",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://") || url.startsWith("mailto:") || url.startsWith("tel:")) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    try {
      if (new URL(url).origin !== SITE_ORIGIN) {
        event.preventDefault();
        shell.openExternal(url).catch(() => {});
      }
    } catch {
      event.preventDefault();
    }
  });

  window.once("ready-to-show", () => window.show());
  window.loadURL(SITE_URL).catch(() => {
    dialog.showMessageBox(window, {
      type: "error",
      title: "تعذر الاتصال",
      message: "تعذر فتح إدارة العباسي ماركت. تأكد من اتصال الإنترنت ثم افتح البرنامج مرة أخرى."
    });
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
