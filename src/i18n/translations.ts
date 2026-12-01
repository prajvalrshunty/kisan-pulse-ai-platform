export type Language = 'en' | 'kn' | 'hi';

export interface TranslationStrings {
  tagline: string;
  karnatakaBadge: string;
  latestObs: string;
  fetched: string;
  autoDaily: string;
  auto6h: string;
  manualRefresh: string;
  refreshData: string;
  syncing: string;
  lightMode: string;
  darkMode: string;
  nav: {
    dashboard: string;
    predictor: string;
    prices: string;
    forecast: string;
    compare: string;
    about: string;
  };
  selector: {
    state: string;
    karnataka: string;
    verified: string;
    crop: string;
    district: string;
    market: string;
    loadingCrops: string;
    selectCrop: string;
    selectDistrict: string;
    selectMarket: string;
    searchPrefix: string;
    noMatches: string;
    forecastReadyCrops: string;
    verifiedCrops: string;
    activeDistricts: string;
    loadedFor: string;
    statewideObs: string;
    filterOn: string;
    filterOff: string;
    staleBadge: string;
    freshBadge: string;
    sourcePrefix: string;
    dismiss: string;
    loadingTitle: string;
    loadingSubtitle: string;
  };
  split: {
    actualDataBadge: string;
    staleDataBadge: string;
    cachedBadge: string;
    sectionA: string;
    sectionB: string;
    verifiedModalPrice: string;
    quintalUnit: string;
    minPrice: string;
    maxPrice: string;
    arrivals: string;
    noRecentObs: string;
    noRecentObsHint: string;
    marketObsDate: string;
    lastFetchTime: string;
    originalSource: string;
    currentKapkSnapshot: string;
    unavailable: string;
    forecastUnavailable: string;
    policyNote: string;
    dayLabel: string;
    forecastBadge: string;
    bandLabel: string;
    reliability: string;
    modelLabel: string;
    trainingSeries: string;
    verifiedObsLabel: string;
    latestTrainingData: string;
    walkForwardRmse: string;
    matrixTitle: string;
    matrixSubtitle: string;
    aiForecastOnly: string;
    horizonCol: string;
    dateCol: string;
    predMinCol: string;
    predModalCol: string;
    predMaxCol: string;
    uncertaintyCol: string;
    vsLatestCol: string;
    labelCol: string;
  };
  trends: {
    Increasing: string;
    Decreasing: string;
    Stable: string;
  };
  chart: {
    title: string;
    subtitle: string;
    noData: string;
    latestVerified: string;
    actualModal: string;
    aiForecastModal: string;
    uncertaintyBand: string;
    range7d: string;
    range15d: string;
    range30d: string;
    rangeNext5d: string;
    rangeAll: string;
  };
  compare: {
    title: string;
    subtitle: string;
    varietyUnit: string;
    sortBy: string;
    highestOriginal: string;
    highestPredicted: string;
    expectedIncrease: string;
    lowestOriginal: string;
    apmcMarket: string;
    district: string;
    obsDate: string;
    originalModal: string;
    minMax: string;
    day5Forecast: string;
    expectedChange: string;
    history: string;
    source: string;
    insufficient: string;
    empty: string;
  };
  ledger: {
    title: string;
    subtitle: string;
    kramaTab: string;
    sujalaTab: string;
    filterPlaceholderHist: string;
    filterPlaceholderSujala: string;
    reset: string;
    showingPage: string;
    of: string;
    records: string;
    prev: string;
    next: string;
  };
  diagnostics: {
    title: string;
    subtitle: string;
    seriesLabel: string;
    selectedModel: string;
    outOfSample: string;
    reliabilityIndex: string;
    exogenousFeatures: string;
    backtestTitle: string;
    backtestSubtitle: string;
    leaderboardTitle: string;
    reliabilityFactorsTitle: string;
  };
  about: {
    title: string;
    intro: string;
    matrixTitle: string;
    officialPortal: string;
    findingsTitle: string;
    principlesTitle: string;
  };
  iot: {
    title: string;
    subtitle: string;
    hwOnline: string;
    hwOffline: string;
    temperature: string;
    humidity: string;
    lastSynced: string;
    spoilageRisk: string;
    safeOptimal: string;
    atRisk: string;
    minTemp: string;
    maxTemp: string;
    minHum: string;
    maxHum: string;
    applySync: string;
    syncingBtn: string;
    syncedSuccess: string;
    activeCrop: string;
    endpointLabel: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    tagline: 'Know Your Market. Predict Your Price. Sell Smarter.',
    karnatakaBadge: 'KARNATAKA APMC',
    latestObs: 'Latest Obs',
    fetched: 'Fetched',
    autoDaily: 'Auto: Daily',
    auto6h: 'Auto: Every 6h',
    manualRefresh: 'Manual Refresh',
    refreshData: 'Refresh Data',
    syncing: 'Syncing...',
    lightMode: 'Light',
    darkMode: 'Dark',
    nav: {
      dashboard: 'Dashboard',
      predictor: 'Crop Price Predictor',
      prices: 'Market Prices',
      forecast: 'Price Forecast',
      compare: 'Compare APMCs',
      about: 'About',
    },
    selector: {
      state: 'State',
      karnataka: 'Karnataka',
      verified: 'VERIFIED',
      crop: 'Agricultural Crop',
      district: 'Karnataka District',
      market: 'APMC Market',
      loadingCrops: 'Loading crops...',
      selectCrop: 'Select commodity...',
      selectDistrict: 'Select district...',
      selectMarket: 'Select APMC market...',
      searchPrefix: 'Search',
      noMatches: 'No verified matches found',
      forecastReadyCrops: 'forecast-ready crops',
      verifiedCrops: 'verified crops',
      activeDistricts: 'active districts',
      loadedFor: 'Loaded for',
      statewideObs: 'statewide observations',
      filterOn: 'Forecast-Ready Filter: ON (94 Crops)',
      filterOff: 'Showing All 271 Crops',
      staleBadge: 'STALE DATA (>3D)',
      freshBadge: 'FRESH DAILY FEED',
      sourcePrefix: 'Source',
      dismiss: 'Dismiss',
      loadingTitle: 'Retrieving verified Karnataka APMC observations for',
      loadingSubtitle: 'Querying KRAMA multi-month daily ledger & running walk-forward ML validation',
    },
    split: {
      actualDataBadge: 'ACTUAL MARKET DATA',
      staleDataBadge: 'STALE DATA',
      cachedBadge: 'CACHED',
      sectionA: 'SECTION A • ORIGINAL APMC',
      sectionB: 'SECTION B • 5-DAY AI FORECAST',
      verifiedModalPrice: 'Verified Modal Price',
      quintalUnit: '/ quintal (INR)',
      minPrice: 'Min Price',
      maxPrice: 'Max Price',
      arrivals: 'Arrivals',
      noRecentObs: 'No recent verified observation found for',
      noRecentObsHint:
        'Markets do not report daily if no arrivals occurred or on market holidays. Try another APMC or compare all Karnataka APMCs below.',
      marketObsDate: 'Market Observation Date',
      lastFetchTime: 'Last Fetch Time',
      originalSource: 'Original Source',
      currentKapkSnapshot: 'Current Daily KAPC Snapshot',
      unavailable: 'Unavailable',
      forecastUnavailable: 'FORECAST UNAVAILABLE',
      policyNote:
        'Policy: KISAN PULSE AI never invents historical records or fabricates forecasts when verified APMC observations are insufficient.',
      dayLabel: 'Day',
      forecastBadge: 'FORECAST',
      bandLabel: 'Band',
      reliability: 'Reliability',
      modelLabel: 'Model',
      trainingSeries: 'Training series',
      verifiedObsLabel: 'verified obs',
      latestTrainingData: 'Latest training data',
      walkForwardRmse: 'Walk-forward RMSE',
      matrixTitle: 'Five-Day AI Price Forecast Matrix',
      matrixSubtitle:
        'All prices normalized to INR/quintal • Enforces Predicted Min ≤ Predicted Modal ≤ Predicted Max',
      aiForecastOnly: 'AI FORECAST ONLY',
      horizonCol: 'Horizon',
      dateCol: 'Forecast Date',
      predMinCol: 'Predicted Min',
      predModalCol: 'Predicted Modal',
      predMaxCol: 'Predicted Max',
      uncertaintyCol: 'Empirical Uncertainty Band',
      vsLatestCol: 'vs. Latest Verified',
      labelCol: 'Label',
    },
    trends: {
      Increasing: 'Increasing',
      Decreasing: 'Decreasing',
      Stable: 'Stable',
    },
    chart: {
      title: 'Historical Actuals vs. 5-Day AI Forecast',
      subtitle:
        'Solid line: verified modal prices (INR/quintal) • Dashed line: ML forecast • Shaded: empirical uncertainty band',
      noData: 'No dated market observations available for charting this selection.',
      latestVerified: 'Latest Verified',
      actualModal: 'Actual Historical Modal Price',
      aiForecastModal: '5-Day AI Forecast',
      uncertaintyBand: 'Empirical Error Uncertainty Band',
      range7d: 'Last 7 days',
      range15d: 'Last 15 days',
      range30d: 'Last 30 days',
      rangeNext5d: 'Next 5 days',
      rangeAll: 'Full history',
    },
    compare: {
      title: 'Karnataka APMC Comparison',
      subtitle:
        'Comparing verified Karnataka APMC markets using matching variety & unit (INR/quintal). Click any APMC to load its forecast.',
      varietyUnit: 'Compatible Variety & Unit',
      sortBy: 'Sort APMCs By',
      highestOriginal: 'Highest Original Price',
      highestPredicted: 'Highest Predicted Day-5 Price',
      expectedIncrease: 'Expected Price Increase (%)',
      lowestOriginal: 'Lowest Original Price',
      apmcMarket: 'APMC Market',
      district: 'District',
      obsDate: 'Obs. Date',
      originalModal: 'Original Modal',
      minMax: 'Min – Max',
      day5Forecast: 'Day +5 Forecast',
      expectedChange: 'Expected Change',
      history: 'History',
      source: 'Source',
      insufficient: 'INSUFFICIENT DATA',
      empty: 'No comparable APMC observations loaded for this commodity.',
    },
    ledger: {
      title: 'Verified Karnataka APMC Market Ledger',
      subtitle:
        'Every row retains its original observation date, variety, grade, source attribution, and normalized INR/quintal values.',
      kramaTab: 'KRAMA Dated',
      sujalaTab: 'SUJALA-III Live Snapshot',
      filterPlaceholderHist: 'Filter by APMC market or district...',
      filterPlaceholderSujala: 'Filter by APMC market or commodity...',
      reset: 'Reset',
      showingPage: 'Showing page',
      of: 'of',
      records: 'records',
      prev: 'Prev',
      next: 'Next',
    },
    diagnostics: {
      title: 'ML Forecasting Engine & Walk-Forward Validation',
      subtitle: 'Chronological expanding-window out-of-sample backtesting across 4 statistical & ML models',
      seriesLabel: 'Consistent Training Series (Variety / Grade)',
      selectedModel: 'Selected Model',
      outOfSample: 'Out-of-Sample RMSE / MAE',
      reliabilityIndex: 'Reliability Index',
      exogenousFeatures: 'Exogenous Features',
      backtestTitle: 'Chronological Walk-Forward Backtest (Out-of-Sample Actual vs. Predicted)',
      backtestSubtitle:
        'Each predicted point was generated strictly from earlier observations without look-ahead leakage.',
      leaderboardTitle: 'Candidate Forecasting Models — Walk-Forward Validation Leaderboard',
      reliabilityFactorsTitle: 'Transparent Reliability Factors',
    },
    about: {
      title: 'KISAN PULSE AI — Verified Data Sources & Architecture',
      intro:
        'KISAN PULSE AI is built strictly on genuine Government of Karnataka and Government of India agricultural market observations. Historical records are cached locally in browser IndexedDB, serverless API proxies prevent CORS or credential exposure, and every 5-day forecast is generated using chronological walk-forward validated statistical & ML models.',
      matrixTitle: 'Government API & Data Source Verification Matrix',
      officialPortal: 'Official Portal',
      findingsTitle: '1. Official Data Investigation Findings',
      principlesTitle: '2. Honest AI Forecasting Principles',
    },
    iot: {
      title: 'Live Warehouse IoT Sensor & LCD Sync',
      subtitle: '2-second live telemetry from cold storage hardware & threshold sync',
      hwOnline: 'HARDWARE ONLINE',
      hwOffline: 'HARDWARE OFFLINE',
      temperature: 'Temperature',
      humidity: 'Relative Humidity',
      lastSynced: 'Last Synced',
      spoilageRisk: 'Spoilage Risk',
      safeOptimal: 'OPTIMAL',
      atRisk: 'SPOILAGE RISK',
      minTemp: 'Min Temp (°C)',
      maxTemp: 'Max Temp (°C)',
      minHum: 'Min Humidity (%)',
      maxHum: 'Max Humidity (%)',
      applySync: 'Apply & Sync LCD',
      syncingBtn: 'Syncing LCD...',
      syncedSuccess: 'Thresholds synced to warehouse LCD!',
      activeCrop: 'Monitored Crop',
      endpointLabel: 'Pinggy Endpoint',
    },
  },
  kn: {
    tagline: 'ನಿಮ್ಮ ಮಾರುಕಟ್ಟೆ ತಿಳಿಯಿರಿ. ಬೆಲೆ ಊಹಿಸಿ. ಚತುರವಾಗಿ ಮಾರಿ.',
    karnatakaBadge: 'ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ',
    latestObs: 'ಇತ್ತೀಚಿನ ದಾಖಲೆ',
    fetched: 'ಪಡೆದ ಸಮಯ',
    autoDaily: 'ಸ್ವಯಂ: ದಿನನಿತ್ಯ',
    auto6h: 'ಸ್ವಯಂ: ಪ್ರತಿ 6 ಗಂಟೆ',
    manualRefresh: 'ಕೈಯಾರೆ ರಿಫ್ರೆಶ್',
    refreshData: 'ಡೇಟಾ ನವೀಕರಿಸಿ',
    syncing: 'ಸಿಂಕ್ ಆಗುತ್ತಿದೆ...',
    lightMode: 'ಬೆಳಕು',
    darkMode: 'ಕತ್ತಲೆ',
    nav: {
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      predictor: 'ಬೆಲೆ ಮುನ್ಸೂಚಕ',
      prices: 'ಮಾರುಕಟ್ಟೆ ದರಗಳು',
      forecast: 'ಬೆಲೆ ಮುನ್ನೋಟ',
      compare: 'ಎಪಿಎಂಸಿ ಹೋಲಿಕೆ',
      about: 'ಮಾಹಿತಿ',
    },
    selector: {
      state: 'ರಾಜ್ಯ',
      karnataka: 'ಕರ್ನಾಟಕ',
      verified: 'ಪರಿಶೀಲಿತ',
      crop: 'ಕೃಷಿ ಬೆಳೆ',
      district: 'ಕರ್ನಾಟಕ ಜಿಲ್ಲೆ',
      market: 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
      loadingCrops: 'ಬೆಳೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
      selectCrop: 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ...',
      selectDistrict: 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ...',
      selectMarket: 'ಎಪಿಎಂಸಿ ಆಯ್ಕೆಮಾಡಿ...',
      searchPrefix: 'ಹುಡುಕಿ',
      noMatches: 'ಯಾವುದೇ ಪರಿಶೀಲಿತ ಫಲಿತಾಂಶಗಳಿಲ್ಲ',
      forecastReadyCrops: 'ಮುನ್ಸೂಚನೆಗೆ ಸಿದ್ಧ ಬೆಳೆಗಳು',
      verifiedCrops: 'ಪರಿಶೀಲಿತ ಬೆಳೆಗಳು',
      activeDistricts: 'ಸಕ್ರಿಯ ಜಿಲ್ಲೆಗಳು',
      loadedFor: 'ಲೋಡ್ ಮಾಡಲಾಗಿದೆ',
      statewideObs: 'ರಾಜ್ಯವ್ಯಾಪಿ ದಾಖಲೆಗಳು',
      filterOn: 'ಮುನ್ಸೂಚನೆ-ಸಿದ್ಧ ಫಿಲ್ಟರ್: ಆನ್ (94 ಬೆಳೆಗಳು)',
      filterOff: 'ಎಲ್ಲಾ 271 ಬೆಳೆಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ',
      staleBadge: 'ಹಳೆಯ ಡೇಟಾ (>3 ದಿನ)',
      freshBadge: 'ತಾಜಾ ದೈನಂದಿನ ಡೇಟಾ',
      sourcePrefix: 'ಮೂಲ',
      dismiss: 'ಮುಚ್ಚಿ',
      loadingTitle: 'ಪರಿಶೀಲಿತ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ದರಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ:',
      loadingSubtitle: 'KRAMA ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ತರಲಾಗುತ್ತಿದೆ ಮತ್ತು ML ಮೌಲ್ಯಮಾಪನ ನಡೆಯುತ್ತಿದೆ',
    },
    split: {
      actualDataBadge: 'ನೈಜ ಮಾರುಕಟ್ಟೆ ಡೇಟಾ',
      staleDataBadge: 'ಹಳೆಯ ಡೇಟಾ',
      cachedBadge: 'ಕ್ಯಾಶ್',
      sectionA: 'ವಿಭಾಗ A • ಮೂಲ ಎಪಿಎಂಸಿ ದರ',
      sectionB: 'ವಿಭಾಗ B • 5-ದಿನಗಳ AI ಮುನ್ಸೂಚನೆ',
      verifiedModalPrice: 'ಪರಿಶೀಲಿತ ಮಾದರಿ ಬೆಲೆ',
      quintalUnit: '/ ಕ್ವಿಂಟಾಲ್ (INR)',
      minPrice: 'ಕನಿಷ್ಠ ಬೆಲೆ',
      maxPrice: 'ಗರಿಷ್ಠ ಬೆಲೆ',
      arrivals: 'ಆವಕ (Arrivals)',
      noRecentObs: 'ಇತ್ತೀಚಿನ ಪರಿಶೀಲಿತ ದರ ಲಭ್ಯವಿಲ್ಲ:',
      noRecentObsHint:
        'ಆವಕ ಇಲ್ಲದಿದ್ದರೆ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ರಜಾದಿನಗಳಲ್ಲಿ ದೈನಂದಿನ ವರದಿ ಇರುವುದಿಲ್ಲ. ಬೇರೆ ಎಪಿಎಂಸಿ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಹೋಲಿಕೆ ನೋಡಿ.',
      marketObsDate: 'ಮಾರುಕಟ್ಟೆ ದಿನಾಂಕ',
      lastFetchTime: 'ಕೊನೆಯದಾಗಿ ಪಡೆದ ಸಮಯ',
      originalSource: 'ಮೂಲ ಸಂಸ್ಥೆ',
      currentKapkSnapshot: 'ಪ್ರಸ್ತುತ ದೈನಂದಿನ KAPC ದರ',
      unavailable: 'ಲಭ್ಯವಿಲ್ಲ',
      forecastUnavailable: 'ಮುನ್ಸೂಚನೆ ಲಭ್ಯವಿಲ್ಲ',
      policyNote:
        'ನೀತಿ: ಪರಿಶೀಲಿತ ಎಪಿಎಂಸಿ ದಾಖಲೆಗಳು ಕಡಿಮೆ ಇದ್ದಾಗ KISAN PULSE AI ಎಂದಿಗೂ ಕೃತಕ ಬೆಲೆಗಳನ್ನು ಸೃಷ್ಟಿಸುವುದಿಲ್ಲ.',
      dayLabel: 'ದಿನ',
      forecastBadge: 'ಮುನ್ಸೂಚನೆ',
      bandLabel: 'ವ್ಯಾಪ್ತಿ',
      reliability: 'ವಿಶ್ವಾಸಾರ್ಹತೆ',
      modelLabel: 'ಮಾದರಿ',
      trainingSeries: 'ತರಬೇತಿ ಸರಣಿ',
      verifiedObsLabel: 'ಪರಿಶೀಲಿತ ದಾಖಲೆಗಳು',
      latestTrainingData: 'ಕೊನೆಯ ತರಬೇತಿ ದಿನಾಂಕ',
      walkForwardRmse: 'ವಾಕ್-ಫಾರ್ವರ್ಡ್ RMSE',
      matrixTitle: 'ಐದು ದಿನಗಳ AI ಬೆಲೆ ಮುನ್ಸೂಚನೆ ಪಟ್ಟಿ',
      matrixSubtitle: 'ಎಲ್ಲಾ ಬೆಲೆಗಳು ₹/ಕ್ವಿಂಟಾಲ್‌ನಲ್ಲಿ • ಕನಿಷ್ಠ ≤ ಮಾದರಿ ≤ ಗರಿಷ್ಠ ನಿಯಮ ಪಾಲಿಸಲಾಗಿದೆ',
      aiForecastOnly: 'AI ಮುನ್ಸೂಚನೆ ಮಾತ್ರ',
      horizonCol: 'ದಿನ',
      dateCol: 'ಮುನ್ಸೂಚನೆ ದಿನಾಂಕ',
      predMinCol: 'ಅಂದಾಜು ಕನಿಷ್ಠ',
      predModalCol: 'ಅಂದಾಜು ಮಾದರಿ',
      predMaxCol: 'ಅಂದಾಜು ಗರಿಷ್ಠ',
      uncertaintyCol: 'ಅನಿಶ್ಚಿತತೆ ವ್ಯಾಪ್ತಿ',
      vsLatestCol: 'ಪ್ರಸ್ತುತಕ್ಕೆ ಹೋಲಿಕೆ',
      labelCol: 'ಗುರುತು',
    },
    trends: {
      Increasing: 'ಏರಿಕೆ',
      Decreasing: 'ಇಳಿಕೆ',
      Stable: 'ಸ್ಥಿರ',
    },
    chart: {
      title: 'ಹಿಂದಿನ ನೈಜ ದರಗಳು ಮತ್ತು 5-ದಿನಗಳ AI ಮುನ್ಸೂಚನೆ',
      subtitle: 'ಘನ ರೇಖೆ: ನೈಜ ಮಾದರಿ ಬೆಲೆ (₹/ಕ್ವಿಂಟಾಲ್) • ಚುಕ್ಕೆ ರೇಖೆ: ML ಮುನ್ಸೂಚನೆ • ನೆರಳು: ಅನಿಶ್ಚಿತತೆ ವ್ಯಾಪ್ತಿ',
      noData: 'ಚಾರ್ಟ್ ತೋರಿಸಲು ದಿನಾಂಕ ಸಹಿತ ಮಾರುಕಟ್ಟೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
      latestVerified: 'ಇತ್ತೀಚಿನ ದರ',
      actualModal: 'ನೈಜ ಐತಿಹಾಸಿಕ ಮಾದರಿ ಬೆಲೆ',
      aiForecastModal: '5-ದಿನಗಳ AI ಮುನ್ಸೂಚನೆ',
      uncertaintyBand: 'ಅನುಭವಜನ್ಯ ಅನಿಶ್ಚಿತತೆ ವ್ಯಾಪ್ತಿ',
      range7d: 'ಕಳೆದ 7 ದಿನಗಳು',
      range15d: 'ಕಳೆದ 15 ದಿನಗಳು',
      range30d: 'ಕಳೆದ 30 ದಿನಗಳು',
      rangeNext5d: 'ಮುಂದಿನ 5 ದಿನಗಳು',
      rangeAll: 'ಪೂರ್ಣ ಇತಿಹಾಸ',
    },
    compare: {
      title: 'ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ಹೋಲಿಕೆ',
      subtitle: 'ಒಂದೇ ತಳಿ ಮತ್ತು ಘಟಕದ (₹/ಕ್ವಿಂಟಾಲ್) ಆಧಾರದಲ್ಲಿ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಗಳ ಹೋಲಿಕೆ.',
      varietyUnit: 'ತಳಿ ಮತ್ತು ಘಟಕ',
      sortBy: 'ಕ್ರಮಬದ್ಧಗೊಳಿಸಿ',
      highestOriginal: 'ಗರಿಷ್ಠ ಮೂಲ ಬೆಲೆ',
      highestPredicted: 'ಗರಿಷ್ಠ 5ನೇ ದಿನದ ಅಂದಾಜು',
      expectedIncrease: 'ನಿರೀಕ್ಷಿತ ಬೆಲೆ ಏರಿಕೆ (%)',
      lowestOriginal: 'ಕನಿಷ್ಠ ಮೂಲ ಬೆಲೆ',
      apmcMarket: 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
      district: 'ಜಿಲ್ಲೆ',
      obsDate: 'ದಿನಾಂಕ',
      originalModal: 'ಮೂಲ ಮಾದರಿ ಬೆಲೆ',
      minMax: 'ಕನಿಷ್ಠ – ಗರಿಷ್ಠ',
      day5Forecast: '5ನೇ ದಿನದ ಅಂದಾಜು',
      expectedChange: 'ನಿರೀಕ್ಷಿತ ಬದಲಾವಣೆ',
      history: 'ದಾಖಲೆಗಳು',
      source: 'ಮೂಲ',
      insufficient: 'ಸಾಕಷ್ಟು ಡೇಟಾ ಇಲ್ಲ',
      empty: 'ಈ ಬೆಳೆಗೆ ಹೋಲಿಸಬಹುದಾದ ಎಪಿಎಂಸಿ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    },
    ledger: {
      title: 'ಪರಿಶೀಲಿತ ಕರ್ನಾಟಕ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿ',
      subtitle: 'ಪ್ರತಿ ಸಾಲೂ ಮೂಲ ದಿನಾಂಕ, ತಳಿ, ದರ್ಜೆ ಮತ್ತು ₹/ಕ್ವಿಂಟಾಲ್ ಬೆಲೆಯನ್ನು ಒಳಗೊಂಡಿದೆ.',
      kramaTab: 'KRAMA ದಿನಾಂಕಿತ',
      sujalaTab: 'SUJALA-III ನೇರ ದರಗಳು',
      filterPlaceholderHist: 'ಎಪಿಎಂಸಿ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
      filterPlaceholderSujala: 'ಎಪಿಎಂಸಿ ಅಥವಾ ಬೆಳೆಯ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
      reset: 'ಮರುಹೊಂದಿಸಿ',
      showingPage: 'ಪುಟ',
      of: '/',
      records: 'ದಾಖಲೆಗಳು',
      prev: 'ಹಿಂದಿನ',
      next: 'ಮುಂದಿನ',
    },
    diagnostics: {
      title: 'ML ಬೆಲೆ ಮುನ್ಸೂಚನೆ ಎಂಜಿನ್ ಮತ್ತು ಮೌಲ್ಯಮಾಪನ',
      subtitle: '4 ಸಂಖ್ಯಾಶಾಸ್ತ್ರೀಯ ಮತ್ತು ML ಮಾದರಿಗಳ ಕಾಲಾನುಕ್ರಮ ಬ್ಯಾಕ್‌ಟೆಸ್ಟಿಂಗ್ ಫಲಿತಾಂಶ',
      seriesLabel: 'ಸ್ಥಿರ ತರಬೇತಿ ಸರಣಿ (ತಳಿ / ದರ್ಜೆ)',
      selectedModel: 'ಆಯ್ಕೆಯಾದ ಮಾದರಿ',
      outOfSample: 'ಪರೀಕ್ಷಾ RMSE / MAE',
      reliabilityIndex: 'ವಿಶ್ವಾಸಾರ್ಹತೆ ಸೂಚ್ಯಂಕ',
      exogenousFeatures: 'ಬಾಹ್ಯ ಅಂಶಗಳು',
      backtestTitle: 'ವಾಕ್-ಫಾರ್ವರ್ಡ್ ಬ್ಯಾಕ್‌ಟೆಸ್ಟ್ (ನೈಜ ಮತ್ತು ಅಂದಾಜು ಬೆಲೆ)',
      backtestSubtitle: 'ಪ್ರತಿ ಅಂದಾಜನ್ನೂ ಹಿಂದಿನ ನೈಜ ಡೇಟಾದಿಂದ ಮಾತ್ರ ಲೆಕ್ಕಹಾಕಲಾಗಿದೆ.',
      leaderboardTitle: 'ಮಾದರಿಗಳ ಕಾರ್ಯಕ್ಷಮತೆ ಪಟ್ಟಿ',
      reliabilityFactorsTitle: 'ಪಾರದರ್ಶಕ ವಿಶ್ವಾಸಾರ್ಹತೆ ಅಂಶಗಳು',
    },
    about: {
      title: 'KISAN PULSE AI — ಪರಿಶೀಲಿತ ಡೇಟಾ ಮೂಲಗಳು ಮತ್ತು ವಿನ್ಯಾಸ',
      intro:
        'KISAN PULSE AI ಸಂಪೂರ್ಣವಾಗಿ ಕರ್ನಾಟಕ ಸರ್ಕಾರ ಮತ್ತು ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ಆಧರಿಸಿದೆ. ಹಳೆಯ ದಾಖಲೆಗಳನ್ನು ಬ್ರೌಸರ್ IndexedDB ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ ಮತ್ತು 5 ದಿನಗಳ ಮುನ್ಸೂಚನೆಯನ್ನು ನಿಜವಾದ ವಾಕ್-ಫಾರ್ವರ್ಡ್ ML ಮೌಲ್ಯಮಾಪನದಿಂದ ರಚಿಸಲಾಗುತ್ತದೆ.',
      matrixTitle: 'ಸರ್ಕಾರಿ API ಮತ್ತು ಡೇಟಾ ಮೂಲಗಳ ಸ್ಥಿತಿ',
      officialPortal: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್',
      findingsTitle: '1. ಅಧಿಕೃತ ಡೇಟಾ ಪರಿಶೀಲನಾ ವರದಿ',
      principlesTitle: '2. ಪ್ರಾಮಾಣಿಕ AI ಮುನ್ಸೂಚನೆ ನಿಯಮಗಳು',
    },
    iot: {
      title: 'ನೇರ ಗೋದಾಮು IoT ಸೆನ್ಸರ್ ಮತ್ತು LCD ಸಿಂಕ್',
      subtitle: 'ಪ್ರತಿ 2 ಸೆಕೆಂಡ್‌ಗಳಿಗೊಮ್ಮೆ ನೇರ ತಾಪಮಾನ ಮತ್ತು ತೇವಾಂಶ ಮಾಹಿತಿ',
      hwOnline: 'ಹಾರ್ಡ್‌ವೇರ್ ಆನ್‌ಲೈನ್',
      hwOffline: 'ಹಾರ್ಡ್‌ವೇರ್ ಆಫ್‌ಲೈನ್',
      temperature: 'ತಾಪಮಾನ',
      humidity: 'ಸಾಪೇಕ್ಷ ಆರ್ದ್ರತೆ',
      lastSynced: 'ಕೊನೆಯ ಸಿಂಕ್',
      spoilageRisk: 'ಹಾಳಾಗುವ ಅಪಾಯ',
      safeOptimal: 'ಉತ್ತಮ ಸ್ಥಿತಿ',
      atRisk: 'ಹಾಳಾಗುವ ಅಪಾಯ',
      minTemp: 'ಕನಿಷ್ಠ ತಾಪಮಾನ (°C)',
      maxTemp: 'ಗರಿಷ್ಠ ತಾಪಮಾನ (°C)',
      minHum: 'ಕನಿಷ್ಠ ಆರ್ದ್ರತೆ (%)',
      maxHum: 'ಗರಿಷ್ಠ ಆರ್ದ್ರತೆ (%)',
      applySync: 'Apply & Sync LCD',
      syncingBtn: 'LCD ಸಿಂಕ್ ಆಗುತ್ತಿದೆ...',
      syncedSuccess: 'ಗೋದಾಮಿನ LCD ಗೆ ಮಿತಿಗಳನ್ನು ಸಿಂಕ್ ಮಾಡಲಾಗಿದೆ!',
      activeCrop: 'ಮೇಲ್ವಿಚಾರಣೆ ಬೆಳೆ',
      endpointLabel: 'Pinggy ಎಂಡ್‌ಪಾಯಿಂಟ್',
    },
  },
  hi: {
    tagline: 'अपनी मंडी जानें। भाव का अनुमान लगाएं। समझदारी से बेचें।',
    karnatakaBadge: 'कर्नाटक एपीएमसी',
    latestObs: 'नवीनतम तिथि',
    fetched: 'प्राप्त समय',
    autoDaily: 'ऑटो: दैनिक',
    auto6h: 'ऑटो: हर 6 घंटे',
    manualRefresh: 'मैनुअल रिफ्रेश',
    refreshData: 'डेटा रिफ्रेश करें',
    syncing: 'सिंक हो रहा है...',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    nav: {
      dashboard: 'डैशबोर्ड',
      predictor: 'भाव पूर्वानुमान मॉडल',
      prices: 'मंडी भाव',
      forecast: '5-दिन पूर्वानुमान',
      compare: 'मंडी तुलना',
      about: 'जानकारी',
    },
    selector: {
      state: 'राज्य',
      karnataka: 'कर्नाटक',
      verified: 'सत्यापित',
      crop: 'कृषि फसल',
      district: 'कर्नाटक जिला',
      market: 'एपीएमसी मंडी',
      loadingCrops: 'फसलें लोड हो रही हैं...',
      selectCrop: 'फसल चुनें...',
      selectDistrict: 'जिला चुनें...',
      selectMarket: 'मंडी चुनें...',
      searchPrefix: 'खोजें',
      noMatches: 'कोई सत्यापित परिणाम नहीं मिला',
      forecastReadyCrops: 'पूर्वानुमान-तैयार फसलें',
      verifiedCrops: 'सत्यापित फसलें',
      activeDistricts: 'सक्रिय जिले',
      loadedFor: 'लोड किया गया',
      statewideObs: 'राज्यव्यापी रिकॉर्ड',
      filterOn: 'पूर्वानुमान-तैयार फ़िल्टर: चालू (94 फसलें)',
      filterOff: 'सभी 271 फसलें दिख रही हैं',
      staleBadge: 'पुराना डेटा (>3 दिन)',
      freshBadge: 'ताज़ा दैनिक डेटा',
      sourcePrefix: 'स्रोत',
      dismiss: 'हटाएं',
      loadingTitle: 'सत्यापित कर्नाटक एपीएमसी रिकॉर्ड प्राप्त किए जा रहे हैं:',
      loadingSubtitle: 'KRAMA दैनिक डेटा और वॉक-फ़ॉरवर्ड ML सत्यापन चल रहा है',
    },
    split: {
      actualDataBadge: 'वास्तविक मंडी डेटा',
      staleDataBadge: 'पुराना डेटा',
      cachedBadge: 'कैश किया गया',
      sectionA: 'भाग A • वास्तविक एपीएमसी भाव',
      sectionB: 'भाग B • 5-दिन का AI पूर्वानुमान',
      verifiedModalPrice: 'सत्यापित मॉडल भाव',
      quintalUnit: '/ क्विंटल (INR)',
      minPrice: 'न्यूनतम भाव',
      maxPrice: 'अधिकतम भाव',
      arrivals: 'आवक (Arrivals)',
      noRecentObs: 'हाल का सत्यापित भाव उपलब्ध नहीं है:',
      noRecentObsHint:
        'आवक न होने या मंडी अवकाश के दिन दैनिक रिपोर्ट उपलब्ध नहीं होती। कृपया अन्य एपीएमसी चुनें या नीचे तुलना देखें।',
      marketObsDate: 'मंडी भाव तिथि',
      lastFetchTime: 'अंतिम प्राप्त समय',
      originalSource: 'मूल स्रोत',
      currentKapkSnapshot: 'वर्तमान दैनिक KAPC भाव',
      unavailable: 'उपलब्ध नहीं',
      forecastUnavailable: 'पूर्वानुमान उपलब्ध नहीं',
      policyNote:
        'नीति: पर्याप्त सत्यापित एपीएमसी डेटा के बिना KISAN PULSE AI कभी भी कृत्रिम इतिहास या नकली भाव नहीं बनाता।',
      dayLabel: 'दिन',
      forecastBadge: 'अनुमान',
      bandLabel: 'सीमा',
      reliability: 'विश्वसनीयता',
      modelLabel: 'मॉडल',
      trainingSeries: 'प्रशिक्षण श्रृंखला',
      verifiedObsLabel: 'सत्यापित रिकॉर्ड',
      latestTrainingData: 'अंतिम प्रशिक्षण तिथि',
      walkForwardRmse: 'वॉक-फ़ॉरवर्ड RMSE',
      matrixTitle: 'पांच-दिवसीय AI भाव पूर्वानुमान तालिका',
      matrixSubtitle: 'सभी भाव ₹/क्विंटल में • न्यूनतम ≤ मॉडल ≤ अधिकतम सुनिश्चित',
      aiForecastOnly: 'केवल AI पूर्वानुमान',
      horizonCol: 'अवधि',
      dateCol: 'अनुमान तिथि',
      predMinCol: 'अनुमानित न्यूनतम',
      predModalCol: 'अनुमानित मॉडल',
      predMaxCol: 'अनुमानित अधिकतम',
      uncertaintyCol: 'अनिश्चितता सीमा',
      vsLatestCol: 'वर्तमान से अंतर',
      labelCol: 'लेबल',
    },
    trends: {
      Increasing: 'तेज़ी (बढ़त)',
      Decreasing: 'मंदी (गिरावट)',
      Stable: 'स्थिर',
    },
    chart: {
      title: 'ऐतिहासिक वास्तविक भाव बनाम 5-दिन AI पूर्वानुमान',
      subtitle: 'ठोस रेखा: वास्तविक मॉडल भाव (₹/क्विंटल) • टूटी रेखा: ML पूर्वानुमान • छायांकित: अनिश्चितता सीमा',
      noData: 'इस चयन के लिए दिनांकित मंडी डेटा उपलब्ध नहीं है।',
      latestVerified: 'नवीनतम भाव',
      actualModal: 'वास्तविक ऐतिहासिक मॉडल भाव',
      aiForecastModal: '5-दिन AI पूर्वानुमान',
      uncertaintyBand: 'आनुभविक त्रुटि अनिश्चितता सीमा',
      range7d: 'पिछले 7 दिन',
      range15d: 'पिछले 15 दिन',
      range30d: 'पिछले 30 दिन',
      rangeNext5d: 'अगले 5 दिन',
      rangeAll: 'पूरा इतिहास',
    },
    compare: {
      title: 'कर्नाटक एपीएमसी तुलना',
      subtitle: 'समान किस्म और इकाई (₹/क्विंटल) के आधार पर कर्नाटक मंडियों की तुलना। पूर्वानुमान देखने के लिए मंडी चुनें।',
      varietyUnit: 'समान किस्म एवं इकाई',
      sortBy: 'क्रमबद्ध करें',
      highestOriginal: 'अधिकतम वास्तविक भाव',
      highestPredicted: 'अधिकतम 5-दिन अनुमानित भाव',
      expectedIncrease: 'अपेक्षित मूल्य वृद्धि (%)',
      lowestOriginal: 'न्यूनतम वास्तविक भाव',
      apmcMarket: 'एपीएमसी मंडी',
      district: 'जिला',
      obsDate: 'तिथि',
      originalModal: 'वास्तविक मॉडल',
      minMax: 'न्यूनतम – अधिकतम',
      day5Forecast: 'दिन +5 अनुमान',
      expectedChange: 'अपेक्षित बदलाव',
      history: 'रिकॉर्ड',
      source: 'स्रोत',
      insufficient: 'अपर्याप्त डेटा',
      empty: 'इस फसल के लिए तुलनात्मक मंडी रिकॉर्ड उपलब्ध नहीं हैं।',
    },
    ledger: {
      title: 'सत्यापित कर्नाटक एपीएमसी मंडी विवरण',
      subtitle: 'प्रत्येक पंक्ति में मूल मंडी तिथि, किस्म, ग्रेड, स्रोत और ₹/क्विंटल भाव दर्ज है।',
      kramaTab: 'KRAMA दिनांकित',
      sujalaTab: 'SUJALA-III लाइव भाव',
      filterPlaceholderHist: 'मंडी या जिले के नाम से फ़िल्टर करें...',
      filterPlaceholderSujala: 'मंडी या फसल के नाम से फ़िल्टर करें...',
      reset: 'रीसेट',
      showingPage: 'पृष्ठ',
      of: '/',
      records: 'रिकॉर्ड',
      prev: 'पिछला',
      next: 'अगला',
    },
    diagnostics: {
      title: 'ML पूर्वानुमान इंजन और वॉक-फ़ॉरवर्ड सत्यापन',
      subtitle: '4 सांख्यिकीय और ML मॉडलों का कालानुक्रमिक आउट-ऑफ़-सैंपल परीक्षण',
      seriesLabel: 'सुसंगत प्रशिक्षण श्रृंखला (किस्म / ग्रेड)',
      selectedModel: 'चयनित मॉडल',
      outOfSample: 'आउट-ऑफ़-सैंपल RMSE / MAE',
      reliabilityIndex: 'विश्वसनीयता सूचकांक',
      exogenousFeatures: 'बाह्य कारक',
      backtestTitle: 'वॉक-फ़ॉरवर्ड बैकटेस्ट (वास्तविक बनाम पूर्वानुमानित)',
      backtestSubtitle: 'प्रत्येक पूर्वानुमान केवल पिछले ऐतिहासिक डेटा से बिना किसी लीक के बनाया गया है।',
      leaderboardTitle: 'प्रत्याशी मॉडल प्रदर्शन तालिका',
      reliabilityFactorsTitle: 'पारदर्शी विश्वसनीयता कारक',
    },
    about: {
      title: 'KISAN PULSE AI — सत्यापित डेटा स्रोत और प्रणाली',
      intro:
        'KISAN PULSE AI पूरी तरह से कर्नाटक सरकार और भारत सरकार के आधिकारिक कृषि मंडी डेटा पर आधारित है। ऐतिहासिक रिकॉर्ड ब्राउज़र IndexedDB में सहेजे जाते हैं और 5-दिन का पूर्वानुमान वास्तविक वॉक-फ़ॉरवर्ड ML सत्यापन से तैयार होता है।',
      matrixTitle: 'सरकारी API और डेटा स्रोत सत्यापन स्थिति',
      officialPortal: 'आधिकारिक पोर्टल',
      findingsTitle: '1. आधिकारिक डेटा जांच निष्कर्ष',
      principlesTitle: '2. ईमानदार AI पूर्वानुमान सिद्धांत',
    },
    iot: {
      title: 'लाइव गोदाम IoT सेंसर और LCD सिंक',
      subtitle: 'कोल्ड स्टोरेज हार्डवेयर से हर 2 सेकंड में लाइव टेलीमेट्री',
      hwOnline: 'हार्डवेयर ऑनलाइन',
      hwOffline: 'हार्डवेयर ऑफ़लाइन',
      temperature: 'तापमान',
      humidity: 'सापेक्ष आर्द्रता',
      lastSynced: 'अंतिम सिंक',
      spoilageRisk: 'खराब होने का जोखिम',
      safeOptimal: 'सुरक्षित / अनुकूल',
      atRisk: 'खराब होने का जोखिम',
      minTemp: 'न्यूनतम तापमान (°C)',
      maxTemp: 'अधिकतम तापमान (°C)',
      minHum: 'न्यूनतम आर्द्रता (%)',
      maxHum: 'अधिकतम आर्द्रता (%)',
      applySync: 'Apply & Sync LCD',
      syncingBtn: 'LCD सिंक हो रहा है...',
      syncedSuccess: 'सीमाएं गोदाम LCD पर सिंक हो गईं!',
      activeCrop: 'निगरानी फसल',
      endpointLabel: 'Pinggy एंडपॉइंट',
    },
  },
};
