import React from 'react';
import { StyleSheet, Text, View, SafeAreaView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getWeatherInfo, WeatherItem } from './index';

export default function DetailsScreen() {
  const { weather } = useLocalSearchParams<{ weather?: string }>();
  const parsed: WeatherItem | null = weather ? JSON.parse(weather) : null;

  if (!parsed) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Podatki o vremenu niso na voljo.</Text>
      </SafeAreaView>
    );
  }

  const info = getWeatherInfo(parsed.weatherCode);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.detailCard}>
        <View style={[styles.detailIconCircle, { backgroundColor: info.color + '20' }]}>
          <Ionicons name={info.icon} size={54} color={info.color} />
        </View>

        <Text style={styles.detailCity}>{parsed.name}</Text>
        <Text style={styles.detailCountry}>
          {parsed.country} • {info.label}
        </Text>

        <Text style={styles.detailMainTemp}>
          {parsed.temperature !== undefined ? `${parsed.temperature} °C` : '--'}
        </Text>

        <View style={styles.infoGrid}>
          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Občutek</Text>
            <Text style={styles.infoValue}>
              {parsed.feelsLike !== undefined ? `${parsed.feelsLike} °C` : '--'}
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Vlaga</Text>
            <Text style={styles.infoValue}>
              {parsed.humidity !== undefined ? `${parsed.humidity} %` : '--'}
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Veter</Text>
            <Text style={styles.infoValue}>
              {parsed.windSpeed !== undefined ? `${parsed.windSpeed} km/h` : '--'}
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Tlak</Text>
            <Text style={styles.infoValue}>
              {parsed.pressure !== undefined ? `${Math.round(parsed.pressure)} hPa` : '--'}
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Najvišja / Najnižja</Text>
            <Text style={styles.infoValue}>
              {parsed.maxTemp !== null &&
              parsed.maxTemp !== undefined &&
              parsed.minTemp !== null &&
              parsed.minTemp !== undefined
                ? `${Math.round(parsed.maxTemp)}° / ${Math.round(parsed.minTemp)}°`
                : '--'}
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Padavine (dan)</Text>
            <Text style={styles.infoValue}>
              {parsed.precipitation !== undefined ? `${parsed.precipitation} mm` : '0 mm'}
            </Text>
          </View>
        </View>

        <Text style={styles.coordText}>
          Koordinate: {parsed.lat.toFixed(2)}, {parsed.lon.toFixed(2)}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    padding: 14,
  },
  errorText: {
    fontSize: 15,
    color: '#DC2626',
    textAlign: 'center',
    marginTop: 24,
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