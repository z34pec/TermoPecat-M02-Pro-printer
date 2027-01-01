const {app, BrowserWindow, session} = require('electron');
const path = require('path');

let mainWindow = null;

// Single-instance lock so Windows 11 focuses the existing window
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Enable Web Bluetooth & Web Serial inside Chromium/Electron on Windows 11
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-web-bluetooth');

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'ТермоПечат — Phomemo M02 PRO / M02L',
    backgroundColor: '#eef1f5',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'public', 'pwa-512x512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Automatically allow Bluetooth permission requests for Phomemo printers
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    if (permission === 'bluetooth' || permission === 'serial' || permission === 'usb') {
      return true;
    }
    return true;
  });

  session.defaultSession.setDevicePermissionHandler((details) => {
    if (
      details.deviceType === 'bluetooth' ||
      details.deviceType === 'serial' ||
      details.deviceType === 'usb'
    ) {
      return true;
    }
    return false;
  });

  // Select Phomemo M02 PRO / M02L device during Web Bluetooth scanning
  mainWindow.webContents.on(
    'select-bluetooth-device',
    (event, deviceList, callback) => {
      event.preventDefault();
      if (!deviceList || deviceList.length === 0) return;

      const phomemo = deviceList.find((d) =>
        /phomemo|m02l|m02|m03|m110|t02|mr\.?in/i.test(d.deviceName || '')
      );
      if (phomemo) {
        callback(phomemo.deviceId);
      }
      // Wait for user's paired printer to appear in scan list
    }
  );

  // Select Bluetooth COM port during Web Serial pairing
  mainWindow.webContents.session.on(
    'select-serial-port',
    (event, portList, _webContents, callback) => {
      event.preventDefault();
      if (portList && portList.length > 0) {
        const preferred =
          portList.find((p) => /bluetooth|phomemo|m02l|m02/i.test(p.displayName || '')) ||
          portList[0];
        callback(preferred.portId);
      } else {
        callback('');
      }
    }
  );

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
