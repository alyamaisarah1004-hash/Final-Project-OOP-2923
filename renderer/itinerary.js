const { ipcRenderer } = require('electron');

let selectedCountry = '';

// Receive the country name from the main process
ipcRenderer.on('country-selected', (event, country) => {
    selectedCountry = country;
    document.getElementById('title').textContent = `Create Itinerary for ${country}`;
});

// Save button click
document.getElementById('itineraryForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const date = document.getElementById('dateInput').value;
    const duration = document.getElementById('durationInput').value;
    const plan = document.getElementById('planInput').value.trim();
    const theme = document.getElementById('themeInput').value;
    const transport = document.getElementById('transportInput').value;
    const budget = document.getElementById('budgetInput').value;
    const notes = document.getElementById('notesInput').value.trim();
    const attractions = document.getElementById('attractionsInput').value.trim();
    const packing = document.getElementById('packingInput').value.trim();

    if (!date || !duration || !budget) {
        alert('Please fill all required fields (Date, Duration, and Budget in MYR).'); // Updated message
        return;
    }

    const itineraryData = {
        country: selectedCountry,
        date,
        duration,
        plan,
        theme,
        transport,
        budget,
        notes,
        attractions,
        packing
    };

// Update the country-selected handler to show country display
ipcRenderer.on('country-selected', (event, country) => {
    selectedCountry = country;
    if (country) {
        document.getElementById('title').textContent = `Create Itinerary for ${country}`;
        document.getElementById('displayCountryName').textContent = country;
        document.getElementById('countryDisplay').style.display = 'block';
    } else {
        document.getElementById('title').textContent = `Create New Itinerary`;
        document.getElementById('countryDisplay').style.display = 'none';
    }
});

ipcRenderer.send('save-itinerary', itineraryData);
alert('Itinerary saved!');
// Optional: clear form
document.getElementById('itineraryForm').reset();

});

// Back button click
document.getElementById('backBtn').addEventListener('click', () => {
    window.location.href = 'index.html'; // back to main page
});
