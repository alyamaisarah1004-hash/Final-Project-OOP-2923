const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let itineraryWindow;
let itineraries = [];

// ---- Ensure data folder exists ----
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// ---- Load existing itineraries ----
const dataPath = path.join(dataDir, 'itinerary.json');
if (fs.existsSync(dataPath)) {
    try {
        itineraries = JSON.parse(fs.readFileSync(dataPath));
    } catch (err) {
        console.error('Error reading itinerary.json:', err);
        itineraries = [];
    }
}

// ---- CREATE MAIN WINDOW ----
function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    // Load the main homepage HTML file
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// ---- CREATE ITINERARY WINDOW ----
function createItineraryWindow(country) {
    itineraryWindow = new BrowserWindow({
        width: 600,
        height: 500,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    // Load the itinerary creation/editing page
    itineraryWindow.loadFile(path.join(__dirname, 'renderer', 'itinerary.html'));

    // When the window finishes loading, send the selected country to it
    itineraryWindow.webContents.on('did-finish-load', () => {
        itineraryWindow.webContents.send('country-selected', country);
    });
}

// ---- IPC LISTENERS ----

//Open itinerary creation window
ipcMain.on('open-itinerary-window', (event, country) => {
    createItineraryWindow(country);
});

//Get all saved itineraries
ipcMain.on('get-itineraries', (event) => {
    let data = [];
    if (fs.existsSync(dataPath)) {
        try {
            data = JSON.parse(fs.readFileSync(dataPath));
        } catch (err) {
            console.error('Error reading itinerary.json:', err);
        }
    }

    // Send the itinerary data back to the requesting window
    event.sender.send('send-itineraries', data);
});

// Save new itinerary
ipcMain.on('save-itinerary', (event, data) => {
    let itineraries = [];
    // Load existing itineraries if file exists
    if (fs.existsSync(dataPath)) {
        itineraries = JSON.parse(fs.readFileSync(dataPath));
    }
    // Add new itinerary to the array
    itineraries.push(data);
    // Save updated array back to file
    fs.writeFileSync(dataPath, JSON.stringify(itineraries, null, 2));
});

// Update itinerary
ipcMain.on('update-itinerary', (event, { index, itinerary }) => {
    let itineraries = [];
    if (fs.existsSync(dataPath)) {
        try {
            itineraries = JSON.parse(fs.readFileSync(dataPath));
        } catch(err) {
            console.error('Error reading JSON:', err);
            event.sender.send('update-failed', 'Error reading data.');
            return;
        }
    }

    // Check if the index is valid
    if (index >= 0 && index < itineraries.length) {
        itineraries[index] = itinerary;
        try {
            // Save updated data back to file
            fs.writeFileSync(dataPath, JSON.stringify(itineraries, null, 2));
            event.sender.send('update-success', 'Itinerary updated successfully!');
        } catch(err) {
            console.error('Error writing JSON:', err);
            event.sender.send('update-failed', 'Error saving data.');
        }
    } else {
        event.sender.send('update-failed', 'Invalid itinerary index!');
    }
});

// Delete itinerary
ipcMain.on('delete-itinerary', (event, index) => {
  let itineraries = [];
  if (fs.existsSync(dataPath)) {
    try {
      itineraries = JSON.parse(fs.readFileSync(dataPath));
    } catch(err) {
      console.error('Error reading JSON:', err);
      return;
    }
  }

  if (index >= 0 && index < itineraries.length) {
    itineraries.splice(index, 1);
    try {
      fs.writeFileSync(dataPath, JSON.stringify(itineraries, null, 2));
    } catch(err) {
      console.error('Error writing JSON:', err);
    }
  }
});

// ---- APP EVENT HANDLERS ----

// Initialize the app when Electron is ready
app.whenReady().then(createMainWindow);

// Quit the app when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// Recreate window on macOS when dock icon is clicked
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
});