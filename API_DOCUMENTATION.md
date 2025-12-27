# Doha Deals API Documentation

## Base URL
```
https://your-domain.com/api/v1
```

## Authentication
Currently, the API is public and doesn't require authentication. All endpoints support CORS for cross-origin requests.

## Response Format
All API responses follow this standard format:
```json
{
  "success": boolean,
  "data": object | array,
  "message": "string (optional)",
  "error": "string (optional)"
}
```

## Endpoints

### 1. Products API

#### Get All Products
```
GET /products
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)
- `category` (optional): Filter by category
- `brand` (optional): Filter by brand
- `minPrice` (optional): Minimum price filter
- `maxPrice` (optional): Maximum price filter
- `search` (optional): Search in product names, descriptions, etc.
- `isPopular` (optional): Filter popular products (true/false)
- `isFeatured` (optional): Filter featured products (true/false)
- `isHot` (optional): Filter hot products (true/false)
- `sortBy` (optional): Sort field (name, price, discount, date)
- `sortOrder` (optional): Sort order (asc, desc)

**Example Request:**
```
GET /api/v1/products?page=1&limit=20&category=Electronics&sortBy=price&sortOrder=asc
```

**Response:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "product-123",
        "title": "Samsung Galaxy S21",
        "description": "Latest smartphone with amazing features",
        "image": "/images/products/samsung-galaxy-s21.jpg",
        "discount": "20%",
        "originalPrice": 999.99,
        "discountedPrice": 799.99,
        "brand": "Samsung",
        "category": "Electronics",
        "expiryDate": "2024-12-31",
        "isPopular": true,
        "isFeatured": false,
        "isHot": false,
        "location": "Doha, Qatar",
        "terms": ["Valid while stocks last"],
        "capacity": "128GB",
        "searchTerms": ["phone", "smartphone", "samsung"],
        "imagePath": "/images/products/samsung-galaxy-s21.jpg",
        "modelNumber": "SM-G991B"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8,
      "hasNext": true,
      "hasPrev": false
    },
    "filters": {
      "categories": ["Electronics", "Food", "Clothing"],
      "brands": ["Samsung", "Apple", "LG"],
      "priceRange": {
        "min": 1.50,
        "max": 1599.99
      }
    }
  }
}
```

#### Get Single Product
```
GET /products/{id}
```

**Path Parameters:**
- `id`: Product ID

**Example Request:**
```
GET /api/v1/products/product-123
```

**Response:**
```json
{
  "success": true,
  "data": {
    "product": {
      "id": "product-123",
      "title": "Samsung Galaxy S21",
      "description": "Latest smartphone with amazing features",
      "image": "/images/products/samsung-galaxy-s21.jpg",
      "discount": "20%",
      "originalPrice": 999.99,
      "discountedPrice": 799.99,
      "brand": "Samsung",
      "category": "Electronics",
      "expiryDate": "2024-12-31",
      "isPopular": true,
      "isFeatured": false,
      "isHot": false,
      "location": "Doha, Qatar",
      "terms": ["Valid while stocks last"],
      "capacity": "128GB",
      "searchTerms": ["phone", "smartphone", "samsung"],
      "imagePath": "/images/products/samsung-galaxy-s21.jpg",
      "modelNumber": "SM-G991B"
    },
    "relatedProducts": [
      // Array of related products (same category or brand)
    ]
  }
}
```

### 2. Flyers API

