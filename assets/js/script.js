// Weather Dashboard - Simple Version
// Using basic concepts from the bootcamp course

const apiKey = '294140cb757234280c3149e5d9d49e4d';

// Get DOM elements
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchHistory = document.getElementById('search-history');
const clearHistoryBtn = document.getElementById('clear-history');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const welcomeDiv = document.getElementById('welcome-message');
const weatherContent = document.getElementById('weather-content');

// Current weather elements
const currentCity = document.getElementById('current-city');
const currentDate = document.getElementById('current-date');
const currentIcon = document.getElementById('current-icon');
const currentTemp = document.getElementById('current-temp');
const currentWind = document.getElementById('current-wind');
const currentHumidity = document.getElementById('current-humidity');
const currentFeelsLike = document.getElementById('current-feels-like');
const currentDescription = document.getElementById('current-description');

// Forecast container
const forecastContainer = document.getElementById('forecast-container');

// Search history array
let searchHistoryArray = [];

// Initialize the app
function init() {
    // Make sure loading is hidden on start
    hideLoading();
    hideError();
    
    loadSearchHistory();
    setupEventListeners();
}

// Setup event listeners
function setupEventListeners() {
    searchForm.addEventListener('submit', handleSearchSubmit);
    clearHistoryBtn.addEventListener('click', clearSearchHistory);
}

// Handle form submission
function handleSearchSubmit(event) {
    event.preventDefault();
    const city = searchInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    searchWeather(city);
}

// Main search function
function searchWeather(city) {
    showLoading();
    
    // Step 1: Get coordinates from city name
    const geocodingUrl = 'https://api.openweathermap.org/geo/1.0/direct?q=' + city + '&limit=1&appid=' + apiKey;
    
    fetch(geocodingUrl)
        .then(function(response) {
            if (!response.ok) {
                throw new Error('Network response was not ok: ' + response.status);
            }
            return response.json();
        })
        .then(function(data) {
            if (!data || data.length === 0) {
                throw new Error('City not found. Please check spelling and try again.');
            }
            
            const lat = data[0].lat;
            const lon = data[0].lon;
            const cityName = data[0].name;
            const country = data[0].country;
            
            // Step 2: Get weather data
            return getWeatherData(lat, lon, cityName, country);
        })
        .then(function(weatherData) {
            displayWeatherData(weatherData);
            hideLoading();
            hideError();
            showWeatherContent();
        })
        .catch(function(error) {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to get weather data. Please try again.');
        });
}

// Get weather data
function getWeatherData(lat, lon, cityName, country) {
    const weatherUrl = 'https://api.openweathermap.org/data/2.5/forecast?lat=' + lat + '&lon=' + lon + '&appid=' + apiKey + '&units=imperial';
    
    return fetch(weatherUrl)
        .then(function(response) {
            if (!response.ok) {
                throw new Error('Network response was not ok: ' + response.status);
            }
            return response.json();
        })
        .then(function(data) {
            // Add city info to the data
            data.cityName = cityName;
            data.country = country;
            
            // Save to history
            saveToHistory(cityName + ', ' + country);
            
            return data;
        });
}

// Display weather data
function displayWeatherData(weatherData) {
    const current = weatherData.list[0];
    const today = new Date();
    
    // Update current weather
    currentCity.textContent = weatherData.cityName + ', ' + weatherData.country;
    currentDate.textContent = formatDate(today);
    
    // Weather icon
    const iconCode = current.weather[0].icon;
    currentIcon.src = 'https://openweathermap.org/img/w/' + iconCode + '.png';
    currentIcon.alt = current.weather[0].description;
    
    // Temperature and conditions
    currentTemp.textContent = Math.round(current.main.temp) + '°F';
    currentWind.textContent = current.wind.speed + ' MPH';
    currentHumidity.textContent = current.main.humidity + '%';
    currentFeelsLike.textContent = Math.round(current.main.feels_like) + '°F';
    currentDescription.textContent = current.weather[0].description;
    
    // Clear search input
    searchInput.value = '';
    
    // Display 5-day forecast
    displayForecast(weatherData.list);
}

