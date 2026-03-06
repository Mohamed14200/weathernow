import React, { useState, useEffect, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Search, 
  Wind, 
  Droplets, 
  Thermometer, 
  Cloud, 
  Sun, 
  CloudRain, 
  CloudLightning, 
  CloudSnow, 
  MapPin,
  Loader2,
  AlertCircle,
  Navigation,
  Heart,
  Trash2,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Menu,
  X,
  Bell,
  BellOff,
  Languages,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ForecastDay {
  date: string;
  dayName: string;
  temp: number;
  condition: string;
}

interface WeatherData {
  city: string;
  country: string;
  temperature: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  feelsLike: number;
  high: number;
  low: number;
  lastUpdated: string;
  isSevere?: boolean;
  severeMessage?: string;
  forecast?: ForecastDay[];
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('weather_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    const saved = localStorage.getItem('weather_notifications');
    return saved ? JSON.parse(saved) : true;
  });
  const [language, setLanguage] = useState<'ar' | 'en'>(() => {
    const saved = localStorage.getItem('weather_lang');
    return (saved as 'ar' | 'en') || 'ar';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('weather_theme');
    return (saved as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('weather_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('weather_notifications', JSON.stringify(notificationsEnabled));
  }, [notificationsEnabled]);

  useEffect(() => {
    localStorage.setItem('weather_lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('weather_theme', theme);
  }, [theme]);

  const fetchWeather = useCallback(async (query: string) => {
    if (!query) return;
    setLoading(true);
    setError(null);
    setIsSidebarOpen(false);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { text: `Search for the current real-time weather in the specific location: "${query}".` },
          { text: `Based on the search results, provide the weather details for the EXACT location requested ("${query}"). 
          Do NOT generalize to a nearby larger city or province capital if specific data for "${query}" is available.
          Include a 7-day forecast (including today).
          Return the data in the following JSON format ONLY. 
          Ensure the city name is the specific town/city name in ${language === 'ar' ? 'Arabic' : 'English'}.
          
          JSON Format:
          {
            "city": "${language === 'ar' ? 'اسم المدينة' : 'City Name'}",
            "country": "${language === 'ar' ? 'الدولة' : 'Country'}",
            "temperature": 25,
            "condition": "Sunny/Cloudy/Rainy/Snowy/Stormy",
            "description": "${language === 'ar' ? 'وصف الجو' : 'Weather description'}",
            "humidity": 40,
            "windSpeed": 15,
            "feelsLike": 26,
            "high": 28,
            "low": 20,
            "lastUpdated": "الوقت الحالي",
            "isSevere": false,
            "severeMessage": "",
            "forecast": [
              { "date": "2024-03-06", "dayName": "${language === 'ar' ? 'اليوم' : 'Day'}", "temp": 25, "condition": "Sunny" },
              ... (7 days)
            ]
          }` }
        ],
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text;
      if (!text) throw new Error(language === 'ar' ? "لم يتم استلام بيانات من الخادم" : "No data received from server");
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error(language === 'ar' ? "تنسيق البيانات غير صحيح" : "Invalid data format");
      
      const data = JSON.parse(jsonMatch[0]) as WeatherData;
      setWeather(data);
    } catch (err: any) {
      console.error(err);
      setError(language === 'ar' 
        ? "تعذر الحصول على معلومات الطقس لـ " + query + ". يرجى التأكد من الاسم والمحاولة مرة أخرى."
        : "Could not get weather info for " + query + ". Please check the name and try again.");
    } finally {
      setLoading(false);
    }
  }, [language]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      fetchWeather(searchQuery);
    }
  };

  const handleCurrentLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await fetchWeather(`${latitude}, ${longitude}`);
        },
        () => {
          setError(language === 'ar' ? "تعذر الوصول إلى موقعك. يرجى البحث يدوياً." : "Could not access location. Please search manually.");
          setLoading(false);
        }
      );
    }
  };

  const toggleFavorite = (city: string) => {
    setFavorites(prev => 
      prev.includes(city) ? prev.filter(c => c !== city) : [...prev, city]
    );
  };

  // Initial load
  useEffect(() => {
    fetchWeather(language === 'ar' ? "الجزائر العاصمة" : "Algiers");
  }, [fetchWeather]);

  const getWeatherIcon = (condition: string, size: string = "w-16 h-16") => {
    const c = condition.toLowerCase();
    if (c.includes('sun') || c.includes('clear')) return <Sun className={cn(size, "text-yellow-400")} />;
    if (c.includes('rain')) return <CloudRain className={cn(size, "text-blue-400")} />;
    if (c.includes('storm') || c.includes('lightning')) return <CloudLightning className={cn(size, "text-purple-400")} />;
    if (c.includes('snow')) return <CloudSnow className={cn(size, "text-white")} />;
    return <Cloud className={cn(size, "text-gray-400")} />;
  };

  const getBackgroundClass = (condition: string | undefined) => {
    if (!condition) return 'weather-gradient-default';
    const c = condition.toLowerCase();
    if (c.includes('sun') || c.includes('clear')) return 'weather-gradient-sunny';
    if (c.includes('rain')) return 'weather-gradient-rainy';
    if (c.includes('cloud')) return 'weather-gradient-cloudy';
    return 'weather-gradient-default';
  };

  const isFavorite = weather && favorites.includes(weather.city);

  return (
    <div className={cn(
      "min-h-screen transition-all duration-1000 flex flex-col items-center p-4 relative overflow-hidden",
      theme === 'dark' ? getBackgroundClass(weather?.condition) : 'bg-zinc-50',
      language === 'ar' ? 'font-sans' : 'font-sans'
    )} dir={language === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={{ x: language === 'ar' ? '100%' : '-100%' }}
        animate={{ x: isSidebarOpen ? 0 : (language === 'ar' ? '100%' : '-100%') }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={cn(
          "absolute top-0 h-full w-80 z-50 p-6 flex flex-col space-y-8 border-white/10",
          language === 'ar' ? "right-0 border-l" : "left-0 border-r",
          theme === 'dark' ? "bg-zinc-900/95" : "bg-white/95"
        )}
      >
        <div className="flex justify-between items-center">
          <h3 className={cn("text-xl font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
            {language === 'ar' ? 'القائمة' : 'Menu'}
          </h3>
          <button onClick={() => setIsSidebarOpen(false)} className="text-zinc-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6 flex-1 overflow-y-auto scrollbar-hide">
          {/* Favorites */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-zinc-500 uppercase tracking-widest">
              <span>{language === 'ar' ? 'المدن المفضلة' : 'Favorites'}</span>
              <Heart className="w-4 h-4" />
            </div>
            {favorites.length === 0 ? (
              <p className="text-zinc-600 text-sm text-center py-4 italic">
                {language === 'ar' ? 'لا توجد مدن مفضلة بعد' : 'No favorites yet'}
              </p>
            ) : (
              <div className="space-y-2">
                {favorites.map(city => (
                  <div key={city} className="flex items-center gap-2 group">
                    <button
                      onClick={() => fetchWeather(city)}
                      className={cn(
                        "flex-1 flex items-center justify-between p-3 rounded-xl transition-colors",
                        theme === 'dark' ? "bg-white/5 hover:bg-white/10 text-white" : "bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
                      )}
                    >
                      <span className="text-sm">{city}</span>
                      <ChevronRight className={cn("w-4 h-4", language === 'ar' ? "" : "rotate-180")} />
                    </button>
                    <button
                      onClick={() => toggleFavorite(city)}
                      className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="space-y-4 pt-6 border-t border-white/5">
            <div className="flex items-center justify-between text-sm text-zinc-500 uppercase tracking-widest">
              <span>{language === 'ar' ? 'الإعدادات' : 'Settings'}</span>
            </div>
            
            {/* Language Toggle */}
            <button
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl transition-colors",
                theme === 'dark' ? "bg-white/5 text-white" : "bg-zinc-100 text-zinc-900"
              )}
            >
              <div className="flex items-center gap-3">
                <Languages className="w-5 h-5 text-blue-400" />
                <span className="text-sm">{language === 'ar' ? 'اللغة' : 'Language'}</span>
              </div>
              <span className="text-xs font-bold uppercase">{language === 'ar' ? 'العربية' : 'English'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl transition-colors",
                theme === 'dark' ? "bg-white/5 text-white" : "bg-zinc-100 text-zinc-900"
              )}
            >
              <div className="flex items-center gap-3">
                {theme === 'dark' ? <Moon className="w-5 h-5 text-purple-400" /> : <Sun className="w-5 h-5 text-yellow-500" />}
                <span className="text-sm">{language === 'ar' ? 'المظهر' : 'Appearance'}</span>
              </div>
              <span className="text-xs font-bold uppercase">{theme === 'dark' ? 'داكن' : 'فاتح'}</span>
            </button>

            {/* Notifications Toggle */}
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl transition-colors",
                theme === 'dark' ? "bg-white/5 text-white" : "bg-zinc-100 text-zinc-900"
              )}
            >
              <div className="flex items-center gap-3">
                {notificationsEnabled ? <Bell className="w-5 h-5 text-emerald-400" /> : <BellOff className="w-5 h-5 text-zinc-500" />}
                <span className="text-sm">{language === 'ar' ? 'التنبيهات' : 'Notifications'}</span>
              </div>
              <div className={cn(
                "w-10 h-5 rounded-full transition-colors relative",
                notificationsEnabled ? "bg-emerald-500" : "bg-zinc-700"
              )}>
                <div className={cn(
                  "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                  notificationsEnabled ? (language === 'ar' ? "right-1" : "left-6") : (language === 'ar' ? "right-6" : "left-1")
                )} />
              </div>
            </button>
          </div>
        </div>

        <footer className="text-center text-[10px] text-zinc-600 uppercase tracking-widest">
          WeatherNow v2.5
        </footer>
      </motion.aside>

      {/* Top Navigation */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-8 z-10">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className={cn(
            "p-3 rounded-2xl transition-colors",
            theme === 'dark' ? "bg-white/5 hover:bg-white/10 text-white" : "bg-zinc-200 hover:bg-zinc-300 text-zinc-900"
          )}
        >
          <Menu className="w-6 h-6" />
        </button>
        <h1 className={cn("text-2xl font-display font-bold tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>
          Weather<span className="text-blue-400">Now</span>
        </h1>
        <button 
          onClick={() => weather && fetchWeather(weather.city)}
          className={cn(
            "p-3 rounded-2xl transition-colors",
            theme === 'dark' ? "bg-white/5 hover:bg-white/10 text-white" : "bg-zinc-200 hover:bg-zinc-300 text-zinc-900"
          )}
          title={language === 'ar' ? 'تحديث' : 'Refresh'}
        >
          <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
        </button>
      </div>

      <div className="w-full max-w-md space-y-6 z-10">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative group">
          <div className={cn(
            "absolute inset-y-0 flex items-center pointer-events-none",
            language === 'ar' ? "left-4" : "right-4"
          )}>
            <Search className="w-5 h-5 text-zinc-500 group-focus-within:text-blue-400 transition-colors" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'ar' ? "ابحث عن مدينة (مثال: تيارت)..." : "Search for a city (e.g. Algiers)..."}
            className={cn(
              "w-full border rounded-2xl py-4 transition-all backdrop-blur-sm",
              language === 'ar' ? "pl-12 pr-14" : "pr-12 pl-14",
              theme === 'dark' 
                ? "bg-white/5 border-white/10 text-white placeholder:text-zinc-500 focus:ring-blue-500/50" 
                : "bg-white border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:ring-blue-500/20"
            )}
          />
          <button
            type="button"
            onClick={handleCurrentLocation}
            className={cn(
              "absolute inset-y-0 px-3 flex items-center text-zinc-400 hover:text-blue-400 transition-colors",
              language === 'ar' ? "right-2" : "left-2"
            )}
            title={language === 'ar' ? "موقعي الحالي" : "Current Location"}
          >
            <Navigation className="w-5 h-5" />
          </button>
        </form>

        {/* Severe Weather Alert */}
        <AnimatePresence>
          {weather?.isSevere && notificationsEnabled && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-red-500/20 border border-red-500/40 rounded-2xl p-4 flex items-center gap-4 text-red-100 shadow-lg shadow-red-500/10"
            >
              <div className="bg-red-500 p-2 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-sm">{language === 'ar' ? 'تنبيه جوي خطير!' : 'Severe Weather Alert!'}</h4>
                <p className="text-xs opacity-90">{weather.severeMessage || (language === 'ar' ? "يرجى توخي الحذر من الظروف الجوية الحالية." : "Please be cautious of current weather conditions.")}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm"
            >
              <AlertCircle className="w-4 h-4" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Weather Card */}
        <div className="relative min-h-[400px]">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center space-y-4"
              >
                <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
                <p className="text-zinc-400 animate-pulse">
                  {language === 'ar' ? 'جاري جلب بيانات الطقس من جوجل...' : 'Fetching weather data from Google...'}
                </p>
              </motion.div>
            ) : weather ? (
              <motion.div
                key="weather"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "rounded-3xl p-8 space-y-8 shadow-2xl relative border",
                  theme === 'dark' ? "glass border-white/20" : "bg-white border-zinc-200"
                )}
              >
                {/* Favorite Button */}
                <button
                  onClick={() => toggleFavorite(weather.city)}
                  className={cn(
                    "absolute top-6 p-2 rounded-xl transition-all hover:scale-110 active:scale-90",
                    language === 'ar' ? "left-6" : "right-6"
                  )}
                >
                  <Heart className={cn(
                    "w-6 h-6 transition-colors",
                    isFavorite ? "fill-red-500 text-red-500" : "text-zinc-400"
                  )} />
                </button>

                {/* Main Info */}
                <div className="flex justify-between items-start pt-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm font-medium">{weather.country}</span>
                    </div>
                    <h2 className={cn("text-3xl font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      {weather.city}
                    </h2>
                    <p className="text-zinc-400 capitalize">{weather.description}</p>
                  </div>
                  <div className="text-right">
                    {getWeatherIcon(weather.condition)}
                  </div>
                </div>

                {/* Temperature */}
                <div className="flex items-center justify-center py-4">
                  <div className="relative">
                    <span className={cn("text-8xl font-bold tracking-tighter", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      {Math.round(weather.temperature)}
                    </span>
                    <span className="absolute top-2 -right-8 text-4xl font-light text-blue-400">°C</span>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-4">
                  <div className={cn("rounded-2xl p-4 flex flex-col items-center justify-center space-y-2", theme === 'dark' ? "bg-white/5" : "bg-zinc-50")}>
                    <Thermometer className="w-5 h-5 text-orange-400" />
                    <span className="text-[10px] text-zinc-500 text-center uppercase tracking-wider">
                      {language === 'ar' ? 'يشعر وكأنه' : 'Feels like'}
                    </span>
                    <span className={cn("text-sm font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      {Math.round(weather.feelsLike)}°
                    </span>
                  </div>
                  <div className={cn("rounded-2xl p-4 flex flex-col items-center justify-center space-y-2", theme === 'dark' ? "bg-white/5" : "bg-zinc-50")}>
                    <Droplets className="w-5 h-5 text-blue-400" />
                    <span className="text-[10px] text-zinc-500 text-center uppercase tracking-wider">
                      {language === 'ar' ? 'الرطوبة' : 'Humidity'}
                    </span>
                    <span className={cn("text-sm font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      {weather.humidity}%
                    </span>
                  </div>
                  <div className={cn("rounded-2xl p-4 flex flex-col items-center justify-center space-y-2", theme === 'dark' ? "bg-white/5" : "bg-zinc-50")}>
                    <Wind className="w-5 h-5 text-emerald-400" />
                    <span className="text-[10px] text-zinc-500 text-center uppercase tracking-wider">
                      {language === 'ar' ? 'الرياح' : 'Wind'}
                    </span>
                    <span className={cn("text-sm font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      {weather.windSpeed} {language === 'ar' ? 'كم/س' : 'km/h'}
                    </span>
                  </div>
                </div>

                {/* High/Low */}
                <div className="flex justify-between items-center pt-4 border-t border-white/10 text-sm">
                  <div className="flex gap-4">
                    <span className="text-zinc-500">{language === 'ar' ? 'العظمى' : 'High'}: <span className={cn("font-medium", theme === 'dark' ? "text-white" : "text-zinc-900")}>{Math.round(weather.high)}°</span></span>
                    <span className="text-zinc-500">{language === 'ar' ? 'الصغرى' : 'Low'}: <span className={cn("font-medium", theme === 'dark' ? "text-white" : "text-zinc-900")}>{Math.round(weather.low)}°</span></span>
                  </div>
                  <span className="text-[10px] text-zinc-600 uppercase tracking-widest">
                    {weather.lastUpdated || (language === 'ar' ? 'محدث الآن' : 'Updated now')}
                  </span>
                </div>

                {/* Forecast */}
                {weather.forecast && weather.forecast.length > 0 && (
                  <div className="pt-6 border-t border-white/10">
                    <h3 className={cn("text-sm font-bold mb-4 flex items-center gap-2", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                      <RefreshCw className="w-4 h-4 text-blue-400" />
                      {language === 'ar' ? 'توقعات الأيام القادمة' : '7-Day Forecast'}
                    </h3>
                    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                      {weather.forecast.map((day, idx) => (
                        <div key={idx} className={cn(
                          "flex flex-col items-center space-y-2 min-w-[70px] rounded-2xl p-3 border",
                          theme === 'dark' ? "bg-white/5 border-white/5" : "bg-zinc-50 border-zinc-100"
                        )}>
                          <span className="text-[10px] text-zinc-400">{day.dayName}</span>
                          {getWeatherIcon(day.condition, "w-8 h-8")}
                          <span className={cn("text-sm font-bold", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                            {Math.round(day.temp)}°
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-4">
                <Cloud className="w-12 h-12 opacity-20" />
                <p>{language === 'ar' ? 'ابحث عن مدينة للبدء' : 'Search for a city to start'}</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
