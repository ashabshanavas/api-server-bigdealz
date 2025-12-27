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
  ScrollView,
} from 'react-native';
import { Card, Title, Paragraph, Button, ActivityIndicator, Chip, Searchbar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';

const { width } = Dimensions.get('window');

export default function ProductsScreen({ navigation, route }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  const routeCategory = route.params?.category;

  useEffect(() => {
    if (routeCategory) {
      setSelectedCategory(routeCategory);
    }
    loadCategories();
    loadBrands();
    loadProducts();
  }, [routeCategory]);

  const loadCategories = async () => {
    try {
      const response = await apiService.getCategories();
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadBrands = async () => {
    try {
      const response = await apiService.getBrands();
      setBrands(response.data.brands);
    } catch (error) {
      console.error('Error loading brands:', error);
    }
  };

  const loadProducts = async (pageNum = 1, append = false) => {
    try {
      setLoading(true);
      
      const params = {
        page: pageNum,
        limit: 20,
        sortBy,
        sortOrder,
      };

      if (searchQuery) params.search = searchQuery;
      if (selectedCategory) params.category = selectedCategory;
      if (selectedBrand) params.brand = selectedBrand;

      const response = await apiService.getProducts(params);
      
      if (append) {
        setProducts([...products, ...response.data.products]);
      } else {
        setProducts(response.data.products);
      }
      
      setHasNext(response.data.pagination.hasNext);
      setPage(pageNum);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProducts(1, false);
    setRefreshing(false);
  };

  const loadMore = () => {
    if (hasNext && !loading) {
      loadProducts(page + 1, true);
    }
  };

  const handleSearch = () => {
    loadProducts(1, false);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedBrand('');
    setSearchQuery('');
    setSortBy('name');
    setSortOrder('asc');
    loadProducts(1, false);
  };

  const renderProduct = ({ item }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
    >
      <Image
        source={{ uri: item.image || 'https://via.placeholder.com/150' }}
        style={styles.productImage}
        resizeMode="cover"
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.product_name}
        </Text>
        <Text style={styles.productCategory}>{item.category}</Text>
        <View style={styles.priceContainer}>
          <Text style={styles.productPrice}>
            QAR {item.models?.[0]?.offer_price || 'N/A'}
          </Text>
          {item.models?.[0]?.before_price && (
            <Text style={styles.originalPrice}>
              QAR {item.models[0].before_price}
            </Text>
          )}
        </View>
        {item.models?.[0]?.capacity && (
          <Text style={styles.capacity}>{item.models[0].capacity}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderFilters = () => (
    <View style={styles.filtersContainer}>
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Category:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Chip
            selected={selectedCategory === ''}
            onPress={() => setSelectedCategory('')}
            style={styles.filterChip}
          >
            All
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category}
              selected={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
              style={styles.filterChip}
            >
              {category}
            </Chip>
          ))}
        </ScrollView>
      </View>

      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Brand:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Chip
            selected={selectedBrand === ''}
            onPress={() => setSelectedBrand('')}
            style={styles.filterChip}
          >
            All
          </Chip>
          {brands.map((brand) => (
            <Chip
              key={brand}
              selected={selectedBrand === brand}
              onPress={() => setSelectedBrand(brand)}
              style={styles.filterChip}
            >
              {brand}
            </Chip>
          ))}
        </ScrollView>
      </View>

      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Sort:</Text>
        <Chip
          selected={sortBy === 'name'}
          onPress={() => setSortBy('name')}
          style={styles.filterChip}
        >
          Name
        </Chip>
        <Chip
          selected={sortBy === 'price'}
          onPress={() => setSortBy('price')}
          style={styles.filterChip}
        >
          Price
        </Chip>
        <Chip
          selected={sortOrder === 'asc'}
          onPress={() => setSortOrder('asc')}
          style={styles.filterChip}
        >
          ↑
        </Chip>
        <Chip
          selected={sortOrder === 'desc'}
          onPress={() => setSortOrder('desc')}
          style={styles.filterChip}
        >
          ↓
        </Chip>
      </View>

      <Button onPress={clearFilters} mode="outlined" style={styles.clearButton}>
        Clear Filters
      </Button>
    </View>
  );

  if (loading && products.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Searchbar
          placeholder="Search products..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          onSubmitEditing={handleSearch}
          style={styles.searchBar}
        />
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Ionicons name="filter" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {showFilters && renderFilters()}

      <FlatList
        data={products}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.productRow}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.1}
        ListFooterComponent={
          loading && products.length > 0 ? (
            <ActivityIndicator size="small" color="#007AFF" style={styles.loadingMore} />
          ) : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No products found</Text>
              <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
            </View>
          ) : null
        }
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
  header: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: 'white',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    marginRight: 12,
  },
  filterButton: {
    padding: 8,
  },
  filtersContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 12,
    minWidth: 60,
  },
  filterChip: {
    marginRight: 8,
  },
  clearButton: {
    marginTop: 8,
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  productCard: {
    width: (width - 48) / 2,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 120,
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginRight: 8,
  },
  originalPrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  capacity: {
    fontSize: 11,
    color: '#666',
  },
  loadingMore: {
    padding: 16,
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