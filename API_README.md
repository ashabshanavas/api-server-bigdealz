# Doha Deals API Implementation

## Overview
This document describes the API implementation for the Doha Deals platform, designed to provide a fully API-based solution for mobile app consumption.

## API Structure

### Base URL
```
/api/v1
```

### Available Endpoints

1. **Products API**
   - `GET /products` - Get all products with filtering and pagination
   - `GET /products/{id}` - Get single product details

2. **Flyers API**
   - `GET /flyers` - Get all flyers with filtering and pagination

3. **Search API**
   - `GET /search` - Search products and get suggestions

4. **Categories API**
   - `GET /categories` - Get all categories with counts

5. **Brands API**
   - `GET /brands` - Get all brands with counts

6. **Statistics API**
   - `GET /stats` - Get platform statistics

7. **Health Check API**
   - `GET /health` - API health check

## Key Features

### ✅ CORS Support
All endpoints include CORS headers for cross-origin requests:
```javascript
"Access-Control-Allow-Origin": "*",
"Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
"Access-Control-Allow-Headers": "Content-Type, Authorization"
```

### ✅ Pagination
All list endpoints support pagination:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

### ✅ Filtering
Multiple filtering options available:
- Category filtering
- Brand filtering
- Price range filtering
- Search functionality
- Status filtering (popular, featured, hot)

### ✅ Sorting
Sort by various fields:
- `name`: Product name
- `price`: Product price
- `discount`: Discount percentage
- `date`: Expiry date

### ✅ Caching
Appropriate cache headers for performance:
- Products, Flyers, Search: 5 minutes
- Categories, Brands: 10 minutes
- Statistics: 5 minutes

### ✅ Error Handling
Standardized error responses with proper HTTP status codes:
- 400: Bad Request
- 404: Not Found
- 500: Internal Server Error

## Data Sources

### Products Data
- **Source**: JSONL file (`public/data/products.jsonl`)
- **Format**: JSON Lines format for efficient processing
- **Caching**: In-memory caching with 5-minute expiration

### Flyers Data
- **Source**: File system scanning (`public/images/`)
- **Structure**: Organized by shop/offer directories
- **Format**: WebP, JPG, PNG images

### Images
- **Location**: `public/images/`
- **Organization**: `/{shop}/{offer}/{images}`
- **Access**: Direct URL access via `/images/` path

## Implementation Details

### File Structure
```
app/api/v1/
├── products/
│   ├── route.ts              # GET /products
│   └── [id]/route.ts         # GET /products/{id}
├── flyers/
│   └── route.ts              # GET /flyers
├── search/
│   └── route.ts              # GET /search
├── categories/
│   └── route.ts              # GET /categories
├── brands/
│   └── route.ts              # GET /brands
├── stats/
│   └── route.ts              # GET /stats
└── health/
    └── route.ts              # GET /health
```

### TypeScript Interfaces
All endpoints use TypeScript interfaces for type safety:
- `ProductResponse`
- `FlyersResponse`
- `SearchResponse`
- `CategoriesResponse`
- `BrandsResponse`
- `StatsResponse`
- `HealthResponse`

### Error Handling Pattern
```typescript
try {
  // API logic
  return NextResponse.json(response, {
    headers: { /* CORS headers */ }
  })
} catch (error) {
  console.error("❌ Error in API:", error)
  return NextResponse.json({
    success: false,
    error: "Error message",
    message: error.message
  }, { status: 500 })
}
```

## Testing the API

### Health Check
```bash
curl https://your-domain.com/api/v1/health
```

### Get Products
```bash
curl "https://your-domain.com/api/v1/products?page=1&limit=10"
```

### Search Products
```bash
curl "https://your-domain.com/api/v1/search?q=samsung&limit=5"
```

### Get Categories
```bash
curl https://your-domain.com/api/v1/categories
```

## Mobile App Integration

### React Native Example
```javascript
const API_BASE = 'https://your-domain.com/api/v1';

// Fetch products with filters
const fetchProducts = async (filters = {}) => {
  const params = new URLSearchParams(filters);
  const response = await fetch(`${API_BASE}/products?${params}`);
  return response.json();
};

// Search products
const searchProducts = async (query) => {
  const response = await fetch(
    `${API_BASE}/search?q=${encodeURIComponent(query)}`
  );
  return response.json();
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

    final uri = Uri.parse('$baseUrl/products')
        .replace(queryParameters: queryParams);
    final response = await http.get(uri);
    
    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load products');
    }
  }
}
```

## Performance Considerations

### Caching Strategy
- **Client-side**: Cache responses for 5-10 minutes
- **Server-side**: In-memory caching with automatic refresh
- **CDN**: Consider using CDN for static images

### Optimization Tips
1. Use pagination to limit data transfer
2. Implement client-side caching
3. Use appropriate image formats (WebP for better compression)
4. Consider implementing rate limiting for production

## Security Considerations

### CORS Configuration
- Currently allows all origins (`*`)
- For production, restrict to specific domains
- Consider implementing authentication for sensitive endpoints

### Input Validation
- All query parameters are validated
- SQL injection protection (using parameterized queries)
- XSS protection through proper encoding

## Future Enhancements

### Planned Features
1. **Authentication**: JWT-based authentication
2. **Rate Limiting**: API rate limiting
3. **Webhooks**: Real-time updates
4. **Analytics**: Usage analytics endpoint
5. **Push Notifications**: New deals notifications

### Database Migration
- Consider migrating from JSONL to a proper database
- Implement database indexing for better performance
- Add database connection pooling

## Support

For API-related questions or issues:
1. Check the health endpoint first
2. Review the API documentation
3. Check server logs for error details
4. Contact the development team

## Deployment Notes

### Environment Variables
```bash
NODE_ENV=production
API_BASE_URL=https://your-domain.com
```

### Build Process
```bash
npm run build
npm start
```

### Monitoring
- Monitor API response times
- Track error rates
- Monitor cache hit rates
- Set up alerts for API downtime 