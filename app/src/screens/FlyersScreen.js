import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Dimensions,
  Linking,
} from 'react-native';
import { Card, Title, Paragraph, ActivityIndicator, Chip } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';

const { width, height } = Dimensions.get('window');

export default function FlyersScreen({ navigation }) {
  const [flyers, setFlyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    loadFlyers();
    loadCategories();
  }, []);

  const loadFlyers = async () => {
    try {
      setLoading(true);
      const response = await apiService.getFlyers({
        category: selectedCategory || undefined,
        limit: 50
      });
      setFlyers(response.data.flyers || []);
    } catch (error) {
      console.error('Error loading flyers:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiService.getCategories();
      setCategories(response.data.categories || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFlyers();
    setRefreshing(false);
  };

  const handleCategoryFilter = (category) => {
    setSelectedCategory(selectedCategory === category ? '' : category);
  };

  const handleFlyerPress = (flyer) => {
    if (flyer.url) {
      Linking.openURL(flyer.url);
    }
  };

  const renderFlyer = ({ item }) => (
    <TouchableOpacity
      style={styles.flyerCard}
      onPress={() => handleFlyerPress(item)}
    >
      <Image
        source={{ uri: item.image || 'https://via.placeholder.com/400x300' }}
        style={styles.flyerImage}
        resizeMode="cover"
      />
      <View style={styles.flyerInfo}>
        <Text style={styles.flyerTitle} numberOfLines={2}>
          {item.title || 'Promotional Flyer'}
        </Text>
        {item.description && (
          <Text style={styles.flyerDescription} numberOfLines={3}>
            {item.description}
          </Text>
        )}
        <View style={styles.flyerMeta}>
          {item.category && (
            <Chip style={styles.categoryChip} textStyle={styles.chipText}>
              {item.category}
            </Chip>
          )}
          {item.validUntil && (
            <Text style={styles.validUntil}>
              Valid until: {new Date(item.validUntil).toLocaleDateString()}
            </Text>
          )}
        </View>
        {item.url && (
          <View style={styles.linkContainer}>
            <Ionicons name="link-outline" size={16} color="#007AFF" />
            <Text style={styles.linkText}>View Details</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderCategoryFilter = () => (
    <View style={styles.filterContainer}>
      <Text style={styles.filterLabel}>Filter by Category:</Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={['All', ...categories]}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedCategory === item && styles.selectedFilterChip
            ]}
            onPress={() => handleCategoryFilter(item === 'All' ? '' : item)}
          >
            <Text style={[
              styles.filterChipText,
              selectedCategory === item && styles.selectedFilterChipText
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
        keyExtractor={(item, index) => `filter-${index}`}
        contentContainerStyle={styles.filterList}
      />
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="images-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>No flyers available</Text>
      <Text style={styles.emptySubtext}>
        {selectedCategory ? `No flyers found for ${selectedCategory}` : 'Check back later for new promotions'}
      </Text>
    </View>
  );

  if (loading && flyers.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading flyers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderCategoryFilter()}
      
      <FlatList
        data={flyers}
        renderItem={renderFlyer}
        keyExtractor={(item, index) => `flyer-${index}`}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={!loading ? renderEmptyState() : null}
        ListHeaderComponent={
          flyers.length > 0 ? (
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Current Promotions</Text>
              <Text style={styles.headerSubtitle}>
                {flyers.length} flyer{flyers.length !== 1 ? 's' : ''} available
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContainer}
      />
    </View>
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
  filterContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  filterList: {
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  selectedFilterChip: {
    backgroundColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 12,
    color: '#666',
  },
  selectedFilterChipText: {
    color: 'white',
  },
  header: {
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  listContainer: {
    paddingBottom: 16,
  },
  flyerCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    elevation: 2,
    overflow: 'hidden',
  },
  flyerImage: {
    width: '100%',
    height: 200,
  },
  flyerInfo: {
    padding: 16,
  },
  flyerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  flyerDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  flyerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryChip: {
    backgroundColor: '#e3f2fd',
  },
  chipText: {
    fontSize: 10,
    color: '#007AFF',
  },
  validUntil: {
    fontSize: 12,
    color: '#999',
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  linkText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
}); 