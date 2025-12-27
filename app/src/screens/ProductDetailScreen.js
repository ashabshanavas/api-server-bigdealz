import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Linking,
} from 'react-native';
import { Card, Title, Paragraph, Button, ActivityIndicator, Chip, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen({ navigation, route }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState(0);

  const { productId } = route.params;

  useEffect(() => {
    loadProduct();
  }, [productId]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      const response = await apiService.getProductById(productId);
      setProduct(response.data.product);
      if (response.data.product.models && response.data.product.models.length > 0) {
        setSelectedModel(0);
      }
    } catch (error) {
      console.error('Error loading product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    // Implement sharing functionality
    console.log('Share product:', product?.product_name);
  };

  const handleCall = () => {
    if (product?.phone) {
      Linking.openURL(`tel:${product.phone}`);
    }
  };

  const handleWebsite = () => {
    if (product?.website) {
      Linking.openURL(product.website);
    }
  };

  const renderProductImage = () => (
    <View style={styles.imageContainer}>
      <Image
        source={{ uri: product?.image || 'https://via.placeholder.com/400' }}
        style={styles.productImage}
        resizeMode="cover"
      />
      <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
        <Ionicons name="share-outline" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );

  const renderProductInfo = () => (
    <Card style={styles.infoCard}>
      <Card.Content>
        <Title style={styles.productName}>{product?.product_name}</Title>
        <Text style={styles.productCategory}>{product?.category}</Text>
        
        {product?.brand && (
          <View style={styles.brandContainer}>
            <Text style={styles.brandLabel}>Brand:</Text>
            <Chip style={styles.brandChip}>{product.brand}</Chip>
          </View>
        )}

        {product?.description && (
          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionLabel}>Description:</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderModels = () => {
    if (!product?.models || product.models.length === 0) return null;

    return (
      <Card style={styles.modelsCard}>
        <Card.Content>
          <Title style={styles.modelsTitle}>Available Models</Title>
          {product.models.map((model, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.modelItem,
                selectedModel === index && styles.selectedModel
              ]}
              onPress={() => setSelectedModel(index)}
            >
              <View style={styles.modelInfo}>
                <Text style={styles.modelName}>
                  {model.name || `Model ${index + 1}`}
                </Text>
                {model.capacity && (
                  <Text style={styles.modelCapacity}>{model.capacity}</Text>
                )}
              </View>
              <View style={styles.modelPrice}>
                <Text style={styles.offerPrice}>
                  QAR {model.offer_price || 'N/A'}
                </Text>
                {model.before_price && (
                  <Text style={styles.beforePrice}>
                    QAR {model.before_price}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </Card.Content>
      </Card>
    );
  };

  const renderSelectedModelDetails = () => {
    if (!product?.models || product.models.length === 0) return null;

    const model = product.models[selectedModel];
    
    return (
      <Card style={styles.modelDetailsCard}>
        <Card.Content>
          <Title style={styles.modelDetailsTitle}>Model Details</Title>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Name:</Text>
            <Text style={styles.detailValue}>{model.name || 'N/A'}</Text>
          </View>
          {model.capacity && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Capacity:</Text>
              <Text style={styles.detailValue}>{model.capacity}</Text>
            </View>
          )}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Offer Price:</Text>
            <Text style={styles.detailValue}>QAR {model.offer_price || 'N/A'}</Text>
          </View>
          {model.before_price && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Original Price:</Text>
              <Text style={[styles.detailValue, styles.beforePrice]}>
                QAR {model.before_price}
              </Text>
            </View>
          )}
          {model.before_price && model.offer_price && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Discount:</Text>
              <Text style={styles.discountValue}>
                {Math.round(((model.before_price - model.offer_price) / model.before_price) * 100)}%
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  const renderContactInfo = () => (
    <Card style={styles.contactCard}>
      <Card.Content>
        <Title style={styles.contactTitle}>Contact Information</Title>
        
        {product?.phone && (
          <TouchableOpacity style={styles.contactItem} onPress={handleCall}>
            <Ionicons name="call-outline" size={20} color="#007AFF" />
            <Text style={styles.contactText}>{product.phone}</Text>
            <Ionicons name="chevron-forward" size={16} color="#ccc" />
          </TouchableOpacity>
        )}

        {product?.website && (
          <TouchableOpacity style={styles.contactItem} onPress={handleWebsite}>
            <Ionicons name="globe-outline" size={20} color="#007AFF" />
            <Text style={styles.contactText}>{product.website}</Text>
            <Ionicons name="chevron-forward" size={16} color="#ccc" />
          </TouchableOpacity>
        )}

        {product?.address && (
          <View style={styles.contactItem}>
            <Ionicons name="location-outline" size={20} color="#007AFF" />
            <Text style={styles.contactText}>{product.address}</Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading product details...</Text>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#ff6b6b" />
        <Text style={styles.errorText}>Product not found</Text>
        <Button onPress={() => navigation.goBack()} mode="contained">
          Go Back
        </Button>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {renderProductImage()}
      {renderProductInfo()}
      {renderModels()}
      {renderSelectedModelDetails()}
      {renderContactInfo()}
      
      <View style={styles.actionButtons}>
        {product?.phone && (
          <Button
            mode="contained"
            onPress={handleCall}
            style={styles.callButton}
            icon="phone"
          >
            Call Now
          </Button>
        )}
        
        {product?.website && (
          <Button
            mode="outlined"
            onPress={handleWebsite}
            style={styles.websiteButton}
            icon="globe"
          >
            Visit Website
          </Button>
        )}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginVertical: 16,
  },
  imageContainer: {
    position: 'relative',
    height: 300,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  shareButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  infoCard: {
    margin: 16,
    elevation: 4,
  },
  productName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  productCategory: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  brandChip: {
    backgroundColor: '#f0f0f0',
  },
  descriptionContainer: {
    marginTop: 8,
  },
  descriptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  modelsCard: {
    margin: 16,
    elevation: 4,
  },
  modelsTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  modelItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedModel: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  modelInfo: {
    flex: 1,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '600',
  },
  modelCapacity: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  modelPrice: {
    alignItems: 'flex-end',
  },
  offerPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  beforePrice: {
    fontSize: 12,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  modelDetailsCard: {
    margin: 16,
    elevation: 4,
  },
  modelDetailsTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
  },
  discountValue: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: 'bold',
  },
  contactCard: {
    margin: 16,
    elevation: 4,
  },
  contactTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  contactText: {
    flex: 1,
    fontSize: 14,
    marginLeft: 12,
    color: '#333',
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  callButton: {
    flex: 1,
    backgroundColor: '#28a745',
  },
  websiteButton: {
    flex: 1,
  },
}); 