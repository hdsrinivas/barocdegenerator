'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  QrCode, 
  Download, 
  RefreshCcw, 
  Camera, 
  History, 
  Trash2, 
  Copy, 
  CheckCircle, 
  XCircle,
  Settings,
  Share2,
  Printer,
  Star,
  Zap,
  Sun,
  Moon,
  Link2,
  FileText,
  Phone,
  Mail,
  MessageSquare,
  Wifi,
  MapPin,
  CreditCard,
  Calendar,
  Shield,
  Sparkles
} from 'lucide-react';

export default function Page() {
  // Core states with default values
  const [mounted, setMounted] = useState(false);
  const [inputType, setInputType] = useState('url');
  const [inputValue, setInputValue] = useState('');
  const [colorDark, setColorDark] = useState('#000000');
  const [colorLight, setColorLight] = useState('#ffffff');
  const [size, setSize] = useState(300);
  const [errorLevel, setErrorLevel] = useState('M');
  const [margin, setMargin] = useState(4);
  const [format, setFormat] = useState('png');
  const [dataUrl, setDataUrl] = useState('');
  const [byteLength, setByteLength] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Client-only features
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [stats, setStats] = useState({
    totalGenerated: 0,
    totalDownloads: 0,
    favoriteCodes: 0
  });
  const [darkMode, setDarkMode] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [batchInputs, setBatchInputs] = useState([]);
  const [batchResults, setBatchResults] = useState([]);
  const [logo, setLogo] = useState(null);
  const [logoSize, setLogoSize] = useState(20);
  const [password, setPassword] = useState('');
  const [passwordProtected, setPasswordProtected] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [lastScanned, setLastScanned] = useState(null);

  const fileInputRef = useRef();
  const qrRef = useRef();

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load data from localStorage only on client side
  useEffect(() => {
    if (mounted) {
      const savedHistory = localStorage.getItem('barcodeEscapeHistory');
      if (savedHistory) setHistory(JSON.parse(savedHistory));
      
      const savedFavorites = localStorage.getItem('barcodeEscapeFavorites');
      if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
      
      const savedStats = localStorage.getItem('barcodeEscapeStats');
      if (savedStats) setStats(JSON.parse(savedStats));
      
      const savedTheme = localStorage.getItem('barcodeEscapeTheme');
      if (savedTheme) setDarkMode(savedTheme === 'dark');
    }
  }, [mounted]);

  // Save data to localStorage only on client side
  useEffect(() => {
    if (mounted && history.length > 0) {
      localStorage.setItem('barcodeEscapeHistory', JSON.stringify(history));
    }
  }, [history, mounted]);

  useEffect(() => {
    if (mounted && favorites.length > 0) {
      localStorage.setItem('barcodeEscapeFavorites', JSON.stringify(favorites));
    }
  }, [favorites, mounted]);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('barcodeEscapeStats', JSON.stringify(stats));
    }
  }, [stats, mounted]);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('barcodeEscapeTheme', darkMode ? 'dark' : 'light');
    }
  }, [darkMode, mounted]);

  function formatInputByType(value, type) {
    if (!value) return '';
    
    switch (type) {
      case 'url':
        if (!value.startsWith('http://') && !value.startsWith('https://')) {
          return `https://${value}`;
        }
        return value;
      case 'phone':
        const digits = value.replace(/[^\d+]/g, '');
        return `tel:${digits}`;
      case 'email':
        return `mailto:${value}`;
      case 'sms':
        return `sms:${value}`;
      case 'wifi':
        return `WIFI:${value}`;
      case 'vcard':
        return `BEGIN:VCARD\nVERSION:3.0\nFN:${value}\nEND:VCARD`;
      case 'geolocation':
        return `geo:${value}`;
      case 'event':
        return `BEGIN:VEVENT\nSUMMARY:${value}\nEND:VEVENT`;
      default:
        return value;
    }
  }

  function bytesToHuman(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let v = bytes;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    return `${v.toFixed(2)} ${units[i]}`;
  }

  function getInputPlaceholder() {
    switch (inputType) {
      case 'url': return 'https://example.com';
      case 'phone': return '+919876543210';
      case 'email': return 'user@example.com';
      case 'sms': return '+919876543210';
      case 'wifi': return 'T:WPA;S:NetworkName;P:password';
      case 'vcard': return 'John Doe';
      case 'geolocation': return '40.7128,-74.0060';
      case 'event': return 'Meeting at 3pm';
      default: return 'Enter your text...';
    }
  }

  async function generate() {
    setError('');
    setSuccess('');
    setDataUrl('');

    if (!inputValue.trim()) {
      setError(`Please enter ${inputType} content.`);
      return;
    }

    const formattedText = formatInputByType(inputValue.trim(), inputType);

    const payload = {
      text: formattedText,
      width: size,
      margin: margin,
      colorDark: colorDark,
      colorLight: colorLight,
      errorCorrectionLevel: errorLevel,
      format: format,
      logo: logo,
      logoSize: logoSize,
      password: passwordProtected ? password : null
    };

    setLoading(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Server error: ${res.status}`);
      }

      const data = await res.json();
      setDataUrl(data.dataUrl);
      setByteLength(data.byteLength || 0);

      // Add to history
      const historyItem = {
        id: Date.now(),
        type: 'qr',
        inputType: inputType,
        value: inputValue.substring(0, 30) + (inputValue.length > 30 ? '...' : ''),
        dataUrl: data.dataUrl,
        size: data.byteLength,
        timestamp: new Date().toLocaleString()
      };

      setHistory(prev => [historyItem, ...prev].slice(0, 20));

      // Update stats
      setStats(prev => ({
        ...prev,
        totalGenerated: prev.totalGenerated + 1
      }));

      setSuccess('QR Code generated successfully!');
    } catch (err) {
      setError(err?.message || 'Failed to generate QR code.');
    } finally {
      setLoading(false);
    }
  }

  async function generateBatch() {
    if (batchInputs.length === 0) {
      setError('Please add items to batch process.');
      return;
    }

    setLoading(true);
    setBatchResults([]);

    const results = [];
    for (let i = 0; i < batchInputs.length; i++) {
      try {
        const formattedText = formatInputByType(batchInputs[i], inputType);
        const payload = {
          text: formattedText,
          width: size,
          colorDark: colorDark,
          colorLight: colorLight,
          errorCorrectionLevel: errorLevel
        };

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          results.push({
            index: i,
            input: batchInputs[i],
            dataUrl: data.dataUrl,
            size: data.byteLength
          });
        }
      } catch (err) {
        console.error(`Failed to generate for item ${i}:`, err);
      }
    }

    setBatchResults(results);
    setSuccess(`Generated ${results.length} of ${batchInputs.length} codes`);
    setLoading(false);
  }

  function addToFavorites() {
    if (!dataUrl) return;
    
    const favoriteItem = {
      id: Date.now(),
      dataUrl,
      value: inputValue.substring(0, 30),
      timestamp: new Date().toLocaleString()
    };
    
    setFavorites(prev => [favoriteItem, ...prev].slice(0, 10));
    setStats(prev => ({
      ...prev,
      favoriteCodes: prev.favoriteCodes + 1
    }));
    setSuccess('Added to favorites!');
  }

  function removeFromFavorites(id) {
    setFavorites(prev => prev.filter(f => f.id !== id));
  }

  function downloadCode() {
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qrcode-${Date.now()}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setStats(prev => ({
      ...prev,
      totalDownloads: prev.totalDownloads + 1
    }));
    setSuccess('Download started!');
  }

  function printCode() {
    if (!dataUrl) return;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR Code</title>
          <style>
            body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
            img { max-width: 90%; max-height: 90%; }
          </style>
        </head>
        <body>
          <img src="${dataUrl}" />
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  }

  async function shareCode() {
    if (!dataUrl) return;
    
    if (navigator.share) {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], 'qrcode.png', { type: 'image/png' });
        await navigator.share({
          title: 'QR Code',
          text: 'Check out this QR code I created!',
          files: [file]
        });
      } catch (err) {
        setError('Sharing failed');
      }
    } else {
      setError('Sharing not supported on this device');
    }
  }

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(dataUrl);
      setSuccess('Copied to clipboard!');
    } catch {
      // Fallback
      const textArea = document.createElement('textarea');
      textArea.value = dataUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setSuccess('Copied to clipboard!');
    }
  }

  function clearHistory() {
    setHistory([]);
    setFavorites([]);
    setStats({
      totalGenerated: 0,
      totalDownloads: 0,
      favoriteCodes: 0
    });
    localStorage.removeItem('barcodeEscapeHistory');
    localStorage.removeItem('barcodeEscapeFavorites');
    setSuccess('History cleared!');
  }

  function simulateScan() {
    setScanCount(prev => prev + 1);
    setLastScanned(new Date().toLocaleTimeString());
  }

  // Don't render anything until mounted to prevent hydration mismatch
  if (!mounted) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <QrCode className="w-16 h-16 text-blue-500 mx-auto animate-pulse" />
          <p className="mt-4 text-gray-600">Loading BarcodeEscape...</p>
        </div>
      </main>
    );
  }

  return (
    <main className={`min-h-screen transition-all duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'}`}>
      
      {/* Header */}
      <nav className={`sticky top-0 z-50 ${darkMode ? 'bg-gray-800' : 'bg-white/80 backdrop-blur-xl'} shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <QrCode className={`w-8 h-8 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
              <div>
                <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  BarcodeEscape
                </h1>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  QR Code Generator
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 rounded-xl transition ${
                  darkMode 
                    ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600' 
                    : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                }`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Generated</p>
                <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {stats.totalGenerated}
                </p>
              </div>
              <QrCode className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Downloads</p>
                <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {stats.totalDownloads}
                </p>
              </div>
              <Download className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Favorites</p>
                <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {favorites.length}
                </p>
              </div>
              <Star className="w-8 h-8 text-yellow-500" />
            </div>
          </div>

          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Scans</p>
                <p className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {scanCount}
                </p>
              </div>
              <Camera className="w-8 h-8 text-purple-500" />
            </div>
          </div>
        </div>

        {/* Main Generator Card */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-3xl shadow-2xl p-6 lg:p-8`}>
          
          {/* Input Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Input Controls */}
            <div className="space-y-6">
              
              {/* Input Type Selection */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Content Type
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'url', icon: Link2, label: 'URL' },
                    { id: 'text', icon: FileText, label: 'Text' },
                    { id: 'phone', icon: Phone, label: 'Phone' },
                    { id: 'email', icon: Mail, label: 'Email' },
                    { id: 'sms', icon: MessageSquare, label: 'SMS' },
                    { id: 'wifi', icon: Wifi, label: 'WiFi' },
                    { id: 'vcard', icon: CreditCard, label: 'vCard' },
                    { id: 'geolocation', icon: MapPin, label: 'Location' },
                    { id: 'event', icon: Calendar, label: 'Event' }
                  ].map(({ id, icon: Icon, label }) => (
                    <button
                      key={id}
                      onClick={() => setInputType(id)}
                      className={`flex flex-col items-center p-3 rounded-xl transition ${
                        inputType === id
                          ? 'bg-blue-500 text-white'
                          : darkMode
                            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="text-xs mt-1">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Field */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Enter {inputType.charAt(0).toUpperCase() + inputType.slice(1)}
                </label>
                {inputType === 'text' ? (
                  <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={getInputPlaceholder()}
                    rows={4}
                    className={`w-full px-4 py-3 rounded-xl border transition ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                  />
                ) : (
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={getInputPlaceholder()}
                    className={`w-full px-4 py-3 rounded-xl border transition ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                  />
                )}
              </div>

              {/* Basic Options */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Size: {size}px
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="1024"
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Format
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl border ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPEG</option>
                  </select>
                </div>
              </div>

              {/* Color Options */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Dark Color
                  </label>
                  <input
                    type="color"
                    value={colorDark}
                    onChange={(e) => setColorDark(e.target.value)}
                    className="w-full h-10 rounded-xl cursor-pointer"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Light Color
                  </label>
                  <input
                    type="color"
                    value={colorLight}
                    onChange={(e) => setColorLight(e.target.value)}
                    className="w-full h-10 rounded-xl cursor-pointer"
                  />
                </div>
              </div>

              {/* Advanced Options Toggle */}
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition ${
                  darkMode
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Settings size={18} />
                <span>Advanced Options</span>
              </button>

              {/* Advanced Options Panel */}
              {showAdvanced && (
                <div className={`p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} space-y-4`}>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Error Correction
                    </label>
                    <select
                      value={errorLevel}
                      onChange={(e) => setErrorLevel(e.target.value)}
                      className={`w-full px-4 py-2 rounded-xl border ${
                        darkMode
                          ? 'bg-gray-600 border-gray-500 text-white'
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    >
                      <option value="L">L (7%)</option>
                      <option value="M">M (15%)</option>
                      <option value="Q">Q (25%)</option>
                      <option value="H">H (30%)</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Margin: {margin}px
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="20"
                      value={margin}
                      onChange={(e) => setMargin(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="password"
                      checked={passwordProtected}
                      onChange={(e) => setPasswordProtected(e.target.checked)}
                      className="w-5 h-5 accent-blue-500"
                    />
                    <label htmlFor="password" className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Password Protect
                    </label>
                  </div>

                  {passwordProtected && (
                    <div className="ml-8">
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className={`w-full px-4 py-2 rounded-xl border ${
                          darkMode
                            ? 'bg-gray-600 border-gray-500 text-white'
                            : 'bg-white border-gray-300 text-gray-900'
                        }`}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={generate}
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold hover:from-blue-600 hover:to-purple-600 transition disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Zap size={18} />
                      Generate QR Code
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setInputValue('');
                    setDataUrl('');
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl transition ${
                    darkMode
                      ? 'bg-gray-700 text-white hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <RefreshCcw size={18} />
                  Reset
                </button>
              </div>

              {/* Success/Error Messages */}
              {error && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-xl">
                  <XCircle size={18} />
                  {error}
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-xl">
                  <CheckCircle size={18} />
                  {success}
                </div>
              )}
            </div>

            {/* Right Column - Preview */}
            <div className={`p-6 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Preview
                </h3>
                {dataUrl && (
                  <div className="flex gap-2">
                    <button
                      onClick={addToFavorites}
                      className="p-2 rounded-lg hover:bg-yellow-100 transition"
                      title="Add to favorites"
                    >
                      <Star className="text-yellow-500" size={18} />
                    </button>
                    <button
                      onClick={simulateScan}
                      className="p-2 rounded-lg hover:bg-blue-100 transition"
                      title="Simulate scan"
                    >
                      <Camera className="text-blue-500" size={18} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center">
                {/* QR Code Display */}
                <div className={`p-4 rounded-xl ${darkMode ? 'bg-gray-600' : 'bg-white'} shadow-lg`}>
                  {dataUrl ? (
                    <img
                      ref={qrRef}
                      src={dataUrl}
                      alt="Generated QR Code"
                      className="max-w-full h-auto"
                      style={{ maxHeight: '300px' }}
                    />
                  ) : (
                    <div className="w-[300px] h-[300px] flex flex-col items-center justify-center text-gray-400">
                      <QrCode size={64} />
                      <p className="mt-4 text-sm">Your QR code will appear here</p>
                    </div>
                  )}
                </div>

                {/* Code Details */}
                {dataUrl && (
                  <div className="mt-4 w-full space-y-2">
                    <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <span className="font-semibold">Size:</span> {bytesToHuman(byteLength)}
                    </div>
                    <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <span className="font-semibold">Dimensions:</span> {size} x {size}px
                    </div>
                    <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <span className="font-semibold">Format:</span> {format.toUpperCase()}
                    </div>
                    {lastScanned && (
                      <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        <span className="font-semibold">Last Scan:</span> {lastScanned}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                {dataUrl && (
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    <button
                      onClick={downloadCode}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500 text-white hover:bg-green-600 transition"
                    >
                      <Download size={16} />
                      Download
                    </button>
                    <button
                      onClick={printCode}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500 text-white hover:bg-purple-600 transition"
                    >
                      <Printer size={16} />
                      Print
                    </button>
                    <button
                      onClick={shareCode}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 text-white hover:bg-indigo-600 transition"
                    >
                      <Share2 size={16} />
                      Share
                    </button>
                    <button
                      onClick={copyToClipboard}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500 text-white hover:bg-blue-600 transition"
                    >
                      <Copy size={16} />
                      Copy
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Batch Processing Section */}
          <div className="mt-8">
            <button
              onClick={() => setShowBatch(!showBatch)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl mb-4 ${
                darkMode
                  ? 'bg-gray-700 text-white hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Sparkles size={18} />
              <span>Batch Processing</span>
            </button>

            {showBatch && (
              <div className={`p-6 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Generate Multiple QR Codes
                </h3>

                <textarea
                  value={batchInputs.join('\n')}
                  onChange={(e) => setBatchInputs(e.target.value.split('\n').filter(Boolean))}
                  placeholder="Enter one item per line..."
                  rows={5}
                  className={`w-full px-4 py-3 rounded-xl border mb-4 ${
                    darkMode
                      ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                />

                <button
                  onClick={generateBatch}
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-500 text-white hover:bg-purple-600 transition"
                >
                  <Zap size={18} />
                  Generate Batch
                </button>

                {/* Batch Results */}
                {batchResults.length > 0 && (
                  <div className="mt-6">
                    <h4 className={`text-md font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      Batch Results
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {batchResults.map((result, idx) => (
                        <div key={idx} className={`p-3 rounded-xl ${darkMode ? 'bg-gray-600' : 'bg-white'}`}>
                          <img src={result.dataUrl} alt={`Batch ${idx}`} className="w-full h-auto" />
                          <p className={`text-xs mt-2 truncate ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            {result.input.substring(0, 20)}
                          </p>
                          <a
                            href={result.dataUrl}
                            download={`batch-${idx}.png`}
                            className="text-blue-500 text-xs hover:underline"
                          >
                            Download
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* History Section */}
          {history.length > 0 && (
            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-semibold flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  <History size={20} />
                  Recent QR Codes
                </h3>
                <button
                  onClick={clearHistory}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition"
                >
                  <Trash2 size={16} />
                  Clear All
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl cursor-pointer transition transform hover:scale-105 ${
                      darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                    onClick={() => {
                      setDataUrl(item.dataUrl);
                      setInputValue(item.value);
                      setSuccess('Loaded from history!');
                    }}
                  >
                    <img src={item.dataUrl} alt="History" className="w-full h-auto" />
                    <p className={`text-xs mt-2 truncate ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {item.value}
                    </p>
                    <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {item.timestamp}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Favorites Section */}
          {favorites.length > 0 && (
            <div className="mt-8">
              <h3 className={`text-lg font-semibold flex items-center gap-2 mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                <Star size={20} className="text-yellow-500" />
                Favorites
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {favorites.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl relative ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-50'
                    }`}
                  >
                    <img src={item.dataUrl} alt="Favorite" className="w-full h-auto" />
                    <button
                      onClick={() => removeFromFavorites(item.id)}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Features Section */}
        <div className="mt-12">
          <h2 className={`text-2xl font-bold text-center mb-8 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Advanced Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-6 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <Shield className="w-12 h-12 text-blue-500 mb-4" />
              <h3 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Password Protection
              </h3>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Secure your QR codes with AES-256 encryption
              </p>
            </div>

            <div className={`p-6 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <Zap className="w-12 h-12 text-yellow-500 mb-4" />
              <h3 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Batch Processing
              </h3>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Generate multiple QR codes at once
              </p>
            </div>

            <div className={`p-6 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <Sparkles className="w-12 h-12 text-purple-500 mb-4" />
              <h3 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Multiple Formats
              </h3>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Support for URLs, text, phone, email, WiFi and more
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className={`mt-12 text-center ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          <p className="text-sm">
            BarcodeEscape - Advanced QR Code Generator for Final Year Project
          </p>
          <p className="text-xs mt-2">
            © 2024 BarcodeEscape. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}
