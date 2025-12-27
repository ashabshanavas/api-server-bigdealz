import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Card, Title, Paragraph, Button, Switch, Divider, List } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';

export default function ProfileScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const response = await apiService.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContactSupport = () => {
    Alert.alert(
      'Contact Support',
      'How would you like to contact us?',
      [
        {
          text: 'Email',
          onPress: () => Linking.openURL('mailto:support@dohadeals.com'),
        },
        {
          text: 'Phone',
          onPress: () => Linking.openURL('tel:+97412345678'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleShareApp = () => {
    Alert.alert(
      'Share Doha Deals',
      'Share this app with your friends and family!',
      [
        {
          text: 'Share',
          onPress: () => {
            // In a real app, you would use Share API
            console.log('Share app');
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleRateApp = () => {
    Alert.alert(
      'Rate Doha Deals',
      'Enjoying the app? Please rate us!',
      [
        {
          text: 'Rate Now',
          onPress: () => {
            // In a real app, you would open app store
            console.log('Rate app');
          },
        },
        {
          text: 'Later',
          style: 'cancel',
        },
      ]
    );
  };

  const handlePrivacyPolicy = () => {
    Linking.openURL('https://dohadeals.com/privacy');
  };

  const handleTermsOfService = () => {
    Linking.openURL('https://dohadeals.com/terms');
  };

  const handleAbout = () => {
    Alert.alert(
      'About Doha Deals',
      'Doha Deals is your premier destination for discovering the best deals and promotions across Qatar. Find amazing offers on products and services from trusted local businesses.\n\nVersion: 1.0.0\nBuild: 2024.1.1',
      [
        {
          text: 'OK',
        },
      ]
    );
  };

  const renderUserSection = () => (
    <Card style={styles.userCard}>
      <Card.Content style={styles.userContent}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person-circle" size={80} color="#007AFF" />
        </View>
        <View style={styles.userInfo}>
          <Title style={styles.userName}>Welcome to Doha Deals</Title>
          <Paragraph style={styles.userSubtitle}>
            Discover amazing deals in Qatar
          </Paragraph>
        </View>
      </Card.Content>
    </Card>
  );

  const renderStatsSection = () => {
    if (!stats) return null;

    return (
      <Card style={styles.statsCard}>
        <Card.Content>
          <Title style={styles.statsTitle}>App Statistics</Title>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.totalProducts || 0}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.totalCategories || 0}</Text>
              <Text style={styles.statLabel}>Categories</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.totalBrands || 0}</Text>
              <Text style={styles.statLabel}>Brands</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.totalFlyers || 0}</Text>
              <Text style={styles.statLabel}>Flyers</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
    );
  };

  const renderSettingsSection = () => (
    <Card style={styles.settingsCard}>
      <Card.Content>
        <Title style={styles.sectionTitle}>Settings</Title>
        
        <List.Item
          title="Push Notifications"
          description="Get notified about new deals"
          left={(props) => <List.Icon {...props} icon="bell" />}
          right={() => (
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              color="#007AFF"
            />
          )}
        />
        
        <Divider />
        
        <List.Item
          title="Dark Mode"
          description="Use dark theme"
          left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
          right={() => (
            <Switch
              value={darkModeEnabled}
              onValueChange={setDarkModeEnabled}
              color="#007AFF"
            />
          )}
        />
      </Card.Content>
    </Card>
  );

  const renderSupportSection = () => (
    <Card style={styles.supportCard}>
      <Card.Content>
        <Title style={styles.sectionTitle}>Support & Feedback</Title>
        
        <List.Item
          title="Contact Support"
          description="Get help with the app"
          left={(props) => <List.Icon {...props} icon="help-circle" />}
          onPress={handleContactSupport}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        
        <Divider />
        
        <List.Item
          title="Share App"
          description="Tell friends about Doha Deals"
          left={(props) => <List.Icon {...props} icon="share-variant" />}
          onPress={handleShareApp}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        
        <Divider />
        
        <List.Item
          title="Rate App"
          description="Rate us on the app store"
          left={(props) => <List.Icon {...props} icon="star" />}
          onPress={handleRateApp}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </Card.Content>
    </Card>
  );

  const renderLegalSection = () => (
    <Card style={styles.legalCard}>
      <Card.Content>
        <Title style={styles.sectionTitle}>Legal</Title>
        
        <List.Item
          title="Privacy Policy"
          left={(props) => <List.Icon {...props} icon="shield-check" />}
          onPress={handlePrivacyPolicy}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        
        <Divider />
        
        <List.Item
          title="Terms of Service"
          left={(props) => <List.Icon {...props} icon="file-document" />}
          onPress={handleTermsOfService}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        
        <Divider />
        
        <List.Item
          title="About"
          left={(props) => <List.Icon {...props} icon="information" />}
          onPress={handleAbout}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </Card.Content>
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="person" size={64} color="#007AFF" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {renderUserSection()}
      {renderStatsSection()}
      {renderSettingsSection()}
      {renderSupportSection()}
      {renderLegalSection()}
      
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Doha Deals v1.0.0
        </Text>
        <Text style={styles.footerSubtext}>
          © 2024 Doha Deals. All rights reserved.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  userCard: {
    margin: 16,
    elevation: 4,
  },
  userContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  userSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  statsCard: {
    margin: 16,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  settingsCard: {
    margin: 16,
    elevation: 4,
  },
  supportCard: {
    margin: 16,
    elevation: 4,
  },
  legalCard: {
    margin: 16,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  footer: {
    alignItems: 'center',
    padding: 24,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#999',
  },
}); 