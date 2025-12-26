// finance.js
class FinanceWidget {
    constructor(baseCurrency = 'USD') {
        this.baseCurrency = baseCurrency;
        this.data = null;
        this.isLoading = false;
        this.cacheDuration = 5 * 60 * 1000; // 5 минут кэша
        this.lastFetchTime = 0;
    }
    
    // Получение курсов валют
    async fetchExchangeRates() {
        const now = Date.now();
        
        // Проверяем кэш
        if (this.data && now - this.lastFetchTime < this.cacheDuration) {
            return this.data;
        }
        
        this.isLoading = true;
        
        try {
            // Проверяем наличие API ключа
            const CONFIG = window.CONFIG || {};
            const apikey = '3563f4e250f471ea3ce900b3';
            
            if (!apikey || apikey.includes('ваш_ключ')) {
                console.warn('API ключ для курсов валют не настроен, используем демо-данные');
                this.data = this.getDemoData();
                this.lastFetchTime = now;
                this.isLoading = false;
                return this.data;
            }
            
            // Пробуем основной API (ExchangeRate-API)
            try {
                const url = `https://v6.exchangerate-api.com/v6/${apikey}/latest/${this.baseCurrency}`;
                const response = await fetch(url);
                
                if (!response.ok) {
                    throw new Error(`Ошибка API: ${response.status}`);
                }
                
                const exchangeData = await response.json();
                
                if (exchangeData.result !== 'success') {
                    throw new Error('Ошибка в данных API');
                }
                
                // Получаем курсы криптовалют
                let cryptoData = {};
                try {
                    cryptoData = await this.fetchCryptoPrices();
                } catch (cryptoError) {
                    console.warn('Ошибка получения криптовалют:', cryptoError);
                }
                
                this.data = {
                    base: exchangeData.base_code || this.baseCurrency,
                    rates: this.processExchangeRates(exchangeData.conversion_rates),
                    crypto: cryptoData,
                    last_updated: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
                };
                
            } catch (apiError) {
                console.warn('Ошибка основного API, пробуем альтернативный:', apiError);
                
                // Пробуем альтернативный API (Frankfurter)
                const altUrl = `https://api.frankfurter.app/latest?base=${this.baseCurrency}`;
                const altResponse = await fetch(altUrl);
                
                if (!altResponse.ok) {
                    throw new Error('Оба API недоступны');
                }
                
                const altData = await altResponse.json();
                
                this.data = {
                    base: altData.base || this.baseCurrency,
                    rates: this.processExchangeRates(altData.rates),
                    crypto: {},
                    last_updated: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + ' (alt)'
                };
            }
            
            this.lastFetchTime = now;
            this.isLoading = false;
            
            // Кэшируем
            this.saveToLocalStorage();
            
            return this.data;
            
        } catch (error) {
            console.error('Все API недоступны, используем демо-данные:', error);
            this.data = this.getDemoData();
            this.lastFetchTime = now;
            this.isLoading = false;
            return this.data;
        }
    }
    
    // Демо-данные для финансов
    getDemoData() {
        const baseRate = {
            'USD': 92.5,
            'EUR': 100.8,
            'GBP': 117.3,
            'CNY': 12.9,
            'JPY': 0.62,
            'RUB': 1.0
        };
        
        const rates = {};
        Object.keys(baseRate).forEach(currency => {
            if (currency !== this.baseCurrency) {
                // Конвертируем демо-курсы для текущей базовой валюты
                const rate = this.baseCurrency === 'RUB' ? 
                    baseRate[currency] : 
                    (1 / baseRate[this.baseCurrency]) * baseRate[currency] * (Math.random() * 0.1 + 0.95);
                
                rates[currency] = {
                    rate: parseFloat(rate.toFixed(4)),
                    change: this.getRandomChange()
                };
            }
        });
        
        return {
            base: this.baseCurrency,
            rates: rates,
            crypto: {
                bitcoin: { [this.baseCurrency.toLowerCase()]: this.baseCurrency === 'RUB' ? 3500000 : 35000 },
                ethereum: { [this.baseCurrency.toLowerCase()]: this.baseCurrency === 'RUB' ? 230000 : 2300 }
            },
            last_updated: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + ' (demo)'
        };
    }
    
