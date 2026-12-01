import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

// 서울 기준 (나중에 지역 선택 기능으로 바꿀 거예요)
const URL =
  'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&hourly=temperature_2m,relative_humidity_2m&past_days=1&forecast_days=1&timezone=Asia%2FSeoul';

export default function App() {
  const [main, setMain] = useState('');
  const [sub, setSub] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(URL)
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
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.sub}>날씨를 불러오지 못했어요</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.place}>서울</Text>
      <Text style={styles.main}>{main}</Text>
      <Text style={styles.sub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f7fa',
    padding: 24,
  },
  place: { fontSize: 18, color: '#667', marginBottom: 12 },
  main: { fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
  sub: { fontSize: 20, color: '#445', marginTop: 12, textAlign: 'center' },
});
