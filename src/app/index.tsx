import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CityItem {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}

interface WeatherItem extends CityItem {
  temperature?: number;
  feelsLike?: number;
  humidity?: number;
  windSpeed?: number;
  pressure?: number;
  weatherCode?: number;
  maxTemp?: number | null;
  minTemp?: number | null;
  precipitation?: number;
}

const DEFAULT_CITIES: CityItem[] = [
  { id: '3188582', name: 'Velenje', country: 'Slovenia', lat: 46.3592, lon: 15.1103 },
  { id: '3196359', name: 'Ljubljana', country: 'Slovenia', lat: 46.0511, lon: 14.5051 },
  { id: '3195506', name: 'Maribor', country: 'Slovenia', lat: 46.5547, lon: 15.6459 },
  { id: '3202605', name: 'Celje', country: 'Slovenia', lat: 46.2309, lon: 15.2604 },
  { id: '3197325', name: 'Koper', country: 'Slovenia', lat: 45.5469, lon: 13.7294 },
  { id: '3194375', name: 'Murska Sobota', country: 'Slovenia', lat: 46.6625, lon: 16.1664 },
  { id: '3192241', name: 'Novo mesto', country: 'Slovenia', lat: 45.804, lon: 15.1689 },
  { id: '2761369', name: 'Dunaj', country: 'Austria', lat: 48.2082, lon: 16.3738 },
];

const getWeatherInfo = (code?: number): { label: string; icon: any; color: string } => {
  if (code === 0) {
    return { label: 'Jasno', icon: 'sunny', color: '#F59E0B' };
  }
  if (code !== undefined && [1, 2, 3].includes(code)) {
    return { label: 'Delno oblačno', icon: 'partly-sunny', color: '#3B82F6' };
  }
  if (code !== undefined && [45, 48].includes(code)) {
    return { label: 'Megla', icon: 'cloud', color: '#94A3B8' };
  }
  if (
    code !== undefined &&
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)
  ) {
    return { label: 'Dež', icon: 'rainy', color: '#0284C7' };
  }
  if (code !== undefined && [71, 73, 75, 77, 85, 86].includes(code)) {
    return { label: 'Sneg', icon: 'snow', color: '#38BDF8' };
  }
  if (code !== undefined && [95, 96, 99].includes(code)) {
    return { label: 'Nevihta', icon: 'thunderstorm', color: '#7C3AED' };
  }
  return { label: 'Spremenljivo', icon: 'cloudy', color: '#64748B' };
};