    // Получение цен на криптовалюты
    async fetchCryptoPrices() {
        try {
            const CONFIG = window.CONFIG || {};
            const cryptoIds = CONFIG.CRYPTO_CURRENCIES?.join(',') || 'bitcoin,ethereum';
            const vsCurrency = this.baseCurrency.toLowerCase();
            
            const url = `https://api.coingecko.com/api/v3/simple/price?ids=${cryptoIds}&vs_currencies=${vsCurrency}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Ошибка API криптовалют: ${response.status}`);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error('Ошибка при получении курсов криптовалют:', error);
            return {};
        }
    }
    
    // Сохранение в localStorage
    saveToLocalStorage() {
        try {
            const cacheData = {
                data: this.data,
                timestamp: Date.now(),
                baseCurrency: this.baseCurrency
            };
            localStorage.setItem(`finance_cache_${this.baseCurrency}`, JSON.stringify(cacheData));
        } catch (e) {
            console.error('Ошибка сохранения в кэш:', e);
        }
    }
    
    // Загрузка из localStorage
    loadFromLocalStorage() {
        try {
            const cached = localStorage.getItem(`finance_cache_${this.baseCurrency}`);
            if (cached) {
                const { data, timestamp } = JSON.parse(cached);
                const now = Date.now();
                if (now - timestamp < this.cacheDuration) {
                    return data;
                }
            }
        } catch (e) {
            console.error('Ошибка загрузки из кэша:', e);
        }
        return null;
    }
    
    // Обработка курсов валют
    processExchangeRates(rates) {
        const CONFIG = window.CONFIG || {};
        const selectedCurrencies = CONFIG.CURRENCIES || ['USD', 'EUR', 'GBP', 'CNY', 'JPY'];
        
        const processedRates = {};
        
        selectedCurrencies.forEach(currency => {
            if (rates[currency] && currency !== this.baseCurrency) {
                processedRates[currency] = {
                    rate: parseFloat(rates[currency].toFixed(4)),
                    change: this.getRandomChange()
                };
            }
        });
        
        return processedRates;
    }
    
    // Генерация случайного изменения
    getRandomChange() {
        const change = (Math.random() - 0.5) * 2;
        return {
            value: Math.abs(change).toFixed(2),
            isPositive: change >= 0
        };
    }
    
    // Создание HTML виджета финансов
    async createWidgetHTML() {
        if (this.isLoading) {
            return `
                <div class="widget finance-widget" data-widget-type="finance">
                    <div class="widget-header">
                        <div class="widget-title">
                            <i class="fas fa-chart-line"></i>
                            <h3>Финансы</h3>
                        </div>
                        <div class="widget-actions">
                            <button class="widget-action refresh-btn" title="Обновить">
                                <i class="fas fa-sync-alt"></i>
                            </button>
                        </div>
                    </div>
                    <div class="widget-content loading">
                        <div class="spinner"></div>
                    </div>
                </div>
            `;
        }
        
        // Если данных нет, загружаем их
        if (!this.data) {
            await this.fetchExchangeRates();
        }
        
        const currencies = Object.entries(this.data.rates || {});
        const crypto = this.data.crypto || {};
        
        return `
            <div class="widget finance-widget" data-widget-type="finance">
                <div class="widget-header">
                    <div class="widget-title">
                        <i class="fas fa-chart-line"></i>
                        <h3>Финансы</h3>
                    </div>
                    <div class="widget-actions">
                        <button class="widget-action refresh-btn" title="Обновить">
                            <i class="fas fa-sync-alt"></i>
                        </button>
                    </div>
                </div>
                <div class="widget-content">
                    <div class="currency-selector">
                        <label>Базовая валюта:</label>
                        <select class="base-currency-selector">
                            ${['RUB', 'USD', 'EUR', 'GBP', 'JPY', 'CNY'].map(currency => 
                                `<option value="${currency}" ${currency === this.data.base ? 'selected' : ''}>
                                    ${currency}
                                </option>`
                            ).join('')}
                        </select>
                    </div>
                    
                    <div class="currencies-list">
                        ${currencies.length > 0 ? 
                            currencies.map(([currency, data]) => {
                                const rate = data.rate.toFixed(4);
                                const changeValue = data.change.value;
                                const isPositive = data.change.isPositive;
                                
                                return `
                                    <div class="currency">
                                        <div class="currency-info">
                                            <div class="currency-icon ${currency.toLowerCase()}">
                                                ${this.getCurrencySymbol(currency)}
                                            </div>
                                            <div>
                                                <p class="currency-name">${currency}/${this.data.base}</p>
                                                <p class="currency-code">${this.getCurrencyName(currency)}</p>
                                            </div>
                                        </div>
                                        <div>
                                            <p class="currency-rate">${rate}</p>
                                            <p class="currency-change ${isPositive ? 'positive' : 'negative'}">
                                                <i class="fas fa-arrow-${isPositive ? 'up' : 'down'}"></i>
                                                ${Math.abs(changeValue)}%
                                            </p>
                                        </div>
                                    </div>
                                `;
                            }).join('') :
                            '<p class="no-data">Данные о курсах валют временно недоступны</p>'
                        }
                    </div>
                    
                    ${Object.keys(crypto).length > 0 ? `
                        <div class="crypto-section">
                            <h4>Криптовалюты</h4>
                            ${Object.entries(crypto).map(([cryptoId, prices]) => {
                                const price = prices[this.baseCurrency.toLowerCase()];
                                const cryptoName = this.getCryptoName(cryptoId);
                                const iconClass = cryptoId === 'bitcoin' ? 'btc' : cryptoId === 'ethereum' ? 'eth' : 'crypto';
                                
                                return `
                                    <div class="currency">
                                        <div class="currency-info">
                                            <div class="currency-icon ${iconClass}">
                                                ${this.getCryptoIcon(cryptoId)}
                                            </div>
                                            <div>
                                                <p class="currency-name">${cryptoName}</p>
                                                <p class="currency-code">${cryptoId.toUpperCase()}</p>
                                            </div>
                                        </div>
                                        <div>
                                            <p class="currency-rate">${price?.toLocaleString('ru-RU') || '—'}</p>
                                            <p class="currency-change ${Math.random() > 0.5 ? 'positive' : 'negative'}">
                                                <i class="fas fa-arrow-${Math.random() > 0.5 ? 'up' : 'down'}"></i>
                                                ${(Math.random() * 5).toFixed(2)}%
                                            </p>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    ` : ''}
                    
                    <div class="finance-footer">
                        <p class="last-updated">Обновлено: ${this.data.last_updated}</p>
                        ${!window.CONFIG?.EXCHANGE_API_KEY || window.CONFIG.EXCHANGE_API_KEY.includes('ваш_ключ') ? 
                            '<p class="demo-warning"><i class="fas fa-info-circle"></i> Используются демо-данные</p>' : 
                            ''
                        }
                    </div>
                </div>
            </div>
        `;
    }
    
    // Получение символа валюты
    getCurrencySymbol(code) {
        const symbols = {
            'USD': '$',
            'EUR': '€',
            'GBP': '£',
            'JPY': '¥',
            'CNY': '¥',
            'RUB': '₽'
        };
        return symbols[code] || code;
    }
    
    // Получение названия валюты
    getCurrencyName(code) {
        const names = {
            'USD': 'Доллар США',
            'EUR': 'Евро',
            'GBP': 'Фунт стерлингов',
            'JPY': 'Японская иена',
            'CNY': 'Китайский юань',
            'RUB': 'Российский рубль'
        };
        return names[code] || code;
    }
    
    // Получение названия криптовалюты
    getCryptoName(id) {
        const names = {
            'bitcoin': 'Bitcoin',
            'ethereum': 'Ethereum',
            'cardano': 'Cardano',
            'solana': 'Solana',
            'polkadot': 'Polkadot'
        };
        return names[id] || id;
    }
    
    // Получение иконки криптовалюты
    getCryptoIcon(id) {
        const icons = {
            'bitcoin': '₿',
            'ethereum': 'Ξ',
            'cardano': '₳',
            'solana': '◎',
            'polkadot': '●'
        };
        return icons[id] || 'C';
    }
    
    // Обновление виджета
    async updateWidget() {
        try {
            await this.fetchExchangeRates();
            return await this.createWidgetHTML();
        } catch (error) {
            console.error('Ошибка обновления финансов:', error);
            return this.createErrorHTML(error.message);
        }
    }
    
    // Создание HTML с ошибкой
    createErrorHTML(message) {
        return `
            <div class="widget finance-widget">
                <div class="widget-header">
                    <div class="widget-title">
                        <i class="fas fa-chart-line"></i>
                        <h3>Финансы</h3>
                    </div>
                    <div class="widget-actions">
                        <button class="widget-action refresh-btn" title="Обновить">
                            <i class="fas fa-sync-alt"></i>
                        </button>
                    </div>
                </div>
                <div class="widget-content">
                    <div class="message error">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>${message}</p>
                    </div>
                    <button class="btn btn-secondary retry-btn">Повторить</button>
                </div>
            </div>
        `;
    }
}