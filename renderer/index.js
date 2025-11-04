const { ipcRenderer } = require('electron');

const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');
const planTripBtn = document.getElementById('planTripBtn'); // Header button

let currentCountry = '';

// ---- SEARCH COUNTRY ----
searchBtn.addEventListener('click', async () => {
    const name = document.getElementById('countryInput').value.trim();
    if (!name) return alert('Please enter a country name');

    try {
        const response = await fetch(`https://restcountries.com/v3.1/name/${name}`);
        const data = await response.json();

        if (data && data.length > 0) {
            currentCountry = data[0].name.common;
            await displayCountry(data[0]);
        } else {
            alert('Country not found');
        }
    } catch (err) {
        console.error(err);
        alert('Error fetching country data');
    }
});

// ---- DISPLAY COUNTRY INFO ----
async function displayCountry(country) {
    const region = country.region || 'N/A';
    const continent = country.continents ? country.continents[0] : 'N/A';
    const population = country.population ? country.population.toLocaleString() : 'N/A';
    const area = country.area ? country.area.toLocaleString() + ' km²' : 'N/A';
    const languages = country.languages ? Object.values(country.languages).join(', ') : 'N/A';
    const timezones = country.timezones ? country.timezones.slice(0, 3).join(', ') + (country.timezones.length > 3 ? '...' : '') : 'N/A';
    const capital = country.capital ? country.capital[0] : 'N/A';
    const subregion = country.subregion || 'N/A';
    
    // Get currency information
    const currencyInfo = await getCurrencyInfo(country.currencies);

    resultDiv.innerHTML = `
        <div class="country-card">
            <div class="country-header">
                <h2>${country.name.common}</h2>
                <div class="country-badge">${region}</div>
            </div>

            <div class="country-details">
                <div class="detail-group">
                    <h3>📍 Basic Info</h3>
                    <div class="detail-content">
                        <strong>Capital:</strong> ${capital}<br>
                        <strong>Continent:</strong> ${continent}<br>
                        <strong>Subregion:</strong> ${subregion}
                    </div>
                </div>
                
                <div class="detail-group">
                    <h3>📊 Statistics</h3>
                    <div class="detail-content">
                        <strong>Population:</strong> ${population}<br>
                        <strong>Area:</strong> ${area}<br>
                        <strong>Timezones:</strong> ${timezones}
                    </div>
                </div>
                
                <div class="detail-group">
                    <h3>🗣️ Culture</h3>
                    <div class="detail-content">
                        <strong>Languages:</strong> ${languages}
                    </div>
                </div>

                <div class="detail-group">
                    <h3>💰 Currency</h3>
                    <div class="detail-content">
                        ${currencyInfo}
                    </div>
                </div>
            </div>

            <div class="country-images">
                <div class="flag-section">
                    <h3>🇺🇳 National Flag</h3>
                    <div class="images-wrapper">
                        <img src="${country.flags.png}" alt="Flag">
                    </div>
                </div>
                ${country.coatOfArms?.png ? `
                <div class="coat-section">
                    <h3>🏛️ Coat of Arms</h3>
                    <div class="images-wrapper">
                        <img src="${country.coatOfArms.png}" alt="Coat of Arms">
                    </div>
                </div>
                ` : ''}
            </div>

            <div class="map-container">
                <h3 class="section-title">🗺️ Location Map</h3>
                <div id="map" class="map"></div>
            </div>

            <div class="wiki-container">
                <div id="wiki-summary" class="wiki-summary">
                    <h3>📖 About ${country.name.common}</h3>
                    <p>Loading travel information...</p>
                </div>
            </div>
        </div>
    `;

    // ---- SHOW MAP ----
    if (country.latlng) {
        const [lat, lng] = country.latlng;
        const mapIframe = document.createElement('iframe');
        mapIframe.src = `https://www.google.com/maps?q=${lat},${lng}&hl=es;z=6&output=embed`;
        mapIframe.width = "100%";
        mapIframe.height = "100%";
        mapIframe.style.border = "none";
        mapIframe.loading = "lazy";
        document.getElementById('map').appendChild(mapIframe);
    }

    // ---- FETCH WIKIPEDIA TRAVEL INFO ----
    getCountrySummary(country.name.common);
}

// ---- GET CURRENCY INFORMATION ----
async function getCurrencyInfo(currencies) {
    if (!currencies) {
        return '<strong>Currency:</strong> Information not available';
    }

    try {
        const currencyCodes = Object.keys(currencies);
        if (currencyCodes.length === 0) {
            return '<strong>Currency:</strong> Information not available';
        }

        const currencyCode = currencyCodes[0];
        const currencyName = currencies[currencyCode].name;
        const currencySymbol = currencies[currencyCode].symbol || '';

        // Get exchange rate to MYR
        const exchangeRate = await getExchangeRate(currencyCode, 'MYR');
        
        if (exchangeRate) {
            return `
                <strong>Currency:</strong> ${currencyName} (${currencyCode}) ${currencySymbol}<br>
                <strong>Exchange Rate:</strong> 1 ${currencyCode} = ${exchangeRate.toFixed(4)} MYR<br>
                <strong>Sample Conversion:</strong><br>
                • 10 ${currencyCode} = ${(10 * exchangeRate).toFixed(2)} MYR<br>
                • 50 ${currencyCode} = ${(50 * exchangeRate).toFixed(2)} MYR<br>
                • 100 ${currencyCode} = ${(100 * exchangeRate).toFixed(2)} MYR
            `;
        } else {
            return `
                <strong>Currency:</strong> ${currencyName} (${currencyCode}) ${currencySymbol}<br>
                <em>Exchange rate information currently unavailable</em>
            `;
        }
    } catch (error) {
        console.error('Error fetching currency info:', error);
        return '<strong>Currency:</strong> Information not available';
    }
}

// ---- GET EXCHANGE RATE ----
async function getExchangeRate(fromCurrency, toCurrency) {
    try {
        // Using ExchangeRate-API (free tier)
        const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
        
        if (!response.ok) {
            throw new Error('Exchange rate API not available');
        }
        
        const data = await response.json();
        
        if (data.rates && data.rates[toCurrency]) {
            return data.rates[toCurrency];
        } else {
            // Fallback to Frankfurter API
            return await getExchangeRateFallback(fromCurrency, toCurrency);
        }
    } catch (error) {
        console.error('Error with primary exchange API:', error);
        // Try fallback API
        return await getExchangeRateFallback(fromCurrency, toCurrency);
    }
}

// ---- FALLBACK EXCHANGE RATE API ----
async function getExchangeRateFallback(fromCurrency, toCurrency) {
    try {
        // Using Frankfurter API (free, no API key needed)
        const response = await fetch(`https://api.frankfurter.app/latest?from=${fromCurrency}&to=${toCurrency}`);
        
        if (!response.ok) {
            throw new Error('Fallback exchange rate API not available');
        }
        
        const data = await response.json();
        return data.rates[toCurrency];
    } catch (error) {
        console.error('Error with fallback exchange API:', error);
        return null;
    }
}

// ---- FETCH WIKIPEDIA SUMMARY ----
async function getCountrySummary(countryName) {
  try {
    const wikiResponse = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(countryName)}`);
    
    if (!wikiResponse.ok) {
      throw new Error('Wikipedia not available');
    }
    
    const wikiData = await wikiResponse.json();

    if (wikiData.extract) {
      const wikiDiv = document.getElementById('wiki-summary');
      wikiDiv.innerHTML = `
        <h3>📖 About ${countryName}</h3>
        <p>${wikiData.extract}</p>
        <a href="${wikiData.content_urls.desktop.page}" target="_blank">Read more on Wikipedia →</a>
      `;
    }
  } catch (err) {
    console.error('Error fetching Wikipedia summary:', err);
    const wikiDiv = document.getElementById('wiki-summary');
    wikiDiv.innerHTML = `
      <h3>📖 About ${countryName}</h3>
      <p>Travel information is currently unavailable. Please check back later or visit Wikipedia for more details about ${countryName}.</p>
      <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(countryName)}" target="_blank">Try Wikipedia →</a>
    `;
  }
}

// ---- PLAN TRIP BUTTON FUNCTION ----
planTripBtn.addEventListener('click', () => {
    if (!currentCountry) {
        alert('Please search for a country first!');
        return;
    }
    ipcRenderer.send('open-itinerary-window', currentCountry);
});