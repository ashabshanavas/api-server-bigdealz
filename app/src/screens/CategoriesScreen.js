import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Card, Title, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';

const { width } = Dimensions.get('window');

export default function CategoriesScreen({ navigation }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await apiService.getCategories();
      setCategories(response.data.categories || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCategories();
    setRefreshing(false);
  };

  const handleCategoryPress = (category) => {
    navigation.navigate('Products', { 
      screen: 'ProductsList', 
      params: { category: category } 
    });
  };

  const renderCategory = ({ item, index }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => handleCategoryPress(item)}
    >
      <View style={styles.categoryIcon}>
        <Ionicons 
          name={getCategoryIcon(item)} 
          size={32} 
          color="#007AFF" 
        />
      </View>
      <View style={styles.categoryInfo}>
        <Text style={styles.categoryName}>{item}</Text>
        <Text style={styles.categorySubtext}>Browse products</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#ccc" />
    </TouchableOpacity>
  );

  const getCategoryIcon = (category) => {
    const categoryLower = category.toLowerCase();
    
    if (categoryLower.includes('electronics') || categoryLower.includes('phone')) {
      return 'phone-portrait';
    } else if (categoryLower.includes('food') || categoryLower.includes('beverage')) {
      return 'restaurant';
    } else if (categoryLower.includes('clothing') || categoryLower.includes('fashion')) {
      return 'shirt';
    } else if (categoryLower.includes('home') || categoryLower.includes('garden')) {
      return 'home';
    } else if (categoryLower.includes('sports') || categoryLower.includes('fitness')) {
      return 'fitness';
    } else if (categoryLower.includes('beauty') || categoryLower.includes('cosmetic')) {
      return 'rose';
    } else if (categoryLower.includes('automotive') || categoryLower.includes('car')) {
      return 'car';
    } else if (categoryLower.includes('book') || categoryLower.includes('education')) {
      return 'library';
    } else if (categoryLower.includes('toy') || categoryLower.includes('game')) {
      return 'game-controller';
    } else if (categoryLower.includes('health') || categoryLower.includes('medical')) {
      return 'medical';
    } else {
      return 'grid';
    }
  };

  const renderPopularCategories = () => (
    <View style={styles.section}>
      <Title style={styles.sectionTitle}>Popular Categories</Title>
      <View style={styles.popularGrid}>
        {['Electronics', 'Food & Beverages', 'Clothing', 'Home & Garden'].map((category) => (
          <TouchableOpacity
            key={category}
            style={styles.popularCard}
            onPress={() => handleCategoryPress(category)}
          >
            <View style={styles.popularIcon}>
              <Ionicons 
                name={getCategoryIcon(category)} 
                size={24} 
                color="#007AFF" 
              />
            </View>
            <Text style={styles.popularName}>{category}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading categories...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={categories}
        renderItem={renderCategory}
        keyExtractor={(item, index) => `category-${index}`}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={renderPopularCategories()}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="list-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No categories found</Text>
            <Text style={styles.emptySubtext}>Try refreshing the page</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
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
  section: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  popularCard: {
    width: (width - 48) / 2,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  popularIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  popularName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    color: '#333',
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 16,
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f0f8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  categorySubtext: {
    fontSize: 12,
    color: '#666',
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 16,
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
  },
}); 