export default function App() {
  const [cities, setCities] = useState<CityItem[]>(DEFAULT_CITIES);
  const [weatherItems, setWeatherItems] = useState<WeatherItem[]>([]);
  const [selectedWeather, setSelectedWeather] = useState<WeatherItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'CLEAR' | 'RAIN'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeatherForCities = useCallback(async (cityList: CityItem[], isRefresh = false) => {
    try {
      if (!isRefresh) {
        setLoading(true);
      }
      setError(null);

      const results = await Promise.all(
        cityList.map(async (city) => {
          try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
            const response = await fetch(url);
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const current = data.current || {};
            const daily = data.daily || {};

            return {
              id: city.id,
              name: city.name,
              country: city.country,
              lat: city.lat,
              lon: city.lon,
              temperature: current.temperature_2m,
              feelsLike: current.apparent_temperature,
              humidity: current.relative_humidity_2m,
              windSpeed: current.wind_speed_10m,
              pressure: current.pressure_msl,
              weatherCode: current.weather_code,
              maxTemp: daily.temperature_2m_max ? daily.temperature_2m_max[0] : null,
              minTemp: daily.temperature_2m_min ? daily.temperature_2m_min[0] : null,
              precipitation: daily.precipitation_sum ? daily.precipitation_sum[0] : 0,
            } as WeatherItem;
          } catch {
            return null;
          }
        })
      );

      const validResults = results.filter((item): item is WeatherItem => item !== null);

      if (validResults.length === 0) {
        setError(
          'Podatkov o vremenu ni bilo mogoče naložiti. Preverite internetno povezavo ali dostop do api.open-meteo.com.'
        );
      } else {
        setWeatherItems(validResults);
      }
    } catch (err: any) {
      setError(`Napaka pri nalaganju: ${err?.message || 'neznana napaka'}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWeatherForCities(cities);
  }, [cities, fetchWeatherForCities]);

  const handleSearchCity = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=5&language=sl&format=json`;
      const res = await fetch(geoUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const geoData = await res.json();

      if (!geoData.results || geoData.results.length === 0) {
        setLoading(false);
        setError(`Kraj "${trimmed}" ni bil najden.`);
        return;
      }

      const found = geoData.results[0];
      const newCity: CityItem = {
        id: String(found.id),
        name: found.name,
        country: found.country || '',
        lat: found.latitude,
        lon: found.longitude,
      };

      setCities((prev) => {
        const exists = prev.some((c) => c.id === newCity.id);
        return exists ? prev : [newCity, ...prev];
      });
      setSearchQuery('');
    } catch (err: any) {
      setLoading(false);
      setError(`Pri iskanju kraja je prišlo do napake (${err?.message || 'omrežje'}).`);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchWeatherForCities(cities, true);
  };

  const filteredItems = weatherItems.filter((item) => {
    const matchesText =
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      item.country.toLowerCase().includes(searchQuery.trim().toLowerCase());

    if (!matchesText) {
      return false;
    }

    const code = item.weatherCode;
    if (filterType === 'CLEAR') {
      return code === 0 || code === 1 || code === 2;
    }
    if (filterType === 'RAIN') {
      return (
        code !== undefined &&
        [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)
      );
    }
    return true;
  });

  const renderItem = ({ item }: { item: WeatherItem }) => {
    const info = getWeatherInfo(item.weatherCode);
    return (
      <TouchableOpacity style={styles.card} onPress={() => setSelectedWeather(item)}>
        <View style={[styles.iconBadge, { backgroundColor: info.color + '20' }]}>
          <Ionicons name={info.icon} size={30} color={info.color} />
        </View>

        <View style={styles.cardMiddle}>
          <Text style={styles.cityName}>{item.name}</Text>
          <Text style={styles.citySub}>
            {item.country ? `${item.country} • ` : ''}
            {info.label}
          </Text>
        </View>

        <View style={styles.cardRight}>
          <Text style={styles.tempText}>
            {item.temperature !== undefined ? `${Math.round(item.temperature)}°C` : '--'}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </View>
      </TouchableOpacity>
    );
  };

  const selectedInfo = selectedWeather ? getWeatherInfo(selectedWeather.weatherCode) : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Vreme (Open-Meteo)</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filtriraj ali poišči kraj..."
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchCity}
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearchCity}>
          <Ionicons name="search" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filterType === 'ALL' && styles.filterChipActive]}
          onPress={() => setFilterType('ALL')}
        >
          <Text style={[styles.filterText, filterType === 'ALL' && styles.filterTextActive]}>
            Vsi kraji
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filterType === 'CLEAR' && styles.filterChipActive]}
          onPress={() => setFilterType('CLEAR')}
        >
          <Text style={[styles.filterText, filterType === 'CLEAR' && styles.filterTextActive]}>
            Sončno / Jasno
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filterType === 'RAIN' && styles.filterChipActive]}
          onPress={() => setFilterType('RAIN')}
        >
          <Text style={[styles.filterText, filterType === 'RAIN' && styles.filterTextActive]}>
            Dež / Nevihte
          </Text>
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Nalaganje vremenskih podatkov...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Ionicons name="warning-outline" size={56} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchWeatherForCities(cities)}
          >
            <Text style={styles.retryButtonText}>Poskusi znova</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563EB']} />
          }
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={styles.emptyText}>Ni zadetkov za izbrani filter ali iskanje.</Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}

      <Modal
        visible={!!selectedWeather}
        animationType="slide"
        onRequestClose={() => setSelectedWeather(null)}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.modalHeader}>
            <Text style={styles.topTitle}>Podrobnosti vremena</Text>
            <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedWeather(null)}>
              <Text style={styles.closeButtonText}>Zapri</Text>
            </TouchableOpacity>
          </View>

          {selectedWeather && selectedInfo && (
            <View style={styles.detailCard}>
              <View style={[styles.detailIconCircle, { backgroundColor: selectedInfo.color + '20' }]}>
                <Ionicons name={selectedInfo.icon} size={54} color={selectedInfo.color} />
              </View>

              <Text style={styles.detailCity}>{selectedWeather.name}</Text>
              <Text style={styles.detailCountry}>
                {selectedWeather.country} • {selectedInfo.label}
              </Text>

              <Text style={styles.detailMainTemp}>
                {selectedWeather.temperature !== undefined
                  ? `${selectedWeather.temperature} °C`
                  : '--'}
              </Text>

              <View style={styles.infoGrid}>
                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Občutek</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.feelsLike !== undefined ? `${selectedWeather.feelsLike} °C` : '--'}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Vlaga</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.humidity !== undefined ? `${selectedWeather.humidity} %` : '--'}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Veter</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.windSpeed !== undefined
                      ? `${selectedWeather.windSpeed} km/h`
                      : '--'}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Tlak</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.pressure !== undefined
                      ? `${Math.round(selectedWeather.pressure)} hPa`
                      : '--'}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Najvišja / Najnižja</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.maxTemp !== null &&
                    selectedWeather.maxTemp !== undefined &&
                    selectedWeather.minTemp !== null &&
                    selectedWeather.minTemp !== undefined
                      ? `${Math.round(selectedWeather.maxTemp)}° / ${Math.round(
                          selectedWeather.minTemp
                        )}°`
                      : '--'}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Padavine (dan)</Text>
                  <Text style={styles.infoValue}>
                    {selectedWeather.precipitation !== undefined
                      ? `${selectedWeather.precipitation} mm`
                      : '0 mm'}
                  </Text>
                </View>
              </View>

              <Text style={styles.coordText}>
                Koordinate: {selectedWeather.lat.toFixed(2)}, {selectedWeather.lon.toFixed(2)}
              </Text>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    padding: 14,
  },
  topBar: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  modalHeader: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },
  searchRow: {
    flexDirection: 'row',
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
  },
  searchButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  filterChip: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  filterTextActive: {
    color: '#FFF',
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardMiddle: {
    flex: 1,
  },
  cityName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  citySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tempText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 15,
    color: '#475569',
  },
  errorText: {
    marginTop: 12,
    fontSize: 15,
    color: '#DC2626',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 14,
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  emptyText: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
  },
  detailCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailCity: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  detailCountry: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  detailMainTemp: {
    fontSize: 42,
    fontWeight: '900',
    color: '#2563EB',
    marginVertical: 14,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  infoBox: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 4,
  },
  coordText: {
    marginTop: 16,
    fontSize: 12,
    color: '#94A3B8',
  },
});