/**
 * Практическая работа по определению IP-адреса и геолокации
 * Использует Fetch API для получения данных с внешних сервисов
 */

// Получаем элементы DOM
const statusElement = document.getElementById('status');
const ipElement = document.getElementById('ip');
const countryElement = document.getElementById('country');
const regionElement = document.getElementById('region');
const cityElement = document.getElementById('city');
const timezoneElement = document.getElementById('timezone');
const localTimeElement = document.getElementById('localtime');
const updateButton = document.getElementById('update-btn');

// Переменная для хранения интервала обновления времени
let timeUpdateInterval = null;

/**
 * Устанавливает статус загрузки на странице
 * @param {string} message - Текст сообщения
 * @param {string} type - Тип сообщения: 'loading', 'success' или 'error'
 */
function setStatus(message, type = 'loading') {
    statusElement.textContent = message;
    statusElement.className = type;
}

/**
 * Обновляет отображение локального времени для заданного часового пояса
 * @param {string} timezone - Часовой пояс (например "Europe/Moscow")
 */
function updateLocalTime(timezone) {
    try {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('ru-RU', {
            timeZone: timezone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        localTimeElement.textContent = formatter.format(now);
    } catch (error) {
        localTimeElement.textContent = 'Ошибка';
    }
}

/**
 * Получает IP-адрес пользователя с помощью API ipify.org
 * @returns {Promise<string>} IP-адрес
 */
async function getIPAddress() {
    try {
        // Используем Fetch API для получения IP-адреса
        const response = await fetch('https://api.ipify.org/?format=json');
        
        // Проверяем успешность запроса
        if (!response.ok) {
            throw new Error(`Ошибка API: ${response.status}`);
        }
        
        // Парсим JSON ответ
        const data = await response.json();
        return data.ip;
        
    } catch (error) {
        // Обрабатываем ошибки сети
        if (!navigator.onLine) {
            throw new Error('Нет подключения к интернету');
        }
        throw new Error(`Не удалось получить IP: ${error.message}`);
    }
}

/**
 * Получает информацию о геолокации по IP-адресу
 * @param {string} ip - IP-адрес
 * @returns {Promise<Object>} Данные геолокации
 */
async function getGeoInfo(ip) {
    try {
        // Используем Fetch API для получения геоданных
        const response = await fetch(`https://ipinfo.io/${ip}/geo`);
        
        // Проверяем успешность запроса
        if (!response.ok) {
            throw new Error(`Ошибка API: ${response.status}`);
        }
        
        // Парсим JSON ответ
        const data = await response.json();
        return data;
        
    } catch (error) {
        throw new Error(`Не удалось получить геолокацию: ${error.message}`);
    }
}

/**
 * Отображает полученные данные на странице
 * @param {string} ip - IP-адрес
 * @param {Object} geoData - Данные геолокации
 */
function displayData(ip, geoData) {
    // Отображаем основную информацию
    ipElement.textContent = ip || '-';
    countryElement.textContent = geoData.country || 'Неизвестно';
    regionElement.textContent = geoData.region || 'Неизвестно';
    cityElement.textContent = geoData.city || 'Неизвестно';
    timezoneElement.textContent = geoData.timezone || 'Неизвестно';
    
    // Если есть часовой пояс, обновляем время
    if (geoData.timezone) {
        // Останавливаем предыдущий интервал
        if (timeUpdateInterval) {
            clearInterval(timeUpdateInterval);
        }
        
        // Обновляем время сразу и запускаем интервал
        updateLocalTime(geoData.timezone);
        timeUpdateInterval = setInterval(() => {
            updateLocalTime(geoData.timezone);
        }, 1000);
    } else {
        localTimeElement.textContent = 'Неизвестно';
    }
}

/**
 * Основная функция для получения и отображения всех данных
 */
async function loadAllData() {
    // Устанавливаем статус загрузки
    setStatus('Получение IP-адреса...', 'loading');
    
    // Блокируем кнопку во время загрузки
    updateButton.disabled = true;
    updateButton.textContent = 'Загрузка...';
    
    try {
        // 1. Получаем IP-адрес
        const ip = await getIPAddress();
        
        // 2. Получаем данные геолокации
        setStatus('Получение геолокации...', 'loading');
        const geoData = await getGeoInfo(ip);
        
        // 3. Отображаем данные на странице
        displayData(ip, geoData);
        
        // 4. Устанавливаем статус успеха
        setStatus('Данные успешно получены!', 'success');
        
    } catch (error) {
        // Обрабатываем ошибки
        setStatus(`Ошибка: ${error.message}`, 'error');
        
        // Сбрасываем данные на странице
        ipElement.textContent = '-';
        countryElement.textContent = '-';
        regionElement.textContent = '-';
        cityElement.textContent = '-';
        timezoneElement.textContent = '-';
        localTimeElement.textContent = '-';
        
        // Останавливаем обновление времени
        if (timeUpdateInterval) {
            clearInterval(timeUpdateInterval);
            timeUpdateInterval = null;
        }
        
    } finally {
        // Разблокируем кнопку в любом случае
        updateButton.disabled = false;
        updateButton.textContent = 'Обновить данные';
    }
}

/**
 * Инициализация приложения
 */
function initApp() {
    // Обработчик для кнопки обновления
    updateButton.addEventListener('click', loadAllData);
    
    // Запускаем загрузку данных при загрузке страницы
    loadAllData();
    
    // Обработчики для отслеживания состояния сети
    window.addEventListener('online', () => {
        setStatus('Подключение восстановлено. Обновляю данные...', 'loading');
        loadAllData();
    });
    
    window.addEventListener('offline', () => {
        setStatus('Отсутствует подключение к интернету', 'error');
        
        // Останавливаем обновление времени
        if (timeUpdateInterval) {
            clearInterval(timeUpdateInterval);
            timeUpdateInterval = null;
        }
    });
}

// Запускаем приложение при загрузке страницы
document.addEventListener('DOMContentLoaded', initApp);