#### Get All Flyers
```
GET /flyers
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `shop` (optional): Filter by shop name
- `isActive` (optional): Filter by active status (true/false)
- `search` (optional): Search in shop names and offer names
- `sortBy` (optional): Sort field (date, shop, name)
- `sortOrder` (optional): Sort order (asc, desc)

**Example Request:**
```
GET /api/v1/flyers?page=1&limit=10&isActive=true&sortBy=date&sortOrder=desc
```

**Response:**
```json
{
  "success": true,
  "data": {
    "flyers": [
      {
        "id": "carrefour-eid-2024",
        "shopName": "Carrefour",
        "offerName": "Eid Al Adha Special",
        "pages": [
          "/images/Carrefour/Eid Al Adha/2024-06-15_page_1.webp",
          "/images/Carrefour/Eid Al Adha/2024-06-15_page_2.webp"
        ],
        "expiryDate": "2024-06-15",
        "isActive": true,
        "totalPages": 2,
        "thumbnail": "/images/Carrefour/Eid Al Adha/2024-06-15_page_1.webp"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    },
    "filters": {
      "shops": ["Carrefour", "Lulu", "SPAR", "Al Meera"],
      "activeCount": 18,
      "expiredCount": 7
    }
  }
}
```

### 3. Search API

#### Search Products and Get Suggestions
```
GET /search
```

**Query Parameters:**
- `q` (required): Search query
- `limit` (optional): Maximum results (default: 20)
- `type` (optional): Search type (all, products, suggestions)

**Example Request:**
```
GET /api/v1/search?q=samsung&limit=10&type=all
```

**Response:**
```json
{
  "success": true,
  "data": {
    "products": [
      // Array of matching products
    ],
    "suggestions": [
      "Samsung Galaxy S21",
      "Samsung TV",
      "Samsung Refrigerator"
    ],
    "categories": ["Electronics", "Home Appliances"],
    "brands": ["Samsung"],
    "totalResults": 15
  }
}
```

### 4. Categories API

#### Get All Categories
```
GET /categories
```

**Example Request:**
```
GET /api/v1/categories
```

**Response:**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "electronics",
        "name": "Electronics",
        "icon": "📱",
        "offersCount": 45,
        "image": "/images/categories/electronics.jpg",
        "description": "Latest electronics and gadgets at great prices"
      }
    ],
    "totalCategories": 12,
    "totalProducts": 150
  }
}
```

### 5. Brands API

#### Get All Brands
```
GET /brands
```

**Example Request:**
```
GET /api/v1/brands
```

**Response:**
```json
{
  "success": true,
  "data": {
    "brands": [
      {
        "id": "samsung",
        "name": "Samsung",
        "logo": "/images/brands/samsung-logo.png",
        "category": "Electronics",
        "offersCount": 25,
        "image": "/images/brands/samsung-banner.jpg",
        "description": "Leading electronics and mobile technology brand"
      }
    ],
    "totalBrands": 8,
    "totalProducts": 150
  }
}
```

### 6. Statistics API

#### Get Platform Statistics
```
GET /stats
```

**Example Request:**
```
GET /api/v1/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "products": {
      "total": 150,
      "active": 145,
      "featured": 20,
      "popular": 30,
      "hot": 15,
      "averagePrice": 89.50,
      "averageDiscount": 25.30
    },
    "categories": {
      "total": 12,
      "topCategories": [
        { "name": "Electronics", "count": 45 },
        { "name": "Food", "count": 35 }
      ]
    },
    "brands": {
      "total": 8,
      "topBrands": [
        { "name": "Samsung", "count": 25 },
        { "name": "Carrefour", "count": 20 }
      ]
    },
    "flyers": {
      "total": 25,
      "active": 18,
      "expired": 7,
      "shops": 4
    },
    "priceRanges": {
      "under10": 20,
      "under50": 45,
      "under100": 80,
      "under500": 120,
      "over500": 30
    },
    "lastUpdated": "2024-01-15T10:30:00.000Z"
  }
}
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Missing required parameter",
  "message": "Search query is required"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Product not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Failed to fetch products",
  "message": "Database connection error"
}
```

## Rate Limiting
Currently, there are no rate limits implemented. However, it's recommended to:
- Cache responses on the client side
- Use appropriate cache headers
- Implement reasonable request intervals

## Caching
The API includes cache headers:
- Products, Flyers, Search: 5 minutes
- Categories, Brands: 10 minutes
- Statistics: 5 minutes

## Image URLs
All image URLs are relative to the base domain. For example:
- `/images/products/samsung-galaxy-s21.jpg`
- `/images/Carrefour/Eid Al Adha/2024-06-15_page_1.webp`

## Mobile App Integration Examples

### React Native Example
```javascript
const API_BASE = 'https://your-domain.com/api/v1';

// Fetch products
const fetchProducts = async (page = 1, limit = 20) => {
  try {
    const response = await fetch(
      `${API_BASE}/products?page=${page}&limit=${limit}`
    );
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
};

// Search products
const searchProducts = async (query) => {
  try {
    const response = await fetch(
      `${API_BASE}/search?q=${encodeURIComponent(query)}`
    );
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error searching products:', error);
    throw error;
  }
};
```

### Flutter Example
```dart
class ApiService {
  static const String baseUrl = 'https://your-domain.com/api/v1';

  Future<Map<String, dynamic>> getProducts({
    int page = 1,
    int limit = 20,
    String? category,
    String? brand,
  }) async {
    final queryParams = {
      'page': page.toString(),
      'limit': limit.toString(),
      if (category != null) 'category': category,
      if (brand != null) 'brand': brand,
    };

    final uri = Uri.parse('$baseUrl/products').replace(queryParameters: queryParams);
    final response = await http.get(uri);
    
    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load products');
    }
  }
}
```

## Support
For API support or questions, please contact the development team. 