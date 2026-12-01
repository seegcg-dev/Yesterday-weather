import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

const CITIES = [
  { name: '서울', lat: 37.5665, lon: 126.978 },
  { name: '부산', lat: 35.1796, lon: 129.0756 },
  { name: '대구', lat: 35.8714, lon: 128.6014 },
  { name: '인천', lat: 37.4563, lon: 126.7052 },
  { name: '광주', lat: 35.1595, lon: 126.8526 },
  { name: '대전', lat: 36.3504, lon: 127.3845 },
  { name: '제주', lat: 33.4996, lon: 126.5312 },
];

export default function App() {
  const [city, setCity] = useState(CITIES[0]);
  const [main, setMain] = useState('');
  const [sub, setSub] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
      '&hourly=temperature_2m,relative_humidity_2m&past_days=1&forecast_days=1&timezone=Asia%2FSeoul';

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        const hour = new Date().getHours();
        const now = 24 + hour; // 오늘 지금 시각
        const before = hour; // 어제 같은 시각
        const temp = data.hourly.temperature_2m;
        const hum = data.hourly.relative_humidity_2m;

        const dT = Math.round(temp[now] - temp[before]);
        const dH = Math.round(hum[now] - hum[before]);

        if (Math.abs(dT) <= 1) {
          setMain('어제와 비슷한 기온이에요');
        } else {
          setMain(`어제보다 ${Math.abs(dT)}도 ${dT > 0 ? '높아요' : '낮아요'}`);
        }

        if (Math.abs(dH) <= 5) {
          setSub('습도는 어제와 비슷해요');
        } else {
          setSub(`습도는 어제보다 ${dH > 0 ? '높아요' : '낮아요'}`);
        }
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [city]);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.place}>{city.name}</Text>
        {loading ? (
          <ActivityIndicator size="large" />
        ) : error ? (
          <Text style={styles.sub}>날씨를 불러오지 못했어요</Text>
        ) : (
          <>
            <Text style={styles.main}>{main}</Text>
            <Text style={styles.sub}>{sub}</Text>
          </>
        )}
      </View>

      <View style={styles.bar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CITIES.map((c) => (
            <TouchableOpacity
              key={c.name}
              style={[styles.chip, c.name === city.name && styles.chipOn]}
              onPress={() => setCity(c)}
            >
              <Text
                style={[styles.chipText, c.name === city.name && styles.chipTextOn]}
              >
                {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  place: { fontSize: 18, color: '#667', marginBottom: 12 },
  main: { fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
  sub: { fontSize: 20, color: '#445', marginTop: 12, textAlign: 'center' },
  bar: { paddingVertical: 24, paddingHorizontal: 12 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#e3e8ef',
    marginRight: 8,
  },
  chipOn: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 16, color: '#334' },
  chipTextOn: { color: '#fff', fontWeight: 'bold' },
});