// Display 5-day forecast
function displayForecast(forecastList) {
    forecastContainer.innerHTML = '';
    
    // Get one forecast per day (every 8th item = 24 hours / 3 hours)
    for (let i = 7; i < forecastList.length; i += 8) {
        if (forecastContainer.children.length >= 5) break;
        
        const forecast = forecastList[i];
        const card = createForecastCard(forecast);
        forecastContainer.appendChild(card);
    }
}

// Create forecast card
function createForecastCard(forecast) {
    const date = new Date(forecast.dt * 1000);
    const iconCode = forecast.weather[0].icon;
    
    const card = document.createElement('div');
    card.className = 'forecast-card';
    
    card.innerHTML = 
        '<div class="forecast-date">' + formatForecastDate(date) + '</div>' +
        '<img class="weather-icon" src="https://openweathermap.org/img/w/' + iconCode + '.png" alt="' + forecast.weather[0].description + '" />' +
        '<div class="forecast-temp">' +
            '<span class="forecast-temp-high">' + Math.round(forecast.main.temp_max) + '°</span> / ' +
            '<span class="forecast-temp-low">' + Math.round(forecast.main.temp_min) + '°</span>' +
        '</div>' +
        '<div class="text-sm">' + forecast.weather[0].main + '</div>' +
        '<div class="text-xs text-secondary">💧 ' + forecast.main.humidity + '% | 💨 ' + forecast.wind.speed + ' MPH</div>';
    
    return card;
}

// Save to search history
function saveToHistory(cityString) {
    // Remove if already exists
    const index = searchHistoryArray.indexOf(cityString);
    if (index > -1) {
        searchHistoryArray.splice(index, 1);
    }
    
    // Add to beginning
    searchHistoryArray.unshift(cityString);
    
    // Keep only 8 items
    if (searchHistoryArray.length > 8) {
        searchHistoryArray = searchHistoryArray.slice(0, 8);
    }
    
    // Save to localStorage
    localStorage.setItem('weatherHistory', JSON.stringify(searchHistoryArray));
    
    // Update display
    renderSearchHistory();
}

// Load search history from localStorage
function loadSearchHistory() {
    const saved = localStorage.getItem('weatherHistory');
    if (saved) {
        searchHistoryArray = JSON.parse(saved);
    }
    renderSearchHistory();
}

// Display search history
function renderSearchHistory() {
    searchHistory.innerHTML = '';
    
    if (searchHistoryArray.length === 0) {
        searchHistory.innerHTML = '<p class="text-secondary text-sm">No recent searches</p>';
        clearHistoryBtn.classList.add('d-none');
        return;
    }
    
    for (let i = 0; i < searchHistoryArray.length; i++) {
        const button = document.createElement('button');
        button.className = 'history-btn';
        button.textContent = searchHistoryArray[i];
        button.setAttribute('data-city', searchHistoryArray[i]);
        
        // Add click event - simpler approach
        button.addEventListener('click', function() {
            const fullCityName = this.getAttribute('data-city');
            const city = fullCityName.split(',')[0].trim();
            searchWeather(city);
        });
        
        searchHistory.appendChild(button);
    }
    
    clearHistoryBtn.classList.remove('d-none');
}

// Clear search history
function clearSearchHistory() {
    searchHistoryArray = [];
    localStorage.removeItem('weatherHistory');
    renderSearchHistory();
}

// Show/hide functions
function showLoading() {
    loadingDiv.classList.remove('d-none');
    loadingDiv.style.display = 'block';
    hideError();
    hideWelcome();
}

function hideLoading() {
    loadingDiv.classList.add('d-none');
    loadingDiv.style.display = 'none';
}

function showError(message) {
    errorText.textContent = message;
    errorDiv.classList.remove('d-none');
    hideWelcome();
    hideWeatherContent();
}

function hideError() {
    errorDiv.classList.add('d-none');
}

function hideWelcome() {
    welcomeDiv.classList.add('d-none');
}

function showWeatherContent() {
    weatherContent.classList.remove('d-none');
    hideWelcome();
}

function hideWeatherContent() {
    weatherContent.classList.add('d-none');
}

// Date formatting functions
function formatDate(date) {
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    return date.toLocaleDateString('en-US', options);
}

function formatForecastDate(date) {
    const options = {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    };
    return date.toLocaleDateString('en-US', options);
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', init);