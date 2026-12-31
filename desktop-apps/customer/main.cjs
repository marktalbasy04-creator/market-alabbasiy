const { app, BrowserWindow, shell, dialog } = require("electron");

const SITE_URL = "https://market-alabbasiy.vercel.app/";
const SITE_ORIGIN = new URL(SITE_URL).origin;

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f4f7fc",
    title: "العباسي ماركت",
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
  window.on("closed", () => {});
  window.loadURL(SITE_URL).catch(() => {
    dialog.showMessageBox(window, {
      type: "error",
      title: "تعذر الاتصال",
      message: "تعذر فتح العباسي ماركت. تأكد من اتصال الإنترنت ثم افتح البرنامج مرة أخرى."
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
