import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text, View, Pressable } from 'react-native';

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5096';

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <Text style={styles.brand}>✈ SKYCHEAP</Text>
        <Text style={styles.kicker}>TU PRÓXIMO DESTINO</Text>
        <Text style={styles.title}>El mundo, más cerca.</Text>
        <Text style={styles.copy}>Busca vuelos, guarda ofertas y gestiona tus viajes desde una sola aplicación.</Text>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>Buscar vuelos</Text>
        </Pressable>
        <Text style={styles.api}>API configurada: {apiUrl}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#07172d' },
  container: { flex: 1, justifyContent: 'center', padding: 28, backgroundColor: '#0b2c4b' },
  brand: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 3, marginBottom: 72 },
  kicker: { color: '#7dd3fc', fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  title: { color: '#fff', fontSize: 42, fontWeight: '800', marginTop: 12 },
  copy: { color: '#c4d9e9', fontSize: 16, lineHeight: 24, marginTop: 14 },
  button: { backgroundColor: '#38bdf8', padding: 16, borderRadius: 30, alignItems: 'center', marginTop: 28 },
  buttonText: { color: '#04213a', fontWeight: '800' },
  api: { color: '#8daec5', fontSize: 11, marginTop: 42 }
